import { OBJETOS_EQUIPABLES } from '../data/objetos-equipables';
import { claveShowdown } from './showdown';

const porClave = new Map(OBJETOS_EQUIPABLES.flatMap((objeto) =>
  [objeto.clave, objeto.en].map((valor) => [claveShowdown(valor), objeto] as const)));

export function buscarObjetoEquipable(valor: string) {
  return porClave.get(claveShowdown(valor));
}
