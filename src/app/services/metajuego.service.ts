import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export const FORMATOS_META = ['gen9ou', 'gen9uu', 'gen9ubers', 'gen9nationaldex',
  'gen9doublesou', 'gen9vgc2025', 'gen8ou', 'gen7ou'] as const;
export type FormatoMeta = typeof FORMATOS_META[number];

export interface UsoPokemon {
  especie: string;
  uso: number;
  movimientos: { nombre: string; uso: number }[];
}

export interface DatosMetajuego {
  formato: FormatoMeta;
  batallas: number;
  consultado: Date;
  fuente: string;
  pokemon: UsoPokemon[];
}

function registro(valor: unknown): Record<string, unknown> | undefined {
  return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor as Record<string, unknown> : undefined;
}

function fraccion(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0 && valor <= 1;
}

export function resumirUsos(valor: unknown): Pick<DatosMetajuego, 'batallas' | 'pokemon'> {
  const datos = registro(valor);
  const lista = registro(datos?.['pokemon']);
  const batallas = datos?.['battles'];
  if (!lista || typeof batallas !== 'number' || !Number.isSafeInteger(batallas) || batallas <= 0) {
    throw new Error('meta.error');
  }
  const pokemon = Object.entries(lista).flatMap(([especie, fila]) => {
    const entrada = registro(fila);
    const uso = registro(entrada?.['usage'])?.['weighted'];
    if (!fraccion(uso) || !especie.trim() || especie.length > 70) return [];
    const movimientos = Object.entries(registro(entrada?.['moves']) ?? {})
      .flatMap(([nombre, frecuencia]) => fraccion(frecuencia) && nombre.length <= 70 && nombre.trim() && nombre !== 'Nothing'
        ? [{ nombre, uso: frecuencia }] : [])
      .sort((a, b) => b.uso - a.uso)
      .slice(0, 8);
    return [{ especie, uso, movimientos }];
  }).sort((a, b) => b.uso - a.uso).slice(0, 24);
  if (!pokemon.length) throw new Error('meta.error');
  return { batallas, pokemon };
}

@Injectable({ providedIn: 'root' })
export class MetajuegoService {
  private readonly cache = new Map<FormatoMeta, Promise<DatosMetajuego>>();

  constructor(private http: HttpClient) {}

  cargar(formato: FormatoMeta): Promise<DatosMetajuego> {
    const disponible = this.cache.get(formato);
    if (disponible) return disponible;
    const fuente = `${environment.usoCompetitivoUrl}/${formato}.json`;
    const peticion = firstValueFrom(this.http.get<unknown>(fuente).pipe(timeout(12_000)))
      .then((valor) => ({ ...resumirUsos(valor), formato, fuente, consultado: new Date() }))
      .catch((error: unknown) => {
        if (this.cache.get(formato) === peticion) this.cache.delete(formato);
        throw error;
      });
    if (this.cache.size >= 3) {
      const antigua = this.cache.keys().next().value;
      if (antigua) this.cache.delete(antigua);
    }
    this.cache.set(formato, peticion);
    return peticion;
  }
}
