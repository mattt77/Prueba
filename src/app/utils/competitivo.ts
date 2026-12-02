import { CLAVES_STATS, ClaveStat, MAX_EV, MAX_EVS_TOTAL, MAX_IV, MiembroEquipo } from '../models/equipo.model';
import { StatBase } from '../models/pokemon.model';

const ORDEN: ClaveStat[] = ['attack', 'defense', 'speed', 'special-attack', 'special-defense'];
export const NATURALEZAS = [
  'hardy', 'lonely', 'brave', 'adamant', 'naughty',
  'bold', 'docile', 'relaxed', 'impish', 'lax',
  'timid', 'hasty', 'serious', 'jolly', 'naive',
  'modest', 'mild', 'quiet', 'bashful', 'rash',
  'calm', 'gentle', 'sassy', 'careful', 'quirky',
];

export function efectoNaturaleza(naturaleza: string): { sube: ClaveStat; baja: ClaveStat } | null {
  const indice = NATURALEZAS.indexOf(naturaleza);
  if (indice < 0) return null;
  const sube = ORDEN[Math.floor(indice / ORDEN.length)];
  const baja = ORDEN[indice % ORDEN.length];
  return sube === baja ? null : { sube, baja };
}

export function estadisticaFinal(base: number, clave: ClaveStat, miembro: MiembroEquipo): number {
  if (clave === 'hp' && miembro.pokemonId === 292) return 1;
  const valor = Math.floor((2 * base + miembro.ivs[clave] + Math.floor(miembro.evs[clave] / 4)) * miembro.nivel / 100);
  if (clave === 'hp') return valor + miembro.nivel + 10;
  const efecto = efectoNaturaleza(miembro.naturaleza);
  const factor = clave === efecto?.sube ? 110 : clave === efecto?.baja ? 90 : 100;
  return Math.floor((valor + 5) * factor / 100);
}

export function validarValores(miembro: MiembroEquipo): boolean {
  const enRango = (valor: number, min: number, max: number) =>
    Number.isInteger(valor) && valor >= min && valor <= max;
  return enRango(miembro.nivel, 1, 100) &&
    CLAVES_STATS.every((c) => enRango(miembro.evs[c], 0, MAX_EV) && enRango(miembro.ivs[c], 0, MAX_IV)) &&
    CLAVES_STATS.reduce((suma, c) => suma + miembro.evs[c], 0) <= MAX_EVS_TOTAL;
}

export function estadisticasFinales(base: StatBase[], miembro: MiembroEquipo): StatBase[] {
  return CLAVES_STATS.flatMap((clave) => {
    const stat = base.find((s) => s.clave === clave);
    return stat ? [{ clave, valor: estadisticaFinal(stat.valor, clave, miembro) }] : [];
  });
}
