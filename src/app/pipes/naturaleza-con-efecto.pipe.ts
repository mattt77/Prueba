import { Pipe, PipeTransform } from '@angular/core';
import { ClaveStat } from '../models/equipo.model';
import { IdiomaService } from '../services/idioma.service';
import { NombresService } from '../services/nombres.service';
import { efectoNaturaleza } from '../utils/competitivo';

@Pipe({ name: 'naturalezaConEfecto', pure: false })
export class NaturalezaConEfectoPipe implements PipeTransform {
  constructor(private nombres: NombresService, private idioma: IdiomaService) {}

  transform(clave: string): string {
    const efecto = efectoNaturaleza(clave);
    const descripcion = efecto
      ? `+${this.estadistica(efecto.sube)} / −${this.estadistica(efecto.baja)}`
      : this.idioma.t('naturaleza.neutra');
    return `${this.nombres.naturaleza(clave)} · ${descripcion}`;
  }

  private estadistica(clave: ClaveStat): string {
    const prefijo = clave.startsWith('special-') ? 'naturaleza.' : 'stat.';
    return this.idioma.t(prefijo + clave);
  }
}
