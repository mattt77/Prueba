import { calculate, Field, GenerationNum, Generations, Move, Pokemon, State, toID } from '@smogon/calc';
import { ClaveStat, MiembroEquipo, Stats } from '../models/equipo.model';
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
  return new Pokemon(gen, nombre.name, {
    level: datos.nivel, nature: datos.naturaleza,
    ability: generacion.abilities.get(toID(datos.habilidad))?.name,
    item: generacion.items.get(toID(datos.objeto))?.name,
    evs: mapa(m?.evs), ivs: mapa(m?.ivs), boosts: { spe: datos.velocidad },
    status: datos.estado as State.Pokemon['status'],
    teraType: gen === 9 && datos.tera && m?.tera ? especieShowdown(m.tera) as State.Pokemon['teraType'] : undefined,
  });
}

export function danos(gen: GenerationNum, atacante: PokemonCalculo, defensor: PokemonCalculo, movimientos: string[], campo: CampoCalculo) {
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

export function compararVelocidad(a: PokemonCalculo, b: PokemonCalculo, vientoA: boolean, vientoB: boolean) {
  const efectiva = (p: Pokemon, estado: PokemonCalculo, viento: boolean) => {
    const [num, den] = estado.velocidad >= 0 ? [2 + estado.velocidad, 2] : [2, 2 - estado.velocidad];
    let velocidad = Math.floor(p.rawStats.spe * num / den);
    if (p.item === 'Choice Scarf') velocidad = Math.floor(velocidad * 1.5);
    if (estado.estado === 'par' && p.ability !== 'Quick Feet') velocidad = Math.floor(velocidad / 2);
    if (estado.estado && p.ability === 'Quick Feet') velocidad = Math.floor(velocidad * 1.5);
    return velocidad * (viento ? 2 : 1);
  };
  const aPokemon = pokemon(9, a);
  const uno = efectiva(aPokemon, a, vientoA);
  const dos = efectiva(pokemon(9, b), b, vientoB);
  const maximoEv = Math.max(0, Math.min(252, 510 - Object.entries(a.miembro?.evs ?? {})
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
