export const FORMATOS = [
  { id: 'gen9customgame', name: 'Gen 9 · Custom Game' },
  { id: 'gen9ou', name: 'Gen 9 · OU' },
  { id: 'gen9uu', name: 'Gen 9 · UU' },
  { id: 'gen9ubers', name: 'Gen 9 · Ubers' },
  { id: 'gen9nationaldex', name: 'Gen 9 · National Dex' },
  { id: 'gen8ou', name: 'Gen 8 · OU' },
  { id: 'gen7ou', name: 'Gen 7 · OU' },
] as const;

export interface Combatiente {
  nombre: string;
  especie: string;
  ps: number;
  max: number;
  estado: string;
  nivel: number;
}

export interface Accion {
  comando: string;
  nombre: string;
  clase: 'move' | 'switch' | 'special';
  pp?: number;
  maxpp?: number;
}

export interface EstadoBatalla {
  turno: number;
  terminado: boolean;
  ganador?: string;
  jugador?: Combatiente;
  rival?: Combatiente;
  acciones: Accion[];
  eventos: string[];
  clima: string;
  terreno: string;
}

export type DificultadCPU = 'easy' | 'normal' | 'hard';
export interface ConfiguracionBatalla {
  formato: string;
  izquierda: string;
  derecha: string;
  dificultad: DificultadCPU;
}

export interface LoteBatallas {
  objetivo: number;
  completados: number;
  victorias: number;
  derrotas: number;
  empates: number;
  inconclusos: number;
  turnos: number;
}

export type PeticionBatalla =
  | ({ tipo: 'start' } & ConfiguracionBatalla)
  | ({ tipo: 'simulate'; cantidad: number } & ConfiguracionBatalla)
  | { tipo: 'random'; lado: 'izquierda' | 'derecha' }
  | { tipo: 'format'; formato: string }
  | { tipo: 'validate'; formato: string; texto: string }
  | { tipo: 'action'; comando: string };

export interface FichaFormato {
  nombre: string;
  reglas: string[];
  prohibiciones: string[];
}

export type RespuestaBatalla =
  | { tipo: 'state'; estado: EstadoBatalla }
  | { tipo: 'random'; lado: 'izquierda' | 'derecha'; texto: string }
  | { tipo: 'progress'; lote: LoteBatallas }
  | { tipo: 'format'; ficha: FichaFormato }
  | { tipo: 'validation'; problemas: string[] }
  | { tipo: 'error'; mensaje: string };
