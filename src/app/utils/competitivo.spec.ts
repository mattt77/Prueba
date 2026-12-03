import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/sim';
import { MiembroEquipo } from '../models/equipo.model';
import { efectoNaturaleza, estadisticaFinal, NATURALEZAS, validarValores } from './competitivo';
import { parsearShowdown } from './showdown';
import { buscarObjetoEquipable, OBJETOS_COMPETITIVOS } from './objetos-equipables';

const set = [
  'Leaf (Bulbasaur) (F) @ Leftovers', 'Ability: Overgrow', 'Level: 50', 'Modest Nature',
  'EVs: 252 SpA / 252 Spe / 6 HP', 'IVs: 0 Atk', 'Tera Type: Fire', 'Shiny: Yes', '- Tackle',
].join('\n');

function miembro(texto = set): MiembroEquipo {
  return {
    ...parsearShowdown(texto)[0], pokemonId: 1, name: 'bulbasaur', imagen: '', tipos: ['grass', 'poison'],
  };
}

describe('Estadísticas e importación competitiva', () => {
  it('ofrece objetos con efecto en combate y preserva los identificadores de equipos anteriores', () => {
    const seleccionables = new Set(OBJETOS_COMPETITIVOS.map((o) => o.clave));
    for (const objeto of ['leftovers', 'heavy-duty-boots', 'light-clay', 'lagging-tail', 'sitrus-berry', 'charizardite-x']) {
      expect(seleccionables.has(objeto), objeto).toBe(true);
    }
    for (const objeto of ['dome-fossil', 'old-amber', 'rare-bone', 'everstone', 'fire-stone', 'ability-patch']) {
      expect(seleccionables.has(objeto), objeto).toBe(false);
    }
    expect(buscarObjetoEquipable('Dome Fossil')?.clave).toBe('dome-fossil');
  });

  it('coincide con los efectos de las 25 naturalezas de Showdown', () => {
    const claves = { atk: 'attack', def: 'defense', spe: 'speed', spa: 'special-attack', spd: 'special-defense', hp: 'hp' };
    expect(NATURALEZAS).toHaveLength(25);
    for (const clave of NATURALEZAS) {
      const { plus, minus, exists } = Dex.natures.get(clave);
      expect(exists).toBe(true);
      expect(efectoNaturaleza(clave), clave).toEqual(plus && minus && plus !== minus
        ? { sube: claves[plus], baja: claves[minus] }
        : null);
    }
    expect(efectoNaturaleza('')).toBeNull();
  });

  it('aplica nivel, naturaleza, EV e IV y la excepción de Shedinja', () => {
    const m = miembro();
    expect(estadisticaFinal(65, 'special-attack', m)).toBe(128);
    expect(estadisticaFinal(49, 'attack', m)).toBe(48);
    expect(estadisticaFinal(45, 'hp', m)).toBe(121);
    expect(estadisticaFinal(1, 'hp', { ...m, pokemonId: 292 })).toBe(1);
  });

  it('reconoce encabezado, naturaleza, distribución y tera', () => {
    expect(parsearShowdown(set)[0]).toMatchObject({
      especie: 'Bulbasaur', apodo: 'Leaf', genero: 'F', objeto: 'Leftovers',
      shiny: true, tera: 'fire', nivel: 50, naturaleza: 'modest',
      ataques: ['Tackle'], evs: { hp: 6 }, ivs: { attack: 0 },
    });
    expect(parsearShowdown('Bulbasaur (F)')[0]).toMatchObject({ especie: 'Bulbasaur', genero: 'F' });
    expect(parsearShowdown('Bulbasaur')[0].apodo).toBeUndefined();
  });

  it('rechaza nivel fuera de rango, más de 510 EV, más de 252 EV en un stat y más de 31 IV', () => {
    expect(validarValores(miembro())).toBe(true);
    for (const [original, cambio] of [
      ['50', '101'], ['6 HP', '7 HP'], ['252 SpA', '253 SpA'], ['0 Atk', '32 Atk'],
    ]) {
      expect(validarValores(miembro(set.replace(original, cambio)))).toBe(false);
    }
  });

  it('rechaza un séptimo Pokémon, movimientos duplicados y atributos no admitidos', () => {
    expect(() => parsearShowdown(Array(7).fill(set).join('\n\n'))).toThrow('importar.cupo');
    expect(() => parsearShowdown(set + '\n- Tackle')).toThrow('importar.datos');
    expect(() => parsearShowdown(set + '\nEVs: 4 HP')).toThrow('importar.formato');
  });
});
