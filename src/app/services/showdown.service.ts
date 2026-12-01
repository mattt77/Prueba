import { Injectable } from '@angular/core';
import { CLAVES_STATS, ClaveStat, Equipo, MAX_IV, MiembroEquipo } from '../models/equipo.model';
import { NombresService } from './nombres.service';

import { firstValueFrom } from 'rxjs';
import { ABREV_EN, claveShowdown, especieShowdown, parsearShowdown } from '../utils/showdown';
import { validarValores } from '../utils/competitivo';
import { EquipoService } from './equipo.service';
import { PokemonService } from './pokemon.service';
import { PokeApiService } from './poke-api.service';
import { ReferenciaApi } from '../models/poke-api.model';
import { TIPOS } from './tipos.service';

const ABREV_ES: Record<ClaveStat, string> = {
  hp: 'PS',
  attack: 'At',
  defense: 'Def',
  'special-attack': 'AtEsp',
  'special-defense': 'DefEsp',
  speed: 'Vel',
};

@Injectable({ providedIn: 'root' })
export class ShowdownService {
  constructor(private nombres: NombresService, private pokemon: PokemonService,
    private equipos: EquipoService, private api: PokeApiService) {}

  async importar(texto: string): Promise<MiembroEquipo[]> {
    const sets = parsearShowdown(texto);
    const [, listado] = await Promise.all([
      firstValueFrom(this.nombres.cargar()),
      firstValueFrom(this.api.get<{ results: ReferenciaApi[] }>('pokemon?limit=2500')),
    ]);
    const miembros: MiembroEquipo[] = [];
    for (const set of sets) {
      const identidad = claveShowdown(set.especie);
      const variante = listado.results.find((p) =>
        claveShowdown(p.name) === identidad || claveShowdown(especieShowdown(p.name)) === identidad);
      if (!variante) throw new Error('importar.datos');
      const detalle = await firstValueFrom(this.pokemon.getDetalle(variante.name));
      const ataques = set.ataques.map((a) => detalle.ataques.find((m) =>
        claveShowdown(this.nombres.ataqueShowdown(m)) === claveShowdown(a)));
      const habilidad = set.habilidad ? detalle.habilidades.find((h) =>
        claveShowdown(h.clave) === claveShowdown(set.habilidad ?? ''))?.clave : undefined;
      const objeto = set.objeto?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (objeto) await firstValueFrom(this.pokemon.getNombre('item', objeto));
      if (set.genero) {
        const especie = await firstValueFrom(this.pokemon.getEspecie(detalle.especie));
        if (especie.gender_rate < 0 || (set.genero === 'F' && especie.gender_rate === 0) ||
          (set.genero === 'M' && especie.gender_rate === 8)) throw new Error('importar.datos');
      }
      if (ataques.some((a) => !a) || (set.habilidad && !habilidad) ||
        !this.nombres.clavesNaturalezas().includes(set.naturaleza) ||
        (set.tera && !TIPOS.includes(set.tera))) throw new Error('importar.datos');

      const miembro: MiembroEquipo = {
        ...this.equipos.crearMiembro(detalle),
        apodo: set.apodo, genero: set.genero, nivel: set.nivel, naturaleza: set.naturaleza,
        habilidad, objeto, tera: set.tera, shiny: set.shiny, evs: set.evs, ivs: set.ivs,
        ataques: ataques.filter((a): a is string => Boolean(a)),
      };
      if (!validarValores(miembro)) throw new Error('importar.datos');
      miembros.push(miembro);
    }
    return miembros;
  }

  // traducido = false → formato de Showdown en inglés (el que se puede importar)
  // traducido = true  → la misma información en español, solo para leer
  exportar(equipo: Equipo, traducido = false): string {
    return equipo.miembros
      .map((m) => this.exportarMiembro(m, traducido, equipo.formato === 'tera'))
      .join('\n\n');
  }

  private exportarMiembro(m: MiembroEquipo, traducido: boolean, tera: boolean): string {
    const abrev = traducido ? ABREV_ES : ABREV_EN;
    const especie = especieShowdown(m.name);
    const nombre = m.apodo ? `${m.apodo.replace(/[\r\n()]/g, '').trim()} (${especie})` : especie;
    const genero = m.genero ? ` (${m.genero})` : '';
    const objeto = m.objeto ? ` @ ${this.nombres.formatear(m.objeto)}` : '';
    const lineas = [`${nombre}${genero}${objeto}`];
    if (m.habilidad) lineas.push(`${traducido ? 'Habilidad' : 'Ability'}: ${this.nombres.formatear(m.habilidad)}`);
    if (tera && m.tera) lineas.push(`${traducido ? 'Tipo tera' : 'Tera Type'}: ${traducido ?
      this.nombres.buscar('tipos', m.tera, 'es') : this.nombres.formatear(m.tera)}`);

    if (m.nivel !== 100) {
      lineas.push(`${traducido ? 'Nivel' : 'Level'}: ${m.nivel}`);
    }

    if (m.shiny) {
      lineas.push(traducido ? 'Shiny: Sí' : 'Shiny: Yes');
    }

    if (traducido) {
      lineas.push(`Naturaleza: ${this.nombres.buscar('naturalezas', m.naturaleza, 'es')}`);
    } else {
      lineas.push(`${this.nombres.naturalezaShowdown(m.naturaleza)} Nature`);
    }

    const evs = CLAVES_STATS.filter((c) => m.evs[c] > 0).map((c) => `${m.evs[c]} ${abrev[c]}`);
    if (evs.length > 0) {
      lineas.push(`EVs: ${evs.join(' / ')}`);
    }

    const ivs = CLAVES_STATS.filter((c) => m.ivs[c] !== MAX_IV).map((c) => `${m.ivs[c]} ${abrev[c]}`);
    if (ivs.length > 0) {
      lineas.push(`IVs: ${ivs.join(' / ')}`);
    }

    m.ataques.forEach((a) => {
      const nombre = traducido
        ? this.nombres.buscar('ataques', a, 'es')
        : this.nombres.ataqueShowdown(a);
      lineas.push(`- ${nombre}`);
    });

    return lineas.join('\n');
  }
}