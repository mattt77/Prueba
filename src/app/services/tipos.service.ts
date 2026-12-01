import { Injectable } from '@angular/core';
import { Observable, from, mergeMap, ReplaySubject, timer, toArray } from 'rxjs';
import { map, share, tap } from 'rxjs/operators';
import { PokeApiService } from './poke-api.service';
import { RespuestaTipo, idDeReferencia } from '../models/poke-api.model';

export const TIPOS = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];

export interface Efectividad {
  tipo: string;
  multiplicador: number;
}
export interface ResumenTipo {
  tipo: string;
  debiles: number;
  resistentes: number;
  inmunes: number;
}
@Injectable({ providedIn: 'root' })
export class TiposService {
  private readonly relaciones = new Map<string, RespuestaTipo>();
  private carga$?: Observable<void>;

  constructor(private api: PokeApiService) {}

  cargar(): Observable<void> {
    return this.carga$ ??= from(TIPOS).pipe(
      mergeMap((tipo) => this.api.get<RespuestaTipo>(`type/${tipo}`).pipe(
        tap((respuesta) => this.relaciones.set(tipo, respuesta)),
      ), 4),
      toArray(),
      map(() => undefined),
      share({ connector: () => new ReplaySubject<void>(1), resetOnComplete: false, resetOnRefCountZero: () => timer(0) }),
    );
  }

  miembros(tipo: string): Observable<Set<number>> {
    return this.api.get<RespuestaTipo>(`type/${tipo}`).pipe(
      map((r) => new Set(r.pokemon.map((p) => idDeReferencia(p.pokemon)))),
    );
  }

  ofensivas(tipo: string): Efectividad[] {
    return TIPOS.map((defensor) => ({
      tipo: defensor, multiplicador: this.multiplicador(tipo, [defensor]),
    }));
  }

  multiplicador(atacante: string, defensores: string[]): number {
    return defensores.reduce((total, defensor) => {
      const rel = this.relaciones.get(defensor)?.damage_relations;
      if (!rel) return total;
      if (rel.no_damage_from.some((t) => t.name === atacante)) return 0;
      if (rel.double_damage_from.some((t) => t.name === atacante)) return total * 2;
      if (rel.half_damage_from.some((t) => t.name === atacante)) return total * 0.5;
      return total;
    }, 1);
  }

  efectividades(defensores: string[]): Efectividad[] {
    return TIPOS.map((t) => ({
      tipo: t,
      multiplicador: this.multiplicador(t, defensores),
    }));
  }
    // Para cada tipo atacante, cuenta cuántos miembros son débiles, resistentes o inmunes
  resumenEquipo(tiposMiembros: string[][]): ResumenTipo[] {
    return TIPOS.map((tipo) => {
      const resumen: ResumenTipo = { tipo, debiles: 0, resistentes: 0, inmunes: 0 };
      tiposMiembros.forEach((defensores) => {
        const x = this.multiplicador(tipo, defensores);
        if (x === 0) {
          resumen.inmunes++;
        } else if (x > 1) {
          resumen.debiles++;
        } else if (x < 1) {
          resumen.resistentes++;
        }
      });
      return resumen;
    });
  }
}