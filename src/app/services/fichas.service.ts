import { Injectable } from '@angular/core';
import { AlmacenamientoService } from './almacenamiento.service';
import { DIFICULTADES, Dificultad, PREGUNTAS_POR_RONDA } from '../models/trivia.model';

@Injectable({ providedIn: 'root' })
export class FichasService {
  constructor(private almacenamiento: AlmacenamientoService) {}

  cantidad(): number {
    return this.almacenamiento.consultar().fichas;
  }

  registrarPartida(id: string, dificultad: Dificultad, aciertos: number): number {
    if (!id || !Object.hasOwn(DIFICULTADES, dificultad) ||
      !Number.isInteger(aciertos) || aciertos < 0 || aciertos > PREGUNTAS_POR_RONDA ||
      this.almacenamiento.consultar().partidas.some((p) => p.id === id)) return 0;
    const premio = aciertos === PREGUNTAS_POR_RONDA ? DIFICULTADES[dificultad].recompensa : 0;
    this.almacenamiento.actualizar((estado) => {
      estado.partidas.unshift({ id, dificultad, aciertos, fecha: Date.now() });
      estado.fichas += premio;
    });
    return premio;
  }

  historial() {
    return this.almacenamiento.consultar().partidas;
  }
}
