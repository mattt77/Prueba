import type { EstadoBatalla } from './battle-protocol';

export interface SalaEstado {
  codigo: string;
  formato: string;
  lado: 'p1' | 'p2';
  batalla: EstadoBatalla | null;
}

export interface EntradaSala {
  estado: SalaEstado;
  token: string;
}
