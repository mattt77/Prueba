import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom, from, fromEvent, mergeMap, Observable, takeUntil, timeout, toArray } from 'rxjs';
import { DescargasPokemon } from '../core/descargas-pokemon';
import { idDeReferencia, NodoEvolucion, ReferenciaApi, RespuestaEspecie, RespuestaPokemon } from '../models/poke-api.model';
import { PokeApiService } from './poke-api.service';
import { claveIlustracion } from '../utils/arte-pokemon';
import { TIPOS } from './tipos.service';

interface Generacion { pokemon_species: ReferenciaApi[] }

@Injectable({ providedIn: 'root' })
export class DescargaGeneracionService {
  constructor(private api: PokeApiService, private bd: DescargasPokemon, private http: HttpClient) {}

  async guardarEntrada(clase: 'move' | 'ability' | 'item', clave: string, nombre: string, entrada: unknown) {
    if (!/^[a-z0-9-]{1,80}$/.test(clave)) throw new Error('download.error');
    const id = `${clase}/${clave}`;
    const bytes = new TextEncoder().encode(JSON.stringify(entrada)).length;
    if (bytes > 1024 * 1024) throw new Error('download.limit');
    const inventario = await this.bd.listar();
    if (inventario.filter((m) => typeof m.id === 'string').length >= 150 && !inventario.some((m) => m.id === id))
      throw new Error('download.limit');
    await this.bd.actualizar(id, {
      manifiesto: { id, nombre, bytes, fecha: Date.now(), cantidad: 1 },
      recursos: new Map([[id, entrada]]),
    });
    this.api.invalidar();
  }

  async descargar(id: number, incluirIlustraciones: boolean, signal: AbortSignal, progreso: (hecho: number, total: number) => void) {
    if (!Number.isSafeInteger(id) || id < 1 || id > 9) throw new Error('download.error');
    const cancelacion = fromEvent(signal, 'abort');
    const recursos = new Map<string, unknown>();
    const enCurso = new Map<string, Promise<unknown>>();
    const encoder = new TextEncoder();
    let bytes = 0;
    let ilustraciones = 0;
    let bytesArte = 0;
    const guardar = (ruta: string, datos: unknown) => {
      if (recursos.has(ruta)) return;
      bytes += encoder.encode(JSON.stringify(datos)).byteLength;
      if (bytes > 32 * 1024 * 1024) throw new Error('download.limit');
      recursos.set(ruta, datos);
    };
    const pedir = <T>(ruta: string, adaptar?: (valor: T) => T): Promise<T> => {
      signal.throwIfAborted();
      if (recursos.has(ruta)) return Promise.resolve(recursos.get(ruta) as T);
      const anterior = enCurso.get(ruta);
      if (anterior) return anterior as Promise<T>;
      const valor = firstValueFrom(this.api.descargar<T>(ruta).pipe(takeUntil(cancelacion))).then((dato) => {
        signal.throwIfAborted();
        const datos = adaptar ? adaptar(dato) : dato;
        guardar(ruta, datos);
        return datos;
      }).finally(() => enCurso.delete(ruta));
      enCurso.set(ruta, valor);
      return valor;
    };
    const guardarArte = async (url: string | null | undefined) => {
      const clave = url && claveIlustracion(url);
      if (!url || !clave || recursos.has(clave)) return;
      const imagen = await firstValueFrom(this.http.get(url, { responseType: 'blob' }).pipe(
        timeout(15_000), takeUntil(cancelacion),
      ));
      signal.throwIfAborted();
      if (imagen.type !== 'image/png' || !imagen.size || imagen.size > 1024 * 1024) throw new Error('download.artError');
      bytesArte += imagen.size;
      if (bytesArte > 64 * 1024 * 1024) throw new Error('download.limit');
      recursos.set(clave, imagen);
      ilustraciones++;
    };
    const generacion = await pedir<Generacion>(`generation/${id}`, (g) => ({ pokemon_species: g.pokemon_species }));
    if (!Array.isArray(generacion.pokemon_species) || generacion.pokemon_species.length > 250) throw new Error('download.limit');
    let hecho = 0;
    const total = generacion.pokemon_species.length + TIPOS.length;
    progreso(hecho, total);
    const especies = generacion.pokemon_species.map((r) => async () => {
      const pokemonId = idDeReferencia(r);
      if (!Number.isSafeInteger(pokemonId) || pokemonId < 1) throw new Error('download.error');
      const p = await pedir<RespuestaPokemon>(`pokemon/${pokemonId}`, (d) => ({
        id: d.id, name: d.name, species: d.species, height: d.height, weight: d.weight, types: d.types,
        stats: d.stats, abilities: d.abilities, moves: d.moves.map((m) => ({ move: m.move })),
        sprites: { front_default: d.sprites.front_default, other: d.sprites.other?.['official-artwork']
          ? { 'official-artwork': d.sprites.other['official-artwork'] } : undefined },
      }));
      if (/^[a-z0-9-]+$/.test(p.name)) guardar(`pokemon/${p.name}`, p);
      if (incluirIlustraciones) {
        const arte = p.sprites.other?.['official-artwork'];
        await guardarArte(arte?.front_default ?? p.sprites.front_default);
        await guardarArte(arte?.front_shiny);
      }
      const e = await pedir<RespuestaEspecie>(`pokemon-species/${encodeURIComponent(r.name)}`,
        (d) => ({ evolution_chain: d.evolution_chain, flavor_text_entries: d.flavor_text_entries.filter((f) =>
          f.language.name === 'es' || f.language.name === 'en'),
        gender_rate: d.gender_rate, generation: d.generation, varieties: d.varieties }));
      const ruta = e.evolution_chain?.url;
      if (ruta) {
        const evolucion = idDeReferencia({ name: '', url: ruta });
        if (Number.isSafeInteger(evolucion) && evolucion > 0) {
          await pedir<{ chain: NodoEvolucion }>(`evolution-chain/${evolucion}`, ({ chain }) => ({ chain }));
        }
      }
    });
    const tareas = [...TIPOS.map((t) => () => pedir(`type/${t}`)), ...especies];
    await firstValueFrom(from(tareas).pipe(mergeMap((tarea) => new Observable<void>((sub) => {
      tarea().then(() => {
        if (!sub.closed) {
          progreso(++hecho, total);
          sub.next();
          sub.complete();
        }
      }).catch((error: unknown) => sub.error(error));
    }), 3), takeUntil(cancelacion), toArray()));
    signal.throwIfAborted();
    await this.bd.actualizar(id, { manifiesto: { id, cantidad: generacion.pokemon_species.length, bytes: bytes + bytesArte, ilustraciones, fecha: Date.now() }, recursos }, signal);
    this.api.invalidar();
  }
}
