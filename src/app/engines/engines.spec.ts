import { describe, expect, it } from 'vitest';
import { MotorBatalla, validarEquipo } from './battle-engine';
import { CampoCalculo, PokemonCalculo, compararConfiguraciones, compararVelocidad, danos, optimizarSupervivencia } from './damage-engine';
import { parsearShowdown } from '../utils/showdown';

const pikachu = 'Pikachu\nAbility: Static\n- Thunderbolt';
const blastoise = 'Blastoise\nAbility: Torrent\n- Surf';
const a: PokemonCalculo = { nombre: 'Pikachu', nivel: 100, naturaleza: 'Hardy', objeto: '', habilidad: '', estado: '', tera: false, velocidad: 0 };
const b: PokemonCalculo = { ...a, nombre: 'Blastoise' };
const campo: CampoCalculo = { clima: '', terreno: '', reflect: false, lightScreen: false, veil: false,
  rocks: false, spikes: 0, helping: false, crit: false, doubles: false };

describe('Motores competitivos', () => {
  it('calcula el rango de Thunderbolt y aplica Pantalla Luz', () => {
    const [resultado] = danos(9, a, b, ['Thunderbolt'], campo);
    expect([resultado.minimo, resultado.maximo]).toEqual([108, 128]);
    expect(danos(9, a, b, ['Thunderbolt'], { ...campo, lightScreen: true })[0].maximo).toBeLessThan(128);
  });

  it('compara velocidad con Viento Afín y detecta objetivos fuera de alcance', () => {
    expect(compararVelocidad(a, b, false, false)).toMatchObject({ inversion: 0 });
    const invertido = compararVelocidad(a, b, false, true);
    expect(invertido.uno).toBeLessThan(invertido.dos);
    expect(invertido.inversion).toBeUndefined();
  });

  it('preserva componentes legados de Showdown con límites', () => {
    expect(parsearShowdown(pikachu + '\nGigantamax: Yes\nDynamax Level: 8\nHappiness: 0')[0])
      .toMatchObject({ gigantamax: true, dynamaxNivel: 8, amistad: 0 });
    expect(() => parsearShowdown(pikachu + '\nDynamax Level: 11')).toThrow('importar.datos');
  });

  it('rechaza especies prohibidas y acepta un set competitivo permitido', () => {
    expect(validarEquipo('Mewtwo\nAbility: Pressure\nEVs: 252 SpA\n- Psychic', 'gen9ou').join(' ')).toMatch(/banned/i);
    expect(validarEquipo(pikachu + '\nEVs: 252 SpA / 252 Spe', 'gen9ou')).toEqual([]);
  });

  it('ejecuta acciones reales y finaliza por rendición', () => {
    const motor = new MotorBatalla('gen9customgame', pikachu, blastoise.replace('- Surf', '- Tackle'), 'easy');
    try {
      const inicial = motor.estado();
      expect(inicial.turno).toBe(1);
      expect(() => motor.actuar('move 5')).toThrow('battle.actionError');
      const resultado = motor.actuar('move 1');
      expect(resultado.eventos.some((linea) => linea.includes('Thunderbolt'))).toBe(true);
      expect(resultado.rival!.ps).toBeLessThan(inicial.rival!.ps);
      expect(motor.actuar('forfeit')).toMatchObject({ terminado: true, ganador: 'P2' });
    } finally { motor.cerrar(); }
  });
});

describe('Equipo Random Battle', () => {
  it('genera un equipo Gen 9 con especies y movimientos del motor', async () => {
    const { TeamGenerators } = await import('@pkmn/randoms');
    const { Dex } = await import('@pkmn/sim');
    const equipo = TeamGenerators.getTeamGenerator('gen9randombattle').getTeam();
    expect(equipo).toHaveLength(6);
    expect(equipo.every((m) => Dex.species.get(m.species).exists &&
      m.moves.length === 4 && m.moves.every((movimiento) => Dex.moves.get(movimiento).exists))).toBe(true);
  });
});

describe('Dobles y entrenamiento', () => {
  it('ejecuta dos acciones con objetivos distintos', () => {
    const propio = pikachu + '\n\nCharizard\nAbility: Blaze\n- Flamethrower';
    const rival = blastoise + '\n\nVenusaur\nAbility: Overgrow\n- Vine Whip';
    const motor = new MotorBatalla('gen9doublescustomgame', propio, rival, 'easy');
    try {
      const actual = motor.estado();
      expect(actual.activosJugador.map((p) => p.nombre)).toEqual(['Pikachu', 'Charizard']);
      expect(actual.grupos[0]?.acciones.map((a) => a.comando)).toContain('move 1 2');
      const resultado = motor.actuar('move 1 1, move 1 2');
      expect(resultado.eventos.some((l) => /Thunderbolt\|p2a: Blastoise/.test(l))).toBe(true);
      expect(resultado.eventos.some((l) => /Flamethrower\|p2b: Venusaur/.test(l))).toBe(true);
    } finally { motor.cerrar(); }
  });

  it('aplica PS, parálisis, clima, terreno y rocas antes de la primera acción', () => {
    const motor = new MotorBatalla('gen9customgame', pikachu, blastoise, 'easy', {
      saludJugador: 50, saludRival: 75, estadoJugador: '', estadoRival: 'par',
      clima: 'raindance', terreno: 'grassyterrain', rocasJugador: true, rocasRival: false,
    });
    try {
      const actual = motor.estado();
      expect(actual.jugador?.ps).toBe(Math.floor(actual.jugador!.max / 2));
      expect(actual.rival).toMatchObject({ estado: 'par' });
      expect(actual.clima).toBe('raindance');
      expect(actual.terreno).toBe('grassyterrain');
      expect(motor.actuar('move 1').eventos.some((evento) => evento.includes('Thunderbolt'))).toBe(true);
    } finally { motor.cerrar(); }
  });
});

describe('Entrenamiento competitivo', () => {
  it('compara el mismo ataque con objeto y naturaleza alternativos', () => {
    const r = compararConfiguraciones(9, a, b, ['Thunderbolt'], campo, { objeto: 'Life Orb', naturaleza: 'Modest' });
    expect(r.inicial[0].maximo).toBe(128);
    expect(r.alternativo[0].maximo).toBeGreaterThan(r.inicial[0].maximo);
    expect(() => danos(9, a, { ...b, evs: {
      hp: 252, attack: 252, defense: 252, 'special-attack': 0, 'special-defense': 0, speed: 0,
    } }, ['Thunderbolt'], campo)).toThrow('v2.spreadError');
  });

  it('busca la distribución mínima para resistir un golpe directo', () => {
    expect(optimizarSupervivencia(9, a, b, 'Thunderbolt', campo, 'special-defense'))
      .toMatchObject({ hp: 0, defensa: 0, maximo: 128, maxPS: 299 });
  });

  it('alterna jugadores del control local con la misma partida', () => {
    const motor = new MotorBatalla('gen9customgame', pikachu, blastoise.replace('- Surf', '- Tackle'), 'easy');
    try {
      expect(motor.vistaManual().lado).toBe('p1');
      expect(motor.actuarManual('move 1').lado).toBe('p2');
      expect(motor.actuarManual('move 1')).toMatchObject({ lado: 'p1', turno: 2 });
    } finally { motor.cerrar(); }
  });
});
