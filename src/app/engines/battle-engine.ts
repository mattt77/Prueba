import { Battle, Dex, extractChannelMessages, Pokemon, PokemonSet, Side, Teams, TeamValidator } from '@pkmn/sim';
import { Accion, Combatiente, DificultadCPU, EscenarioBatalla, EstadoBatalla, FORMATOS, GrupoAcciones, esFormatoLibre } from './battle-protocol';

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

function combatiente(p?: Pokemon, ocultarPS = false): Combatiente | undefined {
  return p ? {
    nombre: p.name, especie: p.species.name, ps: ocultarPS ? Math.ceil(100 * p.hp / p.maxhp) : p.hp, max: ocultarPS ? 100 : p.maxhp, estado: p.status, nivel: p.level,
    arte: p.species.num > 0 && !p.species.forme ? p.species.num : undefined, shiny: p.set.shiny,
  } : undefined;
}

export class MotorBatalla {
  private readonly batalla: Battle;
  private solicitudes = new WeakMap<object, number>();
  private siguienteSolicitud = 0;

  constructor(formato: string, izquierda: string, derecha: string, private readonly dificultad: DificultadCPU, escenario?: EscenarioBatalla) {
    const reglas = formatoValido(formato);
    const equipos = [importar(izquierda), importar(derecha)];
    if (escenario && reglas.id !== 'gen9customgame') throw new Error('battle.scenarioError');
    if (reglas.gameType === 'doubles' && equipos.some((e) => e.length < 2)) throw new Error('battle.doublesTeam');
    if (!esFormatoLibre(reglas.id)) {
      const validador = new TeamValidator(reglas);
      const errores = equipos.flatMap((e, i) => (validador.validateTeam(e) ?? []).map((m) => `P${i + 1}: ${m}`));
      if (errores.length) throw new Error(errores.join('\n'));
    }
    this.batalla = new Battle({ formatid: reglas.id });
    this.batalla.reportExactHP = false;
    this.batalla.reportPercentages = true;
    this.batalla.setPlayer('p1', { name: 'P1', team: equipos[0] });
    this.batalla.setPlayer('p2', { name: 'P2', team: equipos[1] });
    if (this.batalla.requestState === 'teampreview') {
      for (const lado of this.batalla.sides) this.batalla.choose(lado.id, 'default');
    }
    if (escenario) {
      try { this.prepararEscenario(escenario); }
      catch (error) { this.cerrar(); throw error; }
    }
  }

  actuar(comando: string): EstadoBatalla {
    this.elegir('p1', comando);
    this.turnoCPU(this.batalla.p2, this.batalla.p1);
    return this.estado();
  }

  vistaManual(): EstadoBatalla {
    const siguiente = this.numeroSolicitud(this.batalla.p1) ? 'p1'
      : this.numeroSolicitud(this.batalla.p2) ? 'p2' : 'p1';
    return this.estado(siguiente);
  }

  actuarManual(comando: string) {
    const lado = this.vistaManual().lado ?? 'p1';
    this.elegir(lado, comando);
    return this.vistaManual();
  }

  elegir(id: 'p1' | 'p2', comando: string, solicitud?: number) {
    const b = this.batalla;
    const lado = b[id];
    if (b.ended) throw new Error('battle.actionError');
    if (comando === 'forfeit') {
      b.win(id === 'p1' ? 'p2' : 'p1');
      return;
    }
    if (solicitud !== undefined && solicitud !== this.numeroSolicitud(lado)) throw new Error('battle.actionError');
    const grupos = this.grupos(lado);
    const acciones = comando.split(',').map((a) => a.trim());
    const valida = grupos.length && acciones.length === grupos.length &&
      grupos.every((g, i) => g.acciones.some((a) => a.comando === acciones[i]));
    if (!valida || !b.choose(id, comando)) throw new Error('battle.actionError');
  }

  private numeroSolicitud(lado: Side) {
    const solicitud = lado.activeRequest;
    if (!solicitud || solicitud.wait || lado.isChoiceDone() || this.batalla.ended) return 0;
    let numero = this.solicitudes.get(solicitud);
    if (numero === undefined) {
      numero = ++this.siguienteSolicitud;
      this.solicitudes.set(solicitud, numero);
    }
    return numero;
  }

  private prepararEscenario(e: EscenarioBatalla) {
    const b = this.batalla;
    const permitidos = ['', 'brn', 'par', 'psn', 'tox', 'slp', 'frz'];
    const climas = ['', 'sunnyday', 'raindance', 'sandstorm', 'snowscape'];
    const terrenos = ['', 'electricterrain', 'grassyterrain', 'mistyterrain', 'psychicterrain'];
    if (![e.saludJugador, e.saludRival].every((p) => Number.isInteger(p) && p >= 1 && p <= 100) ||
      !permitidos.includes(e.estadoJugador) || !permitidos.includes(e.estadoRival) ||
      !climas.includes(e.clima) || !terrenos.includes(e.terreno)) throw new Error('battle.scenarioError');
    const a = b.p1.active[0];
    const d = b.p2.active[0];
    a.sethp(Math.max(1, Math.floor(a.maxhp * e.saludJugador / 100)));
    d.sethp(Math.max(1, Math.floor(d.maxhp * e.saludRival / 100)));
    if ((e.estadoJugador && !a.setStatus(e.estadoJugador, a)) ||
      (e.estadoRival && !d.setStatus(e.estadoRival, d))) throw new Error('battle.scenarioStatus');
    if (e.clima) b.field.setWeather(e.clima, a);
    if (e.terreno) b.field.setTerrain(e.terreno, a);
    if (e.rocasJugador) b.p1.addSideCondition('stealthrock', d);
    if (e.rocasRival) b.p2.addSideCondition('stealthrock', a);
    const rango = (valor: number, min: number, max: number) =>
      Number.isInteger(valor) && valor >= min && valor <= max;
    const editar = (p: Pokemon, opuesto: Pokemon, capas = 0, nivel = 0, porcentaje = 100) => {
      if (!rango(capas, 0, 3) || !rango(nivel, -6, 6) || !rango(porcentaje, 0, 100)) throw new Error('battle.scenarioError');
      for (let i = 0; i < capas; i++) p.side.addSideCondition('spikes', opuesto);
      if (nivel) p.setBoost({ spe: nivel });
      const movimiento = p.moveSlots[0];
      if (movimiento && porcentaje < 100) p.deductPP(movimiento.id,
        movimiento.pp - Math.floor(movimiento.pp * porcentaje / 100));
    };
    editar(a, d, e.puasJugador, e.velocidadJugador, e.ppJugador);
    editar(d, a, e.puasRival, e.velocidadRival, e.ppRival);
    b.makeRequest('move');
  }

  simular(limiteTurnos = 200) {
    const b = this.batalla;
    for (let acciones = 0; acciones < limiteTurnos * 4 && !b.ended && b.turn <= limiteTurnos; acciones++) {
      this.turnoCPU(b.p1, b.p2);
      this.turnoCPU(b.p2, b.p1);
    }
    return { ganador: b.winner, acabado: b.ended, turnos: b.turn, ...this.resumenSimulado() };
  }

  private resumenSimulado() {
    const lados = [{ daño: 0, caidas: 0 }, { daño: 0, caidas: 0 }];
    const ps = new Map<string, number>();
    for (const linea of extractChannelMessages(this.batalla.log.join('\n'), [-1])[-1]) {
      const [, evento, jugador, salud] = linea.split('|');
      const ubicacion = /^p([12])[a-z]:/.exec(jugador ?? '');
      if (!ubicacion) continue;
      const lado = lados[+ubicacion[1] - 1];
      if (evento === 'faint') {
        lado.caidas++;
        continue;
      }
      const valor = evento === 'switch' || evento === 'drag' ? linea.split('|')[4] :
        evento === '-damage' || evento === '-heal' ? salud : undefined;
      const hp = /^\d+(?=\/| fnt)/.exec(valor ?? '');
      if (!hp) continue;
      const actual = Number(hp[0]);
      if (evento === '-damage') lado.daño += Math.max(0, (ps.get(jugador) ?? actual) - actual);
      ps.set(jugador, actual);
    }
    return { danoP1: lados[0].daño, danoP2: lados[1].daño, caidasP1: lados[0].caidas, caidasP2: lados[1].caidas };
  }

  estado(id: 'p1' | 'p2' = 'p1', privado = false): EstadoBatalla {
    const b = this.batalla;
    const lado = b[id];
    const contrario = lado.foe;
    const canal = privado ? id === 'p1' ? 1 : 2 : 0;
    const grupos = this.grupos(lado);
    const activos = (s: Side, ocultar = false) => s.active.flatMap((p) => {
      const dato = combatiente(p, ocultar);
      return dato ? [dato] : [];
    });
    const eventos = extractChannelMessages(b.log.join('\n'), [canal])[canal]
      .filter((linea) => /^\|(?:turn|move|switch|drag|faint|win|tie|-damage|-heal|-status|-weather|-fieldstart|-fieldend|-terastallize)\|/.test(linea));
    return {
      turno: b.turn, lado: id, terminado: b.ended, ganador: b.winner,
      jugador: combatiente(lado.active[0]), rival: combatiente(contrario.active[0], privado),
      activosJugador: activos(lado), activosRival: activos(contrario, privado),
      grupos, acciones: grupos.length === 1 ? grupos[0].acciones : [],
      solicitud: this.numeroSolicitud(lado), eventos: eventos.slice(-160),
      clima: b.field.weather, terreno: b.field.terrain,
    };
  }

  cerrar() { this.batalla.destroy(); }

  private grupos(lado: Side): GrupoAcciones[] {
    const peticion = lado.activeRequest;
    if (this.batalla.ended || !peticion || peticion.wait || peticion.teamPreview || lado.isChoiceDone()) return [];
    const disponibles: Accion[] = peticion.side.pokemon.flatMap((p, i) =>
      p.active || p.condition.endsWith(' fnt') ? [] :
        [{ comando: `switch ${i + 1}`, nombre: p.ident.split(': ')[1], clase: 'switch' }]);
    const pasar: Accion = { comando: 'pass', nombre: 'battle.pass', clase: 'special' };
    return lado.active.map((pokemon, posicion) => {
      const nombre = pokemon?.name ?? `#${posicion + 1}`;
      if (peticion.forceSwitch) {
        const hayCupo = disponibles.length > 0;
        const opciones = peticion.forceSwitch[posicion] && hayCupo ? [...disponibles] : [pasar];
        if (peticion.forceSwitch[posicion] && hayCupo && disponibles.length < peticion.forceSwitch.filter(Boolean).length) {
          opciones.push(pasar);
        }
        return { posicion, nombre, acciones: opciones };
      }
      if (!pokemon || pokemon.fainted) return { posicion, nombre, acciones: [pasar] };
      const actual = 'active' in peticion ? peticion.active[posicion] : undefined;
      const movimientos: Accion[] = actual?.moves.flatMap((m, i) => {
        if (m.disabled) return [];
        const dex = this.batalla.dex;
        const opciones = [{ sufijo: '', etiqueta: m.move, objetivo: m.target, clase: 'move' as const }];
        const especial = (sufijo: string, etiqueta: string, objetivo = m.target) =>
          ({ sufijo, etiqueta, objetivo, clase: 'special' as const });
        const extras = [
          ...(actual.canTerastallize ? [especial(' terastallize', m.move + ' · Tera')] : []),
          ...(actual.canMegaEvo ? [especial(' mega', m.move + ' · Mega')] : []),
          ...(actual.canUltraBurst ? [especial(' ultra', m.move + ' · Ultra')] : []),
          ...(actual.canDynamax && actual.maxMoves?.maxMoves[i] && !actual.maxMoves.maxMoves[i].disabled
            ? [especial(' dynamax', actual.maxMoves.maxMoves[i].move, actual.maxMoves.maxMoves[i].target)] : []),
        ];
        const z = this.batalla.actions.getZMove(dex.moves.get(m.id), pokemon);
        if (actual.canZMove && z) extras.push(especial(' zmove', z, dex.moves.get(z).target));
        return [...opciones, ...extras].flatMap((mov) => {
          const comando = `move ${i + 1}`;
          const dato: Accion = { comando: comando + mov.sufijo, nombre: mov.etiqueta, pp: m.pp, maxpp: m.maxpp, clase: mov.clase };
          if (lado.active.length < 2 || !mov.objetivo || !this.batalla.actions.targetTypeChoices(mov.objetivo)) return [dato];
          return [...lado.foe.active, ...lado.active].flatMap((objetivo) => {
            if (!objetivo || objetivo.fainted) return [];
            const lugar = pokemon.getLocOf(objetivo);
            if (!this.batalla.validTargetLoc(lugar, pokemon, mov.objetivo as string)) return [];
            return [{ ...dato, comando: `${comando} ${lugar}${mov.sufijo}`, nombre: `${mov.etiqueta} → ${objetivo.name}` }];
          });
        });
      }) ?? [];
      return { posicion, nombre, acciones: [...movimientos, ...(actual?.trapped ? [] : disponibles)] };
    });
  }

  private turnoCPU(cpu: Side, contrario: Side) {
    const b = this.batalla;
    if (b.ended || !cpu.activeRequest || cpu.activeRequest.wait || cpu.isChoiceDone()) return;
    const grupos = this.grupos(cpu);
    if (grupos.length > 1) {
      // La selección por defecto de Showdown resuelve objetivos y cambios forzados en dobles.
      b.choose(cpu.id, 'default');
      return;
    }
    const propias = grupos[0]?.acciones ?? [];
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
