import { Battle, Dex, extractChannelMessages, Pokemon, PokemonSet, Side, Teams, TeamValidator } from '@pkmn/sim';
import { Accion, Combatiente, DificultadCPU, EstadoBatalla, FORMATOS } from './battle-protocol';

function formatoValido(formato: string) {
  if (!FORMATOS.some((f) => f.id === formato)) throw new Error('battle.formatError');
  return Dex.formats.get(formato);
}

export function fichaFormato(formato: string) {
  const f = formatoValido(formato);
  return { nombre: f.name, reglas: f.ruleset, prohibiciones: f.banlist };
}

function importar(texto: string): PokemonSet[] {
  if (texto.length > 16_000) throw new Error('battle.teamError');
  const sets = Teams.import(texto);
  if (!sets?.length || sets.length > 6) throw new Error('battle.teamError');
  if (sets.some((s) => !Dex.species.get(s.species).exists ||
    !s.moves?.length || s.moves.length > 4 || s.moves.some((m) => !Dex.moves.get(m).exists) ||
    (s.item && !Dex.items.get(s.item).exists) ||
    (s.ability && !Dex.abilities.get(s.ability).exists))) throw new Error('battle.teamError');
  return sets;
}

export function validarEquipo(texto: string, formato: string): string[] {
  const reglas = formatoValido(formato);
  return new TeamValidator(reglas).validateTeam(importar(texto)) ?? [];
}

function combatiente(p?: Pokemon): Combatiente | undefined {
  return p ? {
    nombre: p.name, especie: p.species.name, ps: p.hp, max: p.maxhp, estado: p.status, nivel: p.level,
  } : undefined;
}

export class MotorBatalla {
  private readonly batalla: Battle;

  constructor(formato: string, izquierda: string, derecha: string, private readonly dificultad: DificultadCPU) {
    const reglas = formatoValido(formato);
    const equipos = [importar(izquierda), importar(derecha)];
    if (reglas.id !== 'gen9customgame') {
      const validador = new TeamValidator(reglas);
      const errores = equipos.flatMap((e, i) => (validador.validateTeam(e) ?? []).map((m) => `P${i + 1}: ${m}`));
      if (errores.length) throw new Error(errores.join('\n'));
    }
    this.batalla = new Battle({
      formatid: reglas.id, p1: { name: 'P1', team: equipos[0] }, p2: { name: 'P2', team: equipos[1] },
    });
    if (this.batalla.requestState === 'teampreview') {
      for (const lado of this.batalla.sides) this.batalla.choose(lado.id, 'default');
    }
  }

  actuar(comando: string): EstadoBatalla {
    if (this.batalla.ended) return this.estado();
    if (comando === 'forfeit') {
      this.batalla.win('p2');
      return this.estado();
    }
    const acciones = this.acciones(this.batalla.p1);
    if (!acciones.some((a) => a.comando === comando) || !this.batalla.choose('p1', comando)) {
      throw new Error('battle.actionError');
    }
    this.turnoCPU(this.batalla.p2, this.batalla.p1);
    return this.estado();
  }

  simular(limiteTurnos = 200) {
    const b = this.batalla;
    for (let acciones = 0; acciones < limiteTurnos * 4 && !b.ended && b.turn <= limiteTurnos; acciones++) {
      this.turnoCPU(b.p1, b.p2);
      this.turnoCPU(b.p2, b.p1);
    }
    return { ganador: b.winner, acabado: b.ended, turnos: b.turn };
  }

  estado(): EstadoBatalla {
    const b = this.batalla;
    const eventos = extractChannelMessages(b.log.join('\n'), [0])[0]
      .filter((linea) => /^\|(?:turn|move|switch|drag|faint|win|tie|-damage|-heal|-status|-weather|-fieldstart|-fieldend|-terastallize)\|/.test(linea));
    return {
      turno: b.turn, terminado: b.ended, ganador: b.winner,
      jugador: combatiente(b.p1.active[0]), rival: combatiente(b.p2.active[0]),
      acciones: b.ended ? [] : this.acciones(b.p1), eventos: eventos.slice(-160),
      clima: b.field.weather, terreno: b.field.terrain,
    };
  }

  cerrar() { this.batalla.destroy(); }

  private acciones(lado: Side): Accion[] {
    const peticion = lado.activeRequest;
    if (!peticion || peticion.wait || peticion.teamPreview) return [];
    const actual = 'active' in peticion ? peticion.active[0] : undefined;
    const movimientos: Accion[] = actual?.moves.flatMap((m, i) => {
      if (m.disabled) return [];
      const comando = `move ${i + 1}`;
      const dato: Accion = { comando, nombre: m.move, pp: m.pp, maxpp: m.maxpp, clase: 'move' };
      return actual.canTerastallize
        ? [dato, { ...dato, clase: 'special', comando: comando + ' terastallize', nombre: `${m.move} · Tera` }]
        : [dato];
    }) ?? [];
    const cambios: Accion[] = actual?.trapped ? [] : peticion.side.pokemon.flatMap((p, i) =>
      p.active || p.condition.endsWith(' fnt') ? [] :
        [{ comando: `switch ${i + 1}`, nombre: p.ident.split(': ')[1], clase: 'switch' }]);
    return [...movimientos, ...cambios];
  }

  private turnoCPU(cpu: Side, contrario: Side) {
    const b = this.batalla;
    if (b.ended || !cpu.activeRequest || cpu.activeRequest.wait || cpu.isChoiceDone()) return;
    const propias = this.acciones(cpu);
    const movimientos = propias.filter((a) => a.clase === 'move');
    const opciones = movimientos.length ? movimientos : propias;
    const rival = contrario.active[0];
    const propio = cpu.active[0];
    let accion = opciones[Math.floor(Math.random() * opciones.length)];
    if (rival && propio && movimientos.length && this.dificultad !== 'easy') {
      // Sólo se puntúan los movimientos propios y los tipos visibles del rival.
      const puntuar = (a: Accion) => {
        const mov = b.dex.moves.get(a.nombre);
        if (!mov.exists || !b.dex.getImmunity(mov.type, rival)) return 0;
        return mov.basePower * 2 ** b.dex.getEffectiveness(mov.type, rival) *
          (propio.hasType(mov.type) ? 1.5 : 1) *
          (this.dificultad === 'hard' ? (mov.accuracy === true ? 1 : mov.accuracy / 100) : 1);
      };
      accion = [...opciones].sort((a, c) => puntuar(c) - puntuar(a))[0];
    }
    if (!accion || !b.choose(cpu.id, accion.comando)) b.choose(cpu.id, 'default');
  }
}
