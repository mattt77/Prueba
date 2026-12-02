import { NATURALEZAS } from '../utils/competitivo';
import { TIPOS } from './tipos.service';
import { AlmacenamientoService, esEquipo } from './almacenamiento.service';
import { Injectable } from '@angular/core';
import { PokemonDetalle } from '../models/pokemon.model';
import { CLAVES_STATS, Equipo, MiembroEquipo, Stats } from '../models/equipo.model';
import { environment } from '../../environments/environment';
function equipoValido(equipo: Equipo) {
  return esEquipo(equipo) && Boolean(equipo.id.trim()) && Boolean(equipo.nombre.trim()) &&
    !equipo.miembros.some((m) => !/^[a-z0-9-]+$/.test(m.name) ||
        !NATURALEZAS.includes(m.naturaleza) || (m.tera && m.tera !== 'stellar' && !TIPOS.includes(m.tera)) ||
        new Set(m.ataques).size !== m.ataques.length ||
        m.ataques.some((ataque) => !/^[a-z0-9-]+$/.test(ataque)) ||
        [m.habilidad, m.objeto].some((id) => id !== undefined && !/^[a-z0-9-]+$/.test(id)));
}

@Injectable({ providedIn: 'root' })
export class EquipoService {
  constructor(private almacenamiento: AlmacenamientoService) {}

  listar(): Equipo[] {
    return this.almacenamiento.consultar().equipos;
  }

  obtener(id: string): Equipo | undefined {
    return this.listar().find((e) => e.id === id);
  }

  crear(nombre: string): Equipo {
    const equipo: Equipo = {
      id: crypto.randomUUID(),
      nombre: nombre.trim() || 'Equipo',
      miembros: [],
      actualizado: Date.now(),
    };
    this.guardar(equipo);
    return equipo;
  }

  duplicar(equipo: Equipo, nombre: string): Equipo {
    const copia: Equipo = {
      ...structuredClone(equipo), id: crypto.randomUUID(), nombre, plantilla: false, historial: undefined,
      miembros: equipo.miembros.map((m) => ({ ...structuredClone(m), shiny: false })),
    };
    this.guardar(copia);
    return copia;
  }

  guardar(equipo: Equipo): boolean {
    if (!equipoValido(equipo)) return false;
    const estado = this.almacenamiento.consultar();
    const anterior = estado.equipos.find((e) => e.id === equipo.id);
    const shinys = (dato?: Equipo) => dato?.miembros.filter((m) => m.shiny).length ?? 0;
    const diferencia = shinys(equipo) - shinys(anterior);
    if (diferencia > estado.fichas) return false;
    equipo.actualizado = Date.now();
    if (anterior && (anterior.nombre !== equipo.nombre || anterior.formatoCompetitivo !== equipo.formatoCompetitivo ||
      anterior.notas !== equipo.notas || anterior.plantilla !== equipo.plantilla ||
      JSON.stringify(anterior.etiquetas) !== JSON.stringify(equipo.etiquetas) ||
      JSON.stringify(anterior.miembros) !== JSON.stringify(equipo.miembros))) {
      equipo.historial = [{
        fecha: equipo.actualizado, nombre: equipo.nombre,
        integrantes: equipo.miembros.map((m) => m.apodo || m.name),
      }, ...(anterior.historial ?? [])].slice(0, 15);
    }
    this.almacenamiento.actualizar((datos) => {
      const indice = datos.equipos.findIndex((e) => e.id === equipo.id);
      if (indice < 0) datos.equipos.push(structuredClone(equipo));
      else datos.equipos[indice] = structuredClone(equipo);
      datos.fichas -= diferencia;
    });
    return true;
  }

  agregarColeccion(equipos: Equipo[]): number {
    if (!equipos.every(equipoValido)) throw new Error('importar.datos');
    const estado = this.almacenamiento.consultar();
    const idEquipo = (e: Equipo) => JSON.stringify([e.nombre, e.formatoCompetitivo, e.miembros]);
    const firmas = new Set(estado.equipos.map(idEquipo));
    const ids = new Set(estado.equipos.map((e) => e.id));
    const nuevos = equipos.filter((equipo) => {
      const firma = idEquipo(equipo);
      if (firmas.has(firma) || ids.has(equipo.id)) return false;
      firmas.add(firma);
      ids.add(equipo.id);
      return true;
    });
    const fichas = nuevos.flatMap((e) => e.miembros).filter((m) => m.shiny).length;
    if (fichas > estado.fichas) throw new Error('importar.fichas');
    if (nuevos.length) this.almacenamiento.actualizar((datos) => {
      datos.equipos.push(...structuredClone(nuevos));
      datos.fichas -= fichas;
    });
    return nuevos.length;
  }

  eliminar(id: string) {
    const equipo = this.obtener(id);
    if (!equipo) return;
    this.almacenamiento.actualizar((datos) => {
      datos.equipos = datos.equipos.filter((e) => e.id !== id);
      datos.fichas += equipo.miembros.filter((m) => m.shiny).length;
    });
  }

  crearMiembro(detalle: PokemonDetalle): MiembroEquipo {
    return {
      pokemonId: detalle.id,
      name: detalle.name,
      imagen: detalle.imagen,
      tipos: detalle.tipos,
      nivel: 100,
      naturaleza: 'hardy',
      ataques: [],
      evs: this.statsEn(0),
      ivs: this.statsEn(31),
      shiny: false,
    };
  }
    // Imagen oficial normal o shiny según el miembro
  imagenDe(miembro: MiembroEquipo): string {
    return miembro.shiny
      ? `${environment.spritesUrl}/other/official-artwork/shiny/${miembro.pokemonId}.png`
      : miembro.imagen;
  }

  private statsEn(valor: number): Stats {
    return CLAVES_STATS.reduce((acc, c) => ({ ...acc, [c]: valor }), {} as Stats);
  }

}
