import { describe, expect, it } from 'vitest';
import { resumirUsos } from './metajuego.service';

describe('estadísticas agregadas de Smogon', () => {
  it('ordena por uso ponderado y descarta filas o porcentajes inválidos', () => {
    const datos = resumirUsos({ battles: 200, pokemon: {
      Pikachu: { usage: { weighted: 0.2 }, moves: { Tackle: 0.1, Thunderbolt: 0.9, Nothing: 1, Scratch: -1 } },
      Blastoise: { usage: { weighted: 0.8 } },
      Charizard: { usage: { weighted: 5 } },
      Venusaur: { usage: { raw: 0.9 } },
    } });
    expect(datos.batallas).toBe(200);
    expect(datos.pokemon.map((p) => p.especie)).toEqual(['Blastoise', 'Pikachu']);
    expect(datos.pokemon[1].movimientos.map((m) => m.nombre)).toEqual(['Thunderbolt', 'Tackle']);
  });

  it('rechaza datos sin partidas o sin filas utilizables', () => {
    expect(() => resumirUsos({ battles: 0, pokemon: {} })).toThrow('meta.error');
    expect(() => resumirUsos({ battles: 1, pokemon: {} })).toThrow('meta.error');
  });
});
