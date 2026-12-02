import { ExperienciaService } from './services/experiencia.service';
import { TemaService } from './services/tema.service';
import { Component, OnInit } from '@angular/core';
import { IdiomaService } from './services/idioma.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit {
  constructor(private idioma: IdiomaService, readonly tema: TemaService, private experiencia: ExperienciaService) {}

  ngOnInit() {
    this.experiencia.recargar();
    if (!this.idioma.yaEligio()) {
      this.idioma.elegir(true);
    }
  }
}