import { Dex, Teams, TeamValidator, toID } from '@pkmn/sim';
import { TeamGenerators } from '@pkmn/randoms';
import { describe, expect, it } from 'vitest';
import { esFormatoLibre, FORMATOS, GeneracionEquipo, MODOS_GENERACION } from './battle-protocol';
import { componerEquipo } from './team-generator';

function generar(cambios: Partial<GeneracionEquipo> = {}) {
  const opciones: GeneracionEquipo = {
    formato: 'gen9customgame', modo: 'random', especie: '', semilla: '1,2,3,4',
    monotipo: 'water', origen: 1, clima: 'rain', ...cambios,
  };
  const generador = TeamGenerators.getTeamGenerator(opciones.formato.slice(0, 4) + 'randombattle', '1,2,3,4');
  return componerEquipo(opciones, generador);
}

describe('composición seeded de Battle Lab', () => {
  it.each(MODOS_GENERACION)('genera seis integrantes distintos en modalidad %s', (modo) => {
    const formato = modo === 'format' ? 'gen9ou' : 'gen9customgame';
    const equipo = generar({ modo, formato, especie: modo === 'species' ? 'Charizard' : '' });
    expect(equipo).toHaveLength(6);
    const especies = equipo.map((p) => Dex.species.get(p.species));
    expect(new Set(especies.map((s) => s.baseSpecies)).size).toBe(6);
    expect(equipo.every((p) => !p.shiny)).toBe(true);
    if (modo === 'mono') expect(especies.every((s) => s.types.includes('Water'))).toBe(true);
    if (modo === 'generation') expect(especies.every((s) => s.gen === 1)).toBe(true);
    if (modo === 'species') expect(especies.some((s) => s.id === 'charizard')).toBe(true);
    if (modo === 'format') expect(new TeamValidator(formato).validateTeam(equipo)).toBeNull();
    if (modo === 'weather') {
      const funciones = equipo.map((p) => [p.ability, ...p.moves].map(toID));
      const setter = funciones.findIndex((f) => f.includes(toID('drizzle')) || f.includes(toID('raindance')));
      expect(setter).toBeGreaterThanOrEqual(0);
      expect(funciones.some((f, i) => i !== setter && f.some((m) =>
        ['swiftswim', 'raindish', 'hydration', 'dryskin', 'thunder', 'hurricane'].includes(m)))).toBe(true);
    }
  });

  it('reproduce un monotipo y distingue los criterios inválidos de una muestra insuficiente', () => {
    expect(Teams.export(generar({ modo: 'mono' }))).toBe(Teams.export(generar({ modo: 'mono' })));
    expect(() => generar({ modo: 'species' })).toThrow('battle.randomSpecies');
    expect(() => generar({ modo: 'generation', formato: 'gen7customgame', origen: 9 })).toThrow('battle.randomCriteria');
  });

  it.each(FORMATOS.map((f) => f.id).filter((f) => !esFormatoLibre(f) && f !== 'gen9ou'))('valida la composición para %s', (formato) => {
    expect(new TeamValidator(formato).validateTeam(generar({ formato, modo: 'format' }))).toBeNull();
  });

  it('acepta una distribución personalizada de roles', () => {
    const equipo = generar({ modo: 'roles', roles: Array.from({ length: 6 }, () => 'wall' as const) });
    expect(equipo.every((set) => {
      const stats = Dex.species.get(set.species).baseStats;
      return stats.hp + Math.max(stats.def, stats.spd) >= 170;
    })).toBe(true);
  });
});
