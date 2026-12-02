import { Teams, toID, PRNGSeed } from '@pkmn/sim';
import { fichaFormato, MotorBatalla, validarEquipo } from '../engines/battle-engine';
import { LoteBatallas, PeticionBatalla, RespuestaBatalla, esGeneracionAleatoria } from '../engines/battle-protocol';

let batalla: MotorBatalla | undefined;
let manual = false;

addEventListener('message', async ({ data }: MessageEvent<PeticionBatalla>) => {
  let respuesta: RespuestaBatalla;
  try {
    if (data.tipo === 'random') {
      const { TeamGenerators } = await import('@pkmn/randoms');
      if (!esGeneracionAleatoria(data.formato)) throw new Error('battle.formatError');
      const semilla = data.semilla.trim();
      if (semilla && (!/^\d{1,5}(,\d{1,5}){3}$/.test(semilla) ||
        semilla.split(',').some((n) => Number(n) > 65535))) throw new Error('battle.invalidSeed');
      const generador = TeamGenerators.getTeamGenerator(data.formato.replace('customgame', 'randombattle'),
        semilla ? semilla as PRNGSeed : undefined);
      const especie = toID(data.especie);
      let texto = '';
      for (let i = 0; i < (especie ? 100 : 1); i++) {
        const equipo = generador.getTeam();
        if (!especie || equipo.some((m) => toID(m.species) === especie)) {
          texto = Teams.export(equipo);
          break;
        }
      }
      if (!texto) throw new Error('battle.randomNotFound');
      respuesta = { tipo: 'random', lado: data.lado, texto };
    } else if (data.tipo === 'simulate') {
      if (!Number.isInteger(data.cantidad) || data.cantidad < 1 || data.cantidad > 100) {
        throw new Error('battle.batchError');
      }
      const lote: LoteBatallas = {
        objetivo: data.cantidad, completados: 0, victorias: 0, derrotas: 0, empates: 0, inconclusos: 0, turnos: 0,
        milisegundos: 0, danoP1: 0, danoP2: 0, caidasP1: 0, caidasP2: 0,
      };
      while (lote.completados < lote.objetivo) {
        const copia = new MotorBatalla(data.formato, data.izquierda, data.derecha, data.dificultad, data.escenario);
        try {
          const inicio = performance.now();
          const r = copia.simular();
          lote.milisegundos += performance.now() - inicio;
          if (!r.acabado) lote.inconclusos++;
          else if (r.ganador === 'P1') lote.victorias++;
          else if (r.ganador === 'P2') lote.derrotas++;
          else lote.empates++;
          lote.turnos += r.turnos;
          lote.danoP1 += r.danoP1;
          lote.danoP2 += r.danoP2;
          lote.caidasP1 += r.caidasP1;
          lote.caidasP2 += r.caidasP2;
          lote.completados++;
          postMessage({ tipo: 'progress', lote } satisfies RespuestaBatalla);
        } finally { copia.cerrar(); }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return;
    } else if (data.tipo === 'format') {
      respuesta = { tipo: 'format', ficha: fichaFormato(data.formato) };
    } else if (data.tipo === 'validate') {
      respuesta = { tipo: 'validation', problemas: validarEquipo(data.texto, data.formato) };
    } else if (data.tipo === 'start') {
      batalla?.cerrar();
      batalla = undefined;
      batalla = new MotorBatalla(data.formato, data.izquierda, data.derecha, data.dificultad, data.escenario);
      manual = data.manual === true;
      respuesta = { tipo: 'state', estado: manual ? batalla.vistaManual() : batalla.estado() };
    } else {
      if (!batalla) throw new Error('battle.actionError');
      respuesta = { tipo: 'state', estado: manual ? batalla.actuarManual(data.comando) : batalla.actuar(data.comando) };
    }
  } catch (error) {
    respuesta = { tipo: 'error', mensaje: error instanceof Error ? error.message : 'battle.actionError' };
  }
  postMessage(respuesta);
});
