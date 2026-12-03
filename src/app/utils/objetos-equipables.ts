import { OBJETOS_EQUIPABLES } from '../data/objetos-equipables';
import { claveShowdown } from './showdown';

export const OBJETOS_COMPETITIVOS = OBJETOS_EQUIPABLES.filter((objeto) => objeto.competitivo);

const porClave = new Map(OBJETOS_EQUIPABLES.flatMap((objeto) =>
  [objeto.clave, objeto.en].map((valor) => [claveShowdown(valor), objeto] as const)));

export function buscarObjetoEquipable(valor: string) {
  return porClave.get(claveShowdown(valor));
}
