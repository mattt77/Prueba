import { Directive, effect, inject, input, signal } from '@angular/core';
import { DescargasPokemon } from '../core/descargas-pokemon';
import { claveIlustracion } from '../utils/arte-pokemon';

@Directive({ selector: 'img[appArtePokemon]', host: { '[attr.src]': 'fuente()' } })
export class ArtePokemonDirective {
  readonly appArtePokemon = input.required<string>();
  readonly fuente = signal<string | null>(null);
  private readonly descargas = inject(DescargasPokemon);

  constructor() {
    effect((limpiar) => {
      const original = this.appArtePokemon();
      const clave = claveIlustracion(original);
      if (!clave) {
        this.fuente.set(original);
        return;
      }
      let vigente = true;
      let temporal: string | undefined;
      this.fuente.set(null);
      limpiar(() => {
        vigente = false;
        if (temporal) URL.revokeObjectURL(temporal);
      });
      void this.descargas.leer(clave).then((arte) => {
        const oficial = /^arte\/other\/official-artwork\/(\d+\.png)$/.exec(clave);
        return arte ?? (oficial ? this.descargas.leer('arte/' + oficial[1]) : undefined);
      }).then((arte) => {
        if (!vigente) return;
        if (arte instanceof Blob && arte.type === 'image/png' && arte.size) temporal = URL.createObjectURL(arte);
        this.fuente.set(temporal ?? original);
      });
    });
  }
}
