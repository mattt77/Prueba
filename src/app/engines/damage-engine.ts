import { calculate, Field, GenerationNum, Generations, Move, Pokemon, State, toID } from '@smogon/calc';
import { CLAVES_STATS, ClaveStat, MiembroEquipo, Stats } from '../models/equipo.model';
import { especieShowdown } from '../utils/showdown';

const claves: Record<ClaveStat, 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'> = {
  hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe',
};

function mapa(stats?: Stats) {
  return stats && Object.fromEntries(Object.entries(claves).map(([clave, nombre]) => [nombre, stats[clave as ClaveStat]]));
}

export interface PokemonCalculo {
  nombre: string;
  miembro?: MiembroEquipo;
  estado: string;
  tera: boolean;
  nivel: number;
  naturaleza: string;
  objeto: string;
  habilidad: string;
  velocidad: number;
  ps?: number;
  evs?: Stats;
  ivs?: Stats;
  etapas?: Partial<Stats>;
  tipoTera?: string;
}

export interface CampoCalculo {
  clima: NonNullable<State.Field['weather']> | '';
  terreno: NonNullable<State.Field['terrain']> | '';
  reflect: boolean;
  lightScreen: boolean;
  veil: boolean;
  rocks: boolean;
  spikes: number;
  helping: boolean;
  crit: boolean;
  doubles: boolean;
}

function pokemon(gen: GenerationNum, datos: PokemonCalculo) {
  const generacion = Generations.get(gen);
  const nombre = generacion.species.get(toID(datos.nombre));
  if (!nombre || !Number.isInteger(datos.nivel) || datos.nivel < 1 || datos.nivel > 100 ||
    !Number.isInteger(datos.velocidad) || datos.velocidad < -6 || datos.velocidad > 6 ||
    (datos.objeto && !generacion.items.get(toID(datos.objeto))) ||
    (datos.habilidad && !generacion.abilities.get(toID(datos.habilidad))) ||
    !generacion.natures.get(toID(datos.naturaleza))) throw new Error('v2.failure');
  const m = datos.miembro;
  const evs = datos.evs ?? m?.evs;
  const ivs = datos.ivs ?? m?.ivs;
  const rango = (valor: number, min: number, max: number) =>
    Number.isInteger(valor) && valor >= min && valor <= max;
  if (gen >= 3 && ((evs && (!CLAVES_STATS.every((clave) => rango(evs[clave], 0, 252)) ||
    CLAVES_STATS.reduce((s, clave) => s + evs[clave], 0) > 510)) ||
    (ivs && !CLAVES_STATS.every((clave) => rango(ivs[clave], 0, 31))))) throw new Error('v2.spreadError');
  const boosts = Object.fromEntries(Object.entries(datos.etapas ?? {}).map(([clave, valor]) => {
    if (clave === 'hp' || !rango(valor, -6, 6)) throw new Error('v2.spreadError');
    return [claves[clave as ClaveStat], valor];
  }));
  const tera = datos.tipoTera ?? m?.tera;
  if (gen === 9 && datos.tera && tera && !generacion.types.get(toID(tera))) throw new Error('v2.failure');
  return new Pokemon(gen, nombre.name, {
    level: datos.nivel, nature: generacion.natures.get(toID(datos.naturaleza))?.name,
    ability: generacion.abilities.get(toID(datos.habilidad))?.name,
    item: generacion.items.get(toID(datos.objeto))?.name,
    evs: mapa(gen >= 3 ? evs : undefined), ivs: mapa(gen >= 3 ? ivs : undefined), boosts: { ...boosts, spe: datos.velocidad },
    status: datos.estado as State.Pokemon['status'],
    teraType: gen === 9 && datos.tera && tera ? especieShowdown(tera) as State.Pokemon['teraType'] : undefined,
  });
}

export function danos(gen: GenerationNum, atacante: PokemonCalculo, defensor: PokemonCalculo, movimientos: string[], campo: CampoCalculo) {
  if (!Number.isInteger(campo.spikes) || campo.spikes < 0 || campo.spikes > 3) throw new Error('v2.failure');
  const a = pokemon(gen, atacante);
  const d = pokemon(gen, defensor);
  if (defensor.ps != null) {
    if (!Number.isInteger(defensor.ps) || defensor.ps < 1 || defensor.ps > d.maxHP()) throw new Error('v2.failure');
    d.originalCurHP = defensor.ps;
  }
  return movimientos.map((nombre) => {
    const m = Generations.get(gen).moves.get(toID(nombre));
    if (!m || m.category === 'Status') throw new Error('v2.failure');
    const movimiento = new Move(gen, m.name, { ability: a.ability, item: a.item, species: a.name, isCrit: campo.crit });
    const resultado = calculate(gen, a, d, movimiento, new Field({
      weather: campo.clima || undefined, terrain: campo.terreno || undefined,
      gameType: campo.doubles ? 'Doubles' : 'Singles',
      attackerSide: { isHelpingHand: campo.helping },
      defenderSide: { isReflect: campo.reflect, isLightScreen: campo.lightScreen, isAuroraVeil: campo.veil,
        isSR: campo.rocks, spikes: campo.spikes },
    }));
    const [minimo, maximo] = resultado.range();
    return {
      nombre: m.name, minimo, maximo, maxPS: d.maxHP(), muestras: resultado.damage,
      texto: resultado.fullDesc('%', false), ko: resultado.kochance(false),
    };
  });
}

export function compararVelocidad(a: PokemonCalculo, b: PokemonCalculo, vientoA: boolean, vientoB: boolean, campo?: Pick<CampoCalculo, 'clima' | 'terreno'>) {
  const efectiva = (p: Pokemon, estado: PokemonCalculo, viento: boolean) => {
    const [num, den] = estado.velocidad >= 0 ? [2 + estado.velocidad, 2] : [2, 2 - estado.velocidad];
    let velocidad = Math.floor(p.rawStats.spe * num / den);
    if (p.item === 'Choice Scarf') velocidad = Math.floor(velocidad * 1.5);
    if (estado.estado === 'par' && p.ability !== 'Quick Feet') velocidad = Math.floor(velocidad / 2);
    if (estado.estado && p.ability === 'Quick Feet') velocidad = Math.floor(velocidad * 1.5);
    const clima = campo?.clima;
    const duplica = (p.ability === 'Swift Swim' && clima === 'Rain') ||
      (p.ability === 'Chlorophyll' && clima === 'Sun') ||
      (p.ability === 'Sand Rush' && clima === 'Sand') ||
      (p.ability === 'Slush Rush' && (clima === 'Snow' || clima === 'Hail')) ||
      (p.ability === 'Surge Surfer' && campo?.terreno === 'Electric');
    return velocidad * (viento ? 2 : 1) * (duplica ? 2 : 1);
  };
  const aPokemon = pokemon(9, a);
  const uno = efectiva(aPokemon, a, vientoA);
  const dos = efectiva(pokemon(9, b), b, vientoB);
  const maximoEv = Math.max(0, Math.min(252, 510 - Object.entries(a.evs ?? a.miembro?.evs ?? {})
    .filter(([c]) => c !== 'speed').reduce((suma, [, valor]) => suma + valor, 0)));
  let inversion: number | undefined;
  for (let ev = 0; ev <= maximoEv; ev++) {
    const p = new Pokemon(9, aPokemon.name, {
      level: aPokemon.level, nature: aPokemon.nature, item: aPokemon.item, ability: aPokemon.ability,
      ivs: aPokemon.ivs, evs: { ...aPokemon.evs, spe: ev },
    });
    if (efectiva(p, a, vientoA) > dos) { inversion = ev; break; }
  }
  return { uno, dos, inversion };
}

export function compararConfiguraciones(gen: GenerationNum, a: PokemonCalculo, b: PokemonCalculo,
  movimientos: string[], campo: CampoCalculo, alternativo: { objeto: string; naturaleza: string }) {
  const variante = { ...a, ...alternativo };
  return {
    inicial: danos(gen, a, b, movimientos, campo),
    alternativo: danos(gen, variante, b, movimientos, campo),
  };
}

export function optimizarSupervivencia(gen: GenerationNum, a: PokemonCalculo, b: PokemonCalculo,
  movimiento: string, campo: CampoCalculo, defensa: 'defense' | 'special-defense') {
  if (gen < 3) throw new Error('v2.optimizeGen');
  const inicial = b.evs ?? b.miembro?.evs;
  const reparto = Object.fromEntries(CLAVES_STATS.map((clave) =>
    [clave, clave === 'hp' || clave === defensa ? 0 : inicial?.[clave] ?? 0])) as Stats;
  const restantes = 510 - CLAVES_STATS.reduce((total, clave) => total + reparto[clave], 0);
  const campoDirecto = { ...campo, rocks: false, spikes: 0 };
  for (let total = 0; total <= Math.min(504, restantes); total += 4) {
    for (let hp = Math.max(0, total - 252); hp <= Math.min(252, total); hp += 4) {
      const extra = total - hp;
      const evs = { ...reparto, hp, [defensa]: extra };
      const [resultado] = danos(gen, a, { ...b, ps: undefined, evs }, [movimiento], campoDirecto);
      if (resultado.maximo < resultado.maxPS) return {
        hp, defensa: extra, maximo: resultado.maximo, maxPS: resultado.maxPS,
      };
    }
  }
  return null;
}

export function amenazar(gen: GenerationNum, rival: PokemonCalculo, miembros: PokemonCalculo[],
  movimientos: string[], campo: CampoCalculo) {
  return miembros.map((p) => {
    try {
      const impactos = danos(gen, rival, p, movimientos, campo);
      const mayor = [...impactos].sort((a, b) => b.maximo - a.maximo)[0];
      const velocidad = gen === 9 ? compararVelocidad(rival, p, false, false, campo) : undefined;
      return { nombre: p.nombre, mayor, velocidad, error: false };
    } catch {
      return { nombre: p.nombre, error: true };
    }
  });
}
