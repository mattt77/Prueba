import { Injectable } from '@angular/core';
import { AlmacenamientoService } from './almacenamiento.service';

@Injectable({ providedIn: 'root' })
export class LogrosService {
  constructor(private almacenamiento: AlmacenamientoService) {}

  calcular() {
    if (this.almacenamiento.consultar().logros?.calc) return;
    this.actualizar(() => {
      this.almacenamiento.actualizar((datos) => { (datos.logros ??= {}).calc = Date.now(); });
    });
  }

  registrarCombate(formato: string, victoria: boolean, entrenamiento: boolean) {
    this.actualizar(() => this.almacenamiento.actualizar((datos) => {
      const combate = datos.combate ??= { disputados: 0, victorias: 0, formatos: [] };
      const logros = datos.logros ??= {};
      const ahora = Date.now();
      combate.disputados++;
      if (victoria) {
        combate.victorias++;
        logros.win ??= ahora;
        if (combate.victorias >= 10) logros.tenWins ??= ahora;
      }
      if (!combate.formatos.includes(formato)) combate.formatos.push(formato);
      if (combate.formatos.length >= 3) logros.formats ??= ahora;
      if (entrenamiento) logros.training ??= ahora;
    }));
  }

  private actualizar(fn: () => void) {
    try { fn(); } catch { /* Progresión opcional si los datos locales están en recuperación. */ }
  }
}
