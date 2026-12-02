import { amenazar, compararConfiguraciones, compararVelocidad, danos, optimizarSupervivencia } from '../engines/damage-engine';
import type { PeticionCalculo, ResultadoCalculo } from '../engines/damage-protocol';

addEventListener('message', ({ data }: MessageEvent<PeticionCalculo>) => {
  const { modo, gen, atacante, defensor, equipo, movimientos, campo, vientoA, vientoB, defensa, variante } = data;
  let resultado: ResultadoCalculo;
  try {
    switch (modo) {
      case 'damage': resultado = { tipo: modo, valor: danos(gen, atacante, defensor, movimientos, campo) }; break;
      case 'speed': resultado = { tipo: modo, valor: compararVelocidad(atacante, defensor, vientoA, vientoB, campo) }; break;
      case 'spread': resultado = { tipo: modo, valor: optimizarSupervivencia(gen, atacante, defensor, movimientos[0], campo, defensa) }; break;
      case 'threat': resultado = { tipo: modo, valor: amenazar(gen, atacante, equipo, movimientos, campo) }; break;
      case 'compare': resultado = { tipo: modo, valor: compararConfiguraciones(gen, atacante, defensor, movimientos, campo, variante) }; break;
    }
  } catch (error) {
    resultado = { tipo: 'error', mensaje: error instanceof Error && error.message.startsWith('v2.') ? error.message : 'v2.failure' };
  }
  postMessage(resultado);
});
