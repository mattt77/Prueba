import type { GenerationNum } from '@smogon/calc';
import type { CampoCalculo, PokemonCalculo, amenazar, compararConfiguraciones, compararVelocidad, danos, optimizarSupervivencia } from './damage-engine';

export interface PeticionCalculo {
  modo: 'damage' | 'speed' | 'spread' | 'compare' | 'threat';
  gen: GenerationNum;
  atacante: PokemonCalculo;
  defensor: PokemonCalculo;
  equipo: PokemonCalculo[];
  movimientos: string[];
  campo: CampoCalculo;
  vientoA: boolean;
  vientoB: boolean;
  defensa: 'defense' | 'special-defense';
  variante: { objeto: string; naturaleza: string };
}

export type ResultadoCalculo =
  | { tipo: 'damage'; valor: ReturnType<typeof danos> }
  | { tipo: 'speed'; valor: ReturnType<typeof compararVelocidad> }
  | { tipo: 'spread'; valor: ReturnType<typeof optimizarSupervivencia> }
  | { tipo: 'compare'; valor: ReturnType<typeof compararConfiguraciones> }
  | { tipo: 'threat'; valor: ReturnType<typeof amenazar> }
  | { tipo: 'error'; mensaje: string };
