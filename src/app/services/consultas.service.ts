import { Injectable } from '@angular/core';
import { AlmacenamientoService, ConsultaReciente } from './almacenamiento.service';

@Injectable({ providedIn: 'root' })
export class ConsultasService {
  constructor(private datos: AlmacenamientoService) {}

  listar() { return this.datos.consultar().consultas ?? []; }

  get activado() { return this.datos.consultar().guardarConsultas !== false; }

  activar(activado: boolean) {
    this.datos.actualizar((datos) => { datos.guardarConsultas = activado; });
  }

  registrar(clase: ConsultaReciente['clase'], clave: string, nombre: string) {
    if (!this.activado || !/^[a-z0-9-]{1,80}$/.test(clave)) return;
    try {
      this.datos.actualizar((datos) => {
        datos.consultas = [{ clase, clave, nombre: nombre.slice(0, 100), fecha: Date.now() },
          ...(datos.consultas ?? []).filter((c) => c.clase !== clase || c.clave !== clave)].slice(0, 40);
      });
    } catch { /* El historial es opcional cuando Preferences está en modo de recuperación. */ }
  }

  quitar(clase?: ConsultaReciente['clase'], clave?: string) {
    this.datos.actualizar((datos) => {
      datos.consultas = clase ? datos.consultas?.filter((c) => c.clase !== clase || c.clave !== clave) : [];
    });
  }
}
