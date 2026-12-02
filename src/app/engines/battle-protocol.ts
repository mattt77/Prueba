export const FORMATOS = [
  { id: 'gen9customgame', name: 'Gen 9 · Custom Game' },
  { id: 'gen9doublescustomgame', name: 'Gen 9 · Doubles Custom Game' },
  { id: 'gen9doublesou', name: 'Gen 9 · Doubles OU' },
  { id: 'gen9vgc2025regi', name: 'Gen 9 · VGC 2025 Reg I' },
  { id: 'gen9ou', name: 'Gen 9 · OU' },
  { id: 'gen9uu', name: 'Gen 9 · UU' },
  { id: 'gen9ubers', name: 'Gen 9 · Ubers' },
  { id: 'gen9nationaldex', name: 'Gen 9 · National Dex' },
  { id: 'gen8customgame', name: 'Gen 8 · Custom Game' },
  { id: 'gen7customgame', name: 'Gen 7 · Custom Game' },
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
  arte?: number;
  shiny?: boolean;
}

export interface Accion {
  comando: string;
  nombre: string;
  clase: 'move' | 'switch' | 'special';
  pp?: number;
  maxpp?: number;
}

export function esFormatoLibre(formato: string) {
  return formato === 'gen9doublescustomgame' || esGeneracionAleatoria(formato);
}

export function esGeneracionAleatoria(formato: string) {
  return /^gen[789]customgame$/.test(formato);
}

export interface GrupoAcciones {
  posicion: number;
  nombre: string;
  acciones: Accion[];
}

export interface EscenarioBatalla {
  saludJugador: number;
  saludRival: number;
  estadoJugador: string;
  estadoRival: string;
  clima: string;
  terreno: string;
  rocasJugador: boolean;
  rocasRival: boolean;
  puasJugador?: number;
  puasRival?: number;
  velocidadJugador?: number;
  velocidadRival?: number;
  ppJugador?: number;
  ppRival?: number;
}

export interface EstadoBatalla {
  turno: number;
  lado?: 'p1' | 'p2';
  terminado: boolean;
  ganador?: string;
  jugador?: Combatiente;
  rival?: Combatiente;
  acciones: Accion[];
  grupos: GrupoAcciones[];
  activosJugador: Combatiente[];
  activosRival: Combatiente[];
  solicitud: number;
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
  escenario?: EscenarioBatalla;
  manual?: boolean;
}

export interface LoteBatallas {
  objetivo: number;
  completados: number;
  victorias: number;
  derrotas: number;
  empates: number;
  inconclusos: number;
  turnos: number;
  milisegundos: number;
  danoP1: number;
  danoP2: number;
  caidasP1: number;
  caidasP2: number;
}

export type PeticionBatalla =
  | ({ tipo: 'start' } & ConfiguracionBatalla)
  | ({ tipo: 'simulate'; cantidad: number } & ConfiguracionBatalla)
  | { tipo: 'random'; lado: 'izquierda' | 'derecha'; formato: string; especie: string; semilla: string }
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
