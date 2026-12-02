import { DescargasPokemon } from '../core/descargas-pokemon';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, defer, expand, forkJoin, map, of, reduce, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { PokemonDetalle, PokemonItem } from '../models/pokemon.model';
import {
  idDeReferencia, ListaApi, NodoEvolucion, ReferenciaApi, RespuestaEspecie, RespuestaPokemon,
} from '../models/poke-api.model';
import { PokeApiService } from './poke-api.service';

@Injectable({ providedIn: 'root' })
export class PokemonService {
  constructor(private api: PokeApiService, private descargas: DescargasPokemon) {}

  getGeneraciones(): Observable<ReferenciaApi[]> {
    return this.api.get<{ results: ReferenciaApi[] }>('generation').pipe(map((r) => r.results));
  }

  getGeneracion(numero: number): Observable<PokemonItem[]> {
    return this.api.get<{ pokemon_species: ReferenciaApi[] }>(`generation/${numero}`)
      .pipe(map((r) => this.aItems(r.pokemon_species)));
  }

  getTodos(): Observable<PokemonItem[]> {
    const pagina = (offset: number) => this.api.get<ListaApi>(`pokemon-species?limit=1200&offset=${offset}`);
    return pagina(0).pipe(
      expand((r, i) => r.next ? pagina((i + 1) * 1200) : EMPTY),
      reduce((especies, r) => especies.concat(r.results), [] as ReferenciaApi[]),
      map((especies) => this.aItems(especies)),
    );
  }

  getDescargados(): Observable<PokemonItem[]> {
    return defer(() => this.descargas.listar()).pipe(switchMap((inventario) => {
      const generaciones = inventario.filter((paquete) => typeof paquete.id === 'number');
      if (!generaciones.length) return of([]);
      return forkJoin(generaciones.map((p) => this.getGeneracion(Number(p.id)))).pipe(
        map((listas) => [...new Map(listas.flat().map((p) => [p.id, p])).values()]),
      );
    }));
  }

  getDetalle(id: number | string): Observable<PokemonDetalle> {
    return this.api.get<RespuestaPokemon>(`pokemon/${encodeURIComponent(id)}`).pipe(
      map((p) => {
        const arte = p.sprites.other?.['official-artwork'];
        return {
          id: p.id,
          name: p.name,
          especie: p.species.name,
          imagen: arte?.front_default ?? p.sprites.front_default ?? this.imagen(p.id),
          shiny: arte?.front_shiny ?? null,
          tipos: [...p.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
          altura: p.height / 10,
          peso: p.weight / 10,
          stats: p.stats.map((s) => ({ clave: s.stat.name, valor: s.base_stat })),
          ataques: p.moves.map((m) => m.move.name),
          habilidades: p.abilities.map((h) => ({ clave: h.ability.name, oculta: h.is_hidden })),
        };
      }),
    );
  }

  getEspecie(clave: string): Observable<RespuestaEspecie> {
    return this.api.get(`pokemon-species/${encodeURIComponent(clave)}`);
  }

  getEvolucion(id: number): Observable<NodoEvolucion> {
    return this.api.get<{ chain: NodoEvolucion }>(`evolution-chain/${id}`).pipe(map((r) => r.chain));
  }

  getNombre(recurso: 'ability' | 'item' | 'move', clave: string) {
    return this.api.get<{ names: { name: string; language: ReferenciaApi }[] }>(
      `${recurso}/${encodeURIComponent(clave)}`,
    );
  }

  imagen(id: number): string {
    return `${environment.spritesUrl}/other/official-artwork/${id}.png`;
  }

  private aItems(especies: ReferenciaApi[]): PokemonItem[] {
    return especies.map((especie) => {
      const id = idDeReferencia(especie);
      return { id, name: especie.name, imagen: this.imagen(id) };
    }).sort((a, b) => a.id - b.id);
  }
}
