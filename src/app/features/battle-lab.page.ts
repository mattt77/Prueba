import { Replay, ReplayFrame, ReplayStore } from '../core/replay-store';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { DificultadCPU, EstadoBatalla, LoteBatallas, FORMATOS, PeticionBatalla, RespuestaBatalla } from '../engines/battle-protocol';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { IdiomaService } from '../services/idioma.service';
import { ShowdownService } from '../services/showdown.service';
import { Equipo } from '../models/equipo.model';

@Component({
  selector: 'app-battle-lab',
  imports: [FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, TraducirPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './battle-lab.page.html',
})
export class BattleLabPage implements OnInit, OnDestroy {
  readonly formatos = FORMATOS;
  equipos: Equipo[] = [];
  formato: string = FORMATOS[0].id;
  dificultad: DificultadCPU = 'normal';
  cantidad = 10;
  readonly lote = signal<LoteBatallas | null>(null);
  izquierda = '';
  derecha = '';
  readonly batalla = signal<EstadoBatalla | null>(null);
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly validacion = signal<string[] | null>(null);
  readonly historial = signal<Replay[]>([]);
  readonly repeticion = signal<Replay | undefined>(undefined);
  readonly posicion = signal(0);
  readonly reproduciendo = signal(false);
  private frames: ReplayFrame[] = [];
  private fecha = 0;
  private ultimoEvento = '';
  private guardado = false;
  private intervalo?: ReturnType<typeof setInterval>;
  private worker?: Worker;
  private tiempo?: ReturnType<typeof setTimeout>;

  constructor(private equipoService: EquipoService, private showdown: ShowdownService, public idioma: IdiomaService, private replays: ReplayStore, private ruta: ActivatedRoute) {}

  ngOnInit() { this.ionViewWillEnter(); void this.cargarHistorial(); }
  ionViewWillEnter() {
    this.equipos = this.equipoService.listar().filter((e) => e.miembros.length > 0);
    const equipo = this.ruta.snapshot.queryParamMap.get('equipo');
    if (equipo && !this.batalla() && !this.ocupado()) this.cargar(equipo, 'izquierda');
  }

  generar(lado: 'izquierda' | 'derecha') {
    this.enviar({ tipo: 'random', lado });
  }

  cargar(id: string, lado: 'izquierda' | 'derecha') {
    const equipo = this.equipoService.obtener(id);
    if (!equipo) return;
    this[lado] = this.showdown.exportar(equipo);
    const formato = equipo.formatoCompetitivo;
    if (lado === 'izquierda' && formato && FORMATOS.some((opcion) => opcion.id === formato)) this.formato = formato;
  }

  private configuracion() {
    return { formato: this.formato, izquierda: this.izquierda, derecha: this.derecha, dificultad: this.dificultad };
  }

  empezar() {
    this.frames = [];
    this.fecha = Date.now();
    this.ultimoEvento = '';
    this.guardado = false;
    this.enviar({ tipo: 'start', ...this.configuracion() });
  }

  simular() {
    this.lote.set(null);
    this.enviar({ tipo: 'simulate', cantidad: this.cantidad, ...this.configuracion() });
  }

  cancelarLote() {
    this.ngOnDestroy();
  }

  validar() {
    this.validacion.set(null);
    if (this.formato === 'gen9customgame') {
      this.error.set('battle.validationCustom');
      return;
    }
    this.enviar({ tipo: 'validate', formato: this.formato, texto: this.izquierda });
  }

  actuar(comando: string) { this.enviar({ tipo: 'action', comando }); }

  reiniciar() {
    this.ngOnDestroy();
    this.batalla.set(null);
    this.error.set('');
    this.validacion.set(null);
  }

  ngOnDestroy() {
    this.pausar();
    clearTimeout(this.tiempo);
    this.worker?.terminate();
    this.worker = undefined;
    this.ocupado.set(false);
  }

  abrirRepeticion(replay: Replay) {
    this.pausar();
    this.repeticion.set(replay);
    this.posicion.set(0);
  }

  pausar() {
    clearInterval(this.intervalo);
    this.reproduciendo.set(false);
  }

  reproducir() {
    const replay = this.repeticion();
    if (!replay || this.reproduciendo()) return;
    if (this.posicion() >= replay.frames.length - 1) this.posicion.set(0);
    this.reproduciendo.set(true);
    this.intervalo = setInterval(() => {
      this.posicion.update((i) => Math.min(i + 1, replay.frames.length - 1));
      if (this.posicion() >= replay.frames.length - 1) this.pausar();
    }, 900);
  }

  private async cargarHistorial() {
    try { this.historial.set(await this.replays.listar()); } catch { /* Almacenamiento opcional. */ }
  }

  private registrar(estado: EstadoBatalla) {
    if (this.guardado) return;
    const { turno, jugador, rival, clima, terreno } = estado;
    const indice = this.ultimoEvento ? estado.eventos.lastIndexOf(this.ultimoEvento) : -1;
    const eventos = estado.eventos.slice(indice + 1);
    this.ultimoEvento = estado.eventos.at(-1) ?? '';
    if (this.frames.length >= 200) this.frames.splice(1, 1);
    this.frames.push({ turno, jugador, rival, clima, terreno, eventos });
    if (!estado.terminado) return;
    this.guardado = true;
    if (typeof crypto.randomUUID !== 'function') return;
    void this.replays.guardar({
      id: crypto.randomUUID(), fecha: this.fecha, duracion: Date.now() - this.fecha,
      formato: this.formato, ganador: estado.ganador, motor: '0.11.0', frames: this.frames,
    }).then(() => this.cargarHistorial()).catch(() => this.error.set('battle.replayError'));
  }

  evento(linea: string): string {
    const [, evento, sujeto, dato, objetivo] = linea.split('|');
    const quien = (valor: string) => valor.replace(/^p[12][a-z]?: /, '');
    const es = this.idioma.idioma === 'es';
    switch (evento) {
      case 'turn': return `${this.idioma.t('battle.turn')} ${sujeto}`;
      case 'move': return `${quien(sujeto)} ${es ? 'usó' : 'used'} ${dato}${objetivo ? ' → ' + quien(objetivo) : ''}`;
      case 'switch': case 'drag': return `${quien(sujeto)} ${es ? 'entró al combate' : 'entered the battle'} · ${dato}`;
      case 'faint': return `${quien(sujeto)} ${es ? 'se debilitó' : 'fainted'}`;
      case '-damage': case '-heal': return `${quien(sujeto)} · ${dato} ${es ? 'PS' : 'HP'}`;
      case 'win': return sujeto === 'P1' ? this.idioma.t('battle.victory') : this.idioma.t('battle.defeat');
      case 'tie': return this.idioma.t('battle.draw');
      default: return [quien(sujeto), dato].filter(Boolean).join(' · ');
    }
  }

  private enviar(peticion: PeticionBatalla) {
    if (this.ocupado()) return;
    this.error.set('');
    this.ocupado.set(true);
    try {
      if (!this.worker) {
        this.worker = new Worker(new URL('../workers/battle.worker', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }: MessageEvent<RespuestaBatalla>) => {
          clearTimeout(this.tiempo);
          if (data.tipo === 'progress') {
            this.lote.set(data.lote);
            if (data.lote.completados < data.lote.objetivo) {
              this.tiempo = setTimeout(() => this.fallo(), 35_000);
            } else {
              this.ocupado.set(false);
            }
            return;
          }
          this.ocupado.set(false);
          if (data.tipo === 'random') this[data.lado] = data.texto;
          else if (data.tipo === 'state') {
            this.batalla.set(data.estado);
            this.registrar(data.estado);
          }
          else if (data.tipo === 'validation') this.validacion.set(data.problemas);
          else if (data.tipo === 'error') this.error.set(data.mensaje);
        };
        this.worker.onerror = () => this.fallo();
      }
      this.tiempo = setTimeout(() => this.fallo(), 35_000);
      this.worker.postMessage(peticion);
    } catch {
      this.fallo();
    }
  }

  private fallo() {
    this.ngOnDestroy();
    this.batalla.set(null);
    this.error.set('battle.workerError');
  }
}
