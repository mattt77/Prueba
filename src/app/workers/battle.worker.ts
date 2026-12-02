import { Teams } from '@pkmn/sim';
import { fichaFormato, MotorBatalla, validarEquipo } from '../engines/battle-engine';
import { LoteBatallas, PeticionBatalla, RespuestaBatalla } from '../engines/battle-protocol';

let batalla: MotorBatalla | undefined;

addEventListener('message', async ({ data }: MessageEvent<PeticionBatalla>) => {
  let respuesta: RespuestaBatalla;
  try {
    if (data.tipo === 'random') {
      const { TeamGenerators } = await import('@pkmn/randoms');
      const texto = Teams.export(TeamGenerators.getTeamGenerator('gen9randombattle').getTeam());
      respuesta = { tipo: 'random', lado: data.lado, texto };
    } else if (data.tipo === 'simulate') {
      if (!Number.isInteger(data.cantidad) || data.cantidad < 1 || data.cantidad > 100) {
        throw new Error('battle.batchError');
      }
      const lote: LoteBatallas = {
        objetivo: data.cantidad, completados: 0, victorias: 0, derrotas: 0, empates: 0, inconclusos: 0, turnos: 0,
      };
      while (lote.completados < lote.objetivo) {
        const copia = new MotorBatalla(data.formato, data.izquierda, data.derecha, data.dificultad);
        try {
          const r = copia.simular();
          if (!r.acabado) lote.inconclusos++;
          else if (r.ganador === 'P1') lote.victorias++;
          else if (r.ganador === 'P2') lote.derrotas++;
          else lote.empates++;
          lote.turnos += r.turnos;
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
      batalla = new MotorBatalla(data.formato, data.izquierda, data.derecha, data.dificultad);
      respuesta = { tipo: 'state', estado: batalla.estado() };
    } else {
      if (!batalla) throw new Error('battle.actionError');
      respuesta = { tipo: 'state', estado: batalla.actuar(data.comando) };
    }
  } catch (error) {
    respuesta = { tipo: 'error', mensaje: error instanceof Error ? error.message : 'battle.actionError' };
  }
  postMessage(respuesta);
});
