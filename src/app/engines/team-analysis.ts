import type { PokemonDetalle } from '../models/pokemon.model';
import type { TiposService } from '../services/tipos.service';

export function defensa(tipos: string[][], servicio: Pick<TiposService, 'resumenEquipo'>, peso: number) {
  const tabla = servicio.resumenEquipo(tipos);
  const sinRespuesta = tabla.filter((t) => t.debiles > 0 && t.resistentes + t.inmunes === 0);
  const respaldo = tabla.filter((t) => t.resistentes + t.inmunes > 0);
  const compartidas = sinRespuesta.reduce((suma, t) => suma + Math.max(0, t.debiles - 1), 0);
  return {
    tabla, sinRespuesta, respaldo,
    puntuacion: respaldo.length * peso - sinRespuesta.length * (6 - peso) - compartidas * 2,
  };
}

export function recomendar(tipos: string[][], candidatos: PokemonDetalle[], bloqueos: boolean[],
  servicio: Pick<TiposService, 'resumenEquipo'>, peso: number) {
  const inicial = defensa(tipos, servicio, peso);
  return candidatos.flatMap((pokemon) => {
    const posiciones = tipos.length < 6 ? [tipos.length] : tipos.flatMap((_, i) => bloqueos[i] ? [] : [i]);
    return posiciones.map((posicion) => {
      const nuevo = tipos.slice();
      nuevo[posicion] = pokemon.tipos;
      const final = defensa(nuevo, servicio, peso);
      return {
        pokemon, posicion, final, mejora: final.puntuacion - inicial.puntuacion,
        cubre: inicial.sinRespuesta.filter((t) => !final.sinRespuesta.some((nuevo) => nuevo.tipo === t.tipo)),
        pierde: final.sinRespuesta.filter((t) => !inicial.sinRespuesta.some((previo) => previo.tipo === t.tipo)),
      };
    }).sort((a, b) => b.mejora - a.mejora).slice(0, 1);
  }).filter((opcion) => opcion.mejora > 0).sort((a, b) => b.mejora - a.mejora).slice(0, 5);
}
