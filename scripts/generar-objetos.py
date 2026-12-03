"""Regenera el catálogo de objetos con Pokémon Showdown y los nombres de PokéAPI."""
import csv
import io
import json
import re
import subprocess
import unicodedata
from pathlib import Path
from urllib.request import urlopen

RAIZ = Path(__file__).resolve().parents[1]
FUENTE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/"


def tabla(nombre):
    with urlopen(FUENTE + nombre + ".csv", timeout=30) as respuesta:
        return list(csv.DictReader(io.TextIOWrapper(respuesta, encoding="utf-8", newline="")))


def slug(nombre, separador):
    texto = unicodedata.normalize("NFKD", nombre.lower())
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", separador, texto.replace("'", "").replace("’", "")).strip("-")


def generar():
    datos_showdown = subprocess.check_output(
        ["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--input-type=module", "-e", """
        import { Dex, TeamValidator } from '@pkmn/sim';
        import { FORMATOS, esFormatoLibre } from './src/app/engines/battle-protocol.ts';
        const formatos = FORMATOS.filter((f) => !esFormatoLibre(f.id))
          .map((f) => [f.id, new TeamValidator(f.id).ruleTable]);
        // Estos efectos se aplican en el motor o en los movimientos, fuera del objeto.
        const efectosExternos = new Set([
          'bindingband', 'blunderpolicy', 'damprock', 'fullincense', 'gripclaw', 'heatrock',
          'heavydutyboots', 'icyrock', 'laggingtail', 'lightclay', 'protectivepads',
          'ringtarget', 'rustedshield', 'rustedsword', 'smoothrock', 'terrainextender',
        ]);
        function competitivo(item) {
          return efectosExternos.has(item.id) || Boolean(item.megaStone || item.zMove || item.zMoveType ||
            item.onPlate || item.onDrive || item.onMemory || item.isPrimalOrb || item.isGem ||
            Object.entries(item).some(([clave, efecto]) =>
              clave.startsWith('on') && clave !== 'onTakeItem' && typeof efecto === 'function'));
        }
        // Showdown conserva Stick y Leek. PokéAPI usa el identificador stick para Leek.
        const objetos = Dex.items.all().filter((i) => i.gen > 0 && !i.isPokeball && i.id !== 'stick' &&
          !['CAP', 'Future', 'Custom'].includes(i.isNonstandard));
        console.log(JSON.stringify(objetos.map((item) => ({
          id: item.id, en: item.name,
          competitivo: competitivo(item),
          prohibido: formatos.filter(([, reglas]) => reglas.isBanned('item:' + item.id)).map(([id]) => id),
        }))));
        """],
        cwd=RAIZ, encoding="utf-8",
    )
    idiomas = {fila["identifier"]: fila["id"] for fila in tabla("languages")}
    nombres = {
        (fila["item_id"], fila["local_language_id"]): fila["name"]
        for fila in tabla("item_names")
        if fila["local_language_id"] in (idiomas["es"], idiomas["en"])
    }
    items = tabla("items")
    por_nombre = {slug(nombres.get((f["id"], idiomas["en"]), f["identifier"]), ""): f for f in items}
    por_clave = {slug(f["identifier"], ""): f for f in items}
    salida = {}
    for item in json.loads(datos_showdown):
        api = por_clave.get(item["id"]) or por_nombre.get(item["id"])
        clave = api["identifier"] if api else slug(item["en"], "-")
        objeto = {"clave": clave, "en": item["en"]}
        if item["competitivo"]:
            objeto["competitivo"] = True
        es = api and nombres.get((api["id"], idiomas["es"]))
        if es and es != item["en"]:
            objeto["es"] = es
        if item["prohibido"]:
            objeto["prohibido"] = item["prohibido"]
        if clave in salida:
            raise ValueError(f"Identificador de objeto duplicado: {clave}")
        salida[clave] = objeto

    texto = """// Generado por scripts/generar-objetos.py a partir de PokéAPI y @pkmn/sim.
export interface ObjetoEquipable {
  clave: string;
  en: string;
  es?: string;
  competitivo?: true;
  prohibido?: readonly string[];
}

export const OBJETOS_EQUIPABLES: readonly ObjetoEquipable[] = [
"""
    ruta = RAIZ / "src/app/data/objetos-equipables.ts"
    ruta.write_text(texto + "".join(f"  {json.dumps(i, ensure_ascii=False)},\n" for i in salida.values()) + "];\n",
                    encoding="utf-8")
    print(f"{len(salida)} objetos escritos en {ruta.relative_to(RAIZ)}")


if __name__ == "__main__":
    generar()
