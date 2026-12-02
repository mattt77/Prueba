import { CLAVES_STATS, ClaveStat, MAX_MIEMBROS, Stats } from '../models/equipo.model';

export const ABREV_EN: Record<ClaveStat, string> = {
  hp: 'HP', attack: 'Atk', defense: 'Def',
  'special-attack': 'SpA', 'special-defense': 'SpD', speed: 'Spe',
};

export interface SetShowdown {
  especie: string;
  apodo?: string;
  genero?: 'M' | 'F';
  objeto?: string;
  habilidad?: string;
  tera?: string;
  amistad?: number;
  dynamaxNivel?: number;
  gigantamax?: boolean;
  nivel: number;
  naturaleza: string;
  shiny: boolean;
  ataques: string[];
  evs: Stats;
  ivs: Stats;
}

export function claveShowdown(nombre: string): string {
  return nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function slugObjeto(nombre: string): string {
  return nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/['’]/g, '')
    .trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function leerStats(texto: string, valorInicial: number): Stats {
  const stats = Object.fromEntries(CLAVES_STATS.map((c) => [c, valorInicial])) as Stats;
  const vistos = new Set<ClaveStat>();
  for (const parte of texto.split('/')) {
    const m = /^(\d+)\s+(\w+)$/i.exec(parte.trim());
    const clave = m && CLAVES_STATS.find((c) => ABREV_EN[c].toLowerCase() === m[2].toLowerCase());
    if (!m || !clave || vistos.has(clave)) throw new Error('importar.formato');
    stats[clave] = Number(m[1]);
    vistos.add(clave);
  }
  return stats;
}

function entero(valor: string, maximo: number): number {
  const numero = Number(valor);
  if (!/^\d+$/.test(valor) || numero > maximo) throw new Error('importar.datos');
  return numero;
}

export function parsearShowdown(texto: string): SetShowdown[] {
  if (texto.length > 16000) throw new Error('importar.formato');
  const bloques = texto.trim().split(/\r?\n\s*\r?\n/).filter(Boolean);
  if (!bloques.length || bloques.length > MAX_MIEMBROS) throw new Error('importar.cupo');
  return bloques.map((bloque) => {
    const [primera, ...lineas] = bloque.split(/\r?\n/).map((l) => l.trim());
    const [identidad, objeto, extra] = primera.split(' @ ');
    const encabezado = /^(.+?)(?: \(([^()]+)\))?(?: \(([MF])\))?$/.exec(identidad);
    if (!encabezado || extra) throw new Error('importar.formato');
    const genero = encabezado[3] ?? (['M', 'F'].includes(encabezado[2]) ? encabezado[2] : undefined);
    const conApodo = encabezado[2] && !(genero && encabezado[2] === genero);
    const set: SetShowdown = {
      especie: conApodo ? encabezado[2] : encabezado[1],
      apodo: conApodo ? encabezado[1] : undefined,
      genero: genero as 'M' | 'F' | undefined, objeto,
      nivel: 100, naturaleza: 'hardy', shiny: false, ataques: [],
      evs: leerStats('0 HP', 0), ivs: leerStats('31 HP', 31),
    };
    const vistos = new Set<string>();
    for (const linea of lineas) {
      if (linea.startsWith('- ')) {
        set.ataques.push(linea.slice(2).trim());
        continue;
      }
      const naturaleza = /^(\w+) Nature$/i.exec(linea);
      const campo = /^(Ability|Level|Shiny|Tera Type|EVs|IVs|Happiness|Dynamax Level|Gigantamax):\s*(.+)$/i.exec(linea);
      const clave = naturaleza ? 'nature' : campo?.[1].toLowerCase();
      if (!clave || vistos.has(clave)) throw new Error('importar.formato');
      vistos.add(clave);
      const valor = campo?.[2].trim() ?? '';
      switch (clave) {
        case 'nature': set.naturaleza = naturaleza?.[1].toLowerCase() ?? 'hardy'; break;
        case 'ability': set.habilidad = valor; break;
        case 'level': set.nivel = /^\d+$/.test(valor) ? Number(valor) : NaN; break;
        case 'shiny':
          if (!/^(yes|no)$/i.test(valor)) throw new Error('importar.formato');
          set.shiny = valor.toLowerCase() === 'yes';
          break;
        case 'happiness': set.amistad = entero(valor, 255); break;
        case 'dynamax level': set.dynamaxNivel = entero(valor, 10); break;
        case 'gigantamax':
          if (!/^(yes|no)$/i.test(valor)) throw new Error('importar.formato');
          set.gigantamax = valor.toLowerCase() === 'yes';
          break;
        case 'tera type': set.tera = valor.toLowerCase(); break;
        case 'evs': set.evs = leerStats(valor, 0); break;
        case 'ivs': set.ivs = leerStats(valor, 31); break;
        default: throw new Error('importar.formato');
      }
    }
    if (set.ataques.length > 4 || new Set(set.ataques.map(claveShowdown)).size !== set.ataques.length) {
      throw new Error('importar.datos');
    }
    return set;
  });
}

const NOMBRES_ESPECIALES: Record<string, string> = {
  'mr-mime': 'Mr. Mime', 'mr-rime': 'Mr. Rime', 'mime-jr': 'Mime Jr.',
  'farfetchd': "Farfetch’d", 'sirfetchd': "Sirfetch’d", 'type-null': 'Type: Null',
  'nidoran-f': 'Nidoran-F', 'nidoran-m': 'Nidoran-M', 'ho-oh': 'Ho-Oh',
  'porygon-z': 'Porygon-Z', 'jangmo-o': 'Jangmo-o', 'hakamo-o': 'Hakamo-o', 'kommo-o': 'Kommo-o',
  'flabebe': 'Flabébé', 'deoxys-normal': 'Deoxys', 'rotom-wash': 'Rotom-Wash',
  'giratina-altered': 'Giratina', 'shaymin-land': 'Shaymin', 'basculin-red-striped': 'Basculin',
  'darmanitan-standard': 'Darmanitan', 'tornadus-incarnate': 'Tornadus',
  'thundurus-incarnate': 'Thundurus', 'landorus-incarnate': 'Landorus',
  'enamorus-incarnate': 'Enamorus', 'keldeo-ordinary': 'Keldeo', 'meloetta-aria': 'Meloetta',
  'aegislash-shield': 'Aegislash', 'lycanroc-midday': 'Lycanroc', 'mimikyu-disguised': 'Mimikyu',
  'toxtricity-amped': 'Toxtricity', 'urshifu-single-strike': 'Urshifu',
  'eiscue-ice': 'Eiscue', 'morpeko-full-belly': 'Morpeko', 'indeedee-male': 'Indeedee',
  'basculegion-male': 'Basculegion', 'palafin-zero': 'Palafin',
};

export function especieShowdown(clave: string): string {
  const separador = /^(iron|great|scream|brute|flutter|slither|sandy|roaring|gouging|raging|walking|ting|wo|chien|chi)-/.test(clave) ? ' ' : '-';
  return NOMBRES_ESPECIALES[clave] ?? clave.split('-')
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1)).join(separador);
}

export interface SeccionShowdown { nombre: string; formato?: string; texto: string }

export function separarColeccionShowdown(texto: string): SeccionShowdown[] {
  if (texto.length > 160_000) throw new Error('importar.formato');
  const encabezado = /^===\s*(?:\[([a-z0-9]{1,40})\]\s*)?([^\r\n=]{1,80})\s*===[ \t]*$/gim;
  const cabeceras = [...texto.matchAll(encabezado)];
  if (!cabeceras.length) return [{ nombre: 'Showdown', texto: texto.trim() }];
  if (cabeceras.length > 30 || texto.slice(0, cabeceras[0].index).trim()) throw new Error('importar.formato');
  return cabeceras.map((c, i) => {
    const contenido = texto.slice(c.index + c[0].length, cabeceras[i + 1]?.index).trim();
    if (!contenido || !c[2].trim()) throw new Error('importar.formato');
    return { nombre: c[2].trim(), formato: c[1]?.toLowerCase(), texto: contenido };
  });
}

export function encabezadoShowdown(nombre: string, formato?: string): string {
  const limpio = nombre.replace(/[\r\n=\[\]]/g, ' ').trim().slice(0, 80);
  const grupo = formato && /^[a-z0-9]{1,40}$/.test(formato) ? `[${formato}] ` : '';
  return `=== ${grupo}${limpio || 'Showdown'} ===`;
}
