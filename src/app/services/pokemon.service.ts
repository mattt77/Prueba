import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { PokemonDetalle, PokemonItem } from '../models/pokemon.model';
import {
  idDeReferencia, NodoEvolucion, ReferenciaApi, RespuestaEspecie, RespuestaPokemon,
} from '../models/poke-api.model';
import { PokeApiService } from './poke-api.service';

@Injectable({ providedIn: 'root' })
export class PokemonService {
  constructor(private api: PokeApiService) {}

  getGeneraciones(): Observable<ReferenciaApi[]> {
    return this.api.get<{ results: ReferenciaApi[] }>('generation').pipe(map((r) => r.results));
  }

  getGeneracion(numero: number): Observable<PokemonItem[]> {
    return this.api.get<{ pokemon_species: ReferenciaApi[] }>(`generation/${numero}`)
      .pipe(map((r) => this.aItems(r.pokemon_species)));
  }

  getTodos(): Observable<PokemonItem[]> {
    return this.api.get<{ results: ReferenciaApi[] }>('pokemon-species?limit=2000')
      .pipe(map((r) => this.aItems(r.results)));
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
