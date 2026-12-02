import type { EstadoBatalla } from './battle-protocol';

export interface SalaEstado {
  codigo: string;
  formato: string;
  lado: 'p1' | 'p2';
  batalla: EstadoBatalla | null;
  resultado?: { id: string; fecha: number };
}

export interface EntradaSala {
  estado: SalaEstado;
  token: string;
}
