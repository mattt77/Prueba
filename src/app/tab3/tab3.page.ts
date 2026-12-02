import { ExperienciaService } from '../services/experiencia.service';
import { Subscription } from 'rxjs';
import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { RadioGroupCustomEvent } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmarkCircle, closeCircle, sparkles } from 'ionicons/icons';
import {
  Categoria,
  DIFICULTADES,
  DIFICULTADES_LISTA,
  Dificultad,
  PREGUNTAS_POR_RONDA,
  Pregunta,
} from '../models/trivia.model';
import { FichasService } from '../services/fichas.service';
import { TriviaService } from '../services/trivia.service';

type Estado = 'inicio' | 'ruleta' | 'pregunta' | 'resultado';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnDestroy {
  estado: Estado = 'inicio';
  dificultades = DIFICULTADES_LISTA;
  private temporizador?: ReturnType<typeof setTimeout>;
  private carga?: Subscription;
  readonly colores = ['#a33d55', '#3157a4', '#8b5d20', '#29654c', '#593c85', '#3f5460'];
  soloDescargas = false;
  get categorias() { return this.trivia.categorias(this.dificultad); }
  get fondoRuleta() {
    const ancho = 360 / this.categorias.length;
    return `conic-gradient(${this.categorias.map((_, i) =>
      `${this.colores[i]} ${i * ancho}deg ${(i + 1) * ancho}deg`).join(', ')})`;
  }
  get historial() { return this.fichasService.historial().slice(0, 10); }
  get estadisticas() {
    const historial = this.fichasService.historial();
    return this.dificultades.map((dificultad) => {
      const partidas = historial.filter((p) => p.dificultad === dificultad);
      const record = partidas.reduce((max, p) => Math.max(max, p.aciertos), 0);
      const precision = partidas.length ? Math.round(100 * partidas.reduce((suma, p) => suma + p.aciertos, 0) /
        (partidas.length * this.totalPreguntas)) : 0;
      return { dificultad, partidas: partidas.length, record, precision };
    });
  }
  dificultad: Dificultad = 'facil';
  totalPreguntas = PREGUNTAS_POR_RONDA;

  private partidaId = '';
  numero = 0;   // número de la pregunta actual (1 a 10)
  aciertos = 0;
  fichas = 0;
  ganadas = 0;

  // Ruleta
  rotacion = 0;
  girando = false;
  categoria?: Categoria;

  // Pregunta actual
  pregunta?: Pregunta;
  elegida: number | null = null;

  cargando = false;
  error = false;

  constructor(
    private trivia: TriviaService,
    private fichasService: FichasService,
    private cdr: ChangeDetectorRef,
    private experiencia: ExperienciaService
  ) {
    addIcons({ checkmarkCircle, closeCircle, sparkles });
  }

  ionViewWillEnter() {
    this.fichas = this.fichasService.cantidad();
    this.cdr.markForCheck();
  }

  get recompensaActual(): number {
    return DIFICULTADES[this.dificultad].recompensa;
  }

  cambiarDificultad(ev: RadioGroupCustomEvent) {
    this.dificultad = ev.detail.value;
  }

  comenzar() {
    if (this.cargando) return;
    this.cargando = true;
    this.error = false;

    this.carga = this.trivia.preparar(this.soloDescargas).subscribe({
      next: () => {
        this.partidaId = crypto.randomUUID();
        this.numero = 1;
        this.aciertos = 0;
        this.cargando = false;
        this.irARuleta();
      },
      error: () => {
        this.cargando = false;
        this.error = true;
        this.cdr.markForCheck();
      },
    });
  }

  // Ángulo del centro de cada sector de la ruleta
  angulo(indice: number): number {
    const sector = 360 / this.categorias.length;
    return indice * sector + sector / 2;
  }

  girar() {
    if (this.girando || this.cargando || this.estado !== 'ruleta') return;
    this.girando = true;

    const categoria = this.trivia.categoriaAlAzar(this.dificultad);
    const destino = (360 - this.angulo(this.categorias.indexOf(categoria))) % 360;
    const actual = this.rotacion % 360;
    // 3 vueltas completas + lo que falta para que la categoría quede bajo la flecha
    this.rotacion += 3 * 360 + ((destino - actual + 360) % 360);

    // Espera a que termine la animación CSS (1,2 s)
    this.temporizador = setTimeout(() => {
      this.girando = false;
      this.categoria = categoria;
      this.cargarPregunta();
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300);
  }

  cargarPregunta() {
    if (!this.categoria) return;
    this.cargando = true;
    this.error = false;
    this.elegida = null;
    this.cdr.markForCheck();

    this.carga = this.trivia.generar(this.categoria, this.dificultad).subscribe({
      next: (pregunta) => {
        this.pregunta = pregunta;
        this.cargando = false;
        this.estado = 'pregunta';
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = true;
        this.cdr.markForCheck();
      },
    });
  }

  responder(indice: number) {
    if (this.elegida !== null || !this.pregunta) return;
    this.elegida = indice;
    this.experiencia.indicar(indice === this.pregunta.correcta ? 'correct' : 'wrong');
    if (indice === this.pregunta.correcta) {
      this.aciertos++;
    }
  }

  colorOpcion(indice: number): string {
    if (this.elegida === null || !this.pregunta) return 'medium';
    if (indice === this.pregunta.correcta) return 'success';
    if (indice === this.elegida) return 'danger';
    return 'medium';
  }

  siguiente() {
    if (this.estado !== 'pregunta' || this.elegida === null) return;
    if (this.numero >= this.totalPreguntas) {
      this.terminar();
      return;
    }
    this.numero++;
    this.irARuleta();
  }

  volverAlInicio() {
    this.ngOnDestroy();
    this.girando = false;
    this.estado = 'inicio';
    this.cargando = false;
    this.error = false;
    this.fichas = this.fichasService.cantidad();
    this.cdr.markForCheck();
  }

  ngOnDestroy() {
    clearTimeout(this.temporizador);
    this.carga?.unsubscribe();
  }

  private irARuleta() {
    this.estado = 'ruleta';
    this.pregunta = undefined;
    this.categoria = undefined;
    this.cdr.markForCheck();
  }

  private terminar() {
    this.ganadas = this.fichasService.registrarPartida(this.partidaId, this.dificultad, this.aciertos);
    this.fichas = this.fichasService.cantidad();
    if (this.ganadas > 0) this.experiencia.indicar('reward');
    this.estado = 'resultado';
    this.cdr.markForCheck();
  }
}