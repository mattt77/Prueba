import { Injectable, OnDestroy } from '@angular/core';
import { AlmacenamientoService } from './almacenamiento.service';

type Tema = 'claro' | 'oscuro' | 'sistema';

@Injectable({ providedIn: 'root' })
export class TemaService implements OnDestroy {
  private readonly sistema = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly alCambiarSistema = () => this.aplicar();
  tema: Tema;

  constructor(private almacenamiento: AlmacenamientoService) {
    this.tema = almacenamiento.consultar().tema;
    this.sistema.addEventListener('change', this.alCambiarSistema);
    this.aplicar();
  }

  cambiar(tema: Tema) {
    this.almacenamiento.actualizar((estado) => estado.tema = tema);
    this.tema = tema;
    this.aplicar();
  }

  ngOnDestroy() {
    this.sistema.removeEventListener('change', this.alCambiarSistema);
  }

  private aplicar() {
    const oscuro = this.tema === 'oscuro' || (this.tema === 'sistema' && this.sistema.matches);
    document.documentElement.classList.toggle('ion-palette-dark', oscuro);
  }
}
