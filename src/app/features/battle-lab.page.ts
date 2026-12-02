import { LogrosService } from '../services/logros.service';
import { environment } from '../../environments/environment';
import { descargarArchivo } from '../utils/descargar-archivo';
import { quitarImagenRota } from '../utils/tipos';
import { ExperienciaService } from '../services/experiencia.service';
import { Replay, ReplayFrame, ReplayStore } from '../core/replay-store';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { CLIMAS_GENERACION, Combatiente, DificultadCPU, EstadoBatalla, EscenarioBatalla, LoteBatallas,
  MODOS_GENERACION, ModoGeneracion, ClimaGeneracion, esFormatoLibre, esGeneracionAleatoria, FORMATOS, PeticionBatalla,
  RespuestaBatalla, ROLES_GENERACION, RolGeneracion } from '../engines/battle-protocol';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { IdiomaService } from '../services/idioma.service';
import { ShowdownService } from '../services/showdown.service';
import { Equipo } from '../models/equipo.model';
import { TIPOS } from '../services/tipos.service';
import { NombresService } from '../services/nombres.service';

type Lado = 'izquierda' | 'derecha';
type EquipoGenerado = Extract<RespuestaBatalla, { tipo: 'random' }>;

@Component({
  selector: 'app-battle-lab',
  imports: [DecimalPipe, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, TraducirPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './battle-lab.page.html',
})
export class BattleLabPage implements OnInit, OnDestroy {
  readonly formatos = FORMATOS;
  equipos: Equipo[] = [];
  formato: string = FORMATOS[0].id;
  entrenamiento = false;
  manual = false;
  readonly esGeneracionAleatoria = esGeneracionAleatoria;
  readonly esFormatoLibre = esFormatoLibre;
  readonly modalidades = MODOS_GENERACION;
  readonly climas = CLIMAS_GENERACION;
  readonly rolesDisponibles = ROLES_GENERACION;
  readonly roles: RolGeneracion[] = ['physical', 'special', 'wall', 'support', 'wall', 'support'];
  readonly tipos = TIPOS;
  readonly origenes = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  modo: ModoGeneracion = 'random';
  clima: ClimaGeneracion = 'rain';
  monotipo = 'water';
  origen = 1;
  readonly generados = signal<Partial<Record<Lado, EquipoGenerado>>>({});
  readonly mensajeGenerador = signal('');
  especieAleatoria = '';
  semilla = '';
  velocidad = 1;
  readonly quitarImagenRota = quitarImagenRota;
  readonly escenario: EscenarioBatalla = {
    saludJugador: 100, saludRival: 100, estadoJugador: '', estadoRival: '',
    clima: '', terreno: '', rocasJugador: false, rocasRival: false,
    puasJugador: 0, puasRival: 0, velocidadJugador: 0, velocidadRival: 0, ppJugador: 100, ppRival: 100,
  };
  readonly elecciones: Record<number, string> = {};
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

  constructor(private equipoService: EquipoService, private showdown: ShowdownService, public idioma: IdiomaService,
    private replays: ReplayStore, private ruta: ActivatedRoute, private experiencia: ExperienciaService,
    private logros: LogrosService, public nombres: NombresService, private cambios: ChangeDetectorRef) {}

  ngOnInit() {
    this.ionViewWillEnter();
    void this.cargarHistorial();
    this.nombres.cargar().subscribe({ next: () => this.cambios.markForCheck(), error: () => undefined });
  }
  ionViewWillEnter() {
    this.equipos = this.equipoService.listar().filter((e) => e.miembros.length > 0);
    const equipo = this.ruta.snapshot.queryParamMap.get('equipo');
    if (equipo && !this.batalla() && !this.ocupado()) this.cargar(equipo, 'izquierda');
  }

  cambiarFormato(formato: string) {
    this.formato = formato;
    this.modo = esFormatoLibre(formato) ? 'random' : 'format';
    this.origen = Math.min(this.origen, Number(formato[3]));
  }

  generar(lado: Lado) {
    this.mensajeGenerador.set('');
    this.enviar({ tipo: 'random', lado, formato: this.formato, especie: this.especieAleatoria, semilla: this.semilla,
      modo: this.modo, clima: this.clima, monotipo: this.monotipo, origen: this.origen, roles: this.roles });
  }

  async guardarGenerado(lado: Lado) {
    const resultado = this.generados()[lado];
    if (this.ocupado() || !resultado || resultado.texto !== this[lado]) return;
    this.error.set('');
    this.mensajeGenerador.set('');
    this.ocupado.set(true);
    try {
      const miembros = await this.showdown.importar(resultado.texto);
      const equipo: Equipo = {
        id: crypto.randomUUID(), miembros, actualizado: Date.now(),
        nombre: this.idioma.t('battle.generatorPrefix') + ' · ' + this.idioma.t('battle.generator.' + resultado.modo),
        formato: miembros.some((m) => m.tera) ? 'tera' : undefined,
        formatoCompetitivo: resultado.formato,
      };
      const cantidad = this.equipoService.agregarColeccion([equipo]);
      this.equipos = this.equipoService.listar().filter((e) => e.miembros.length > 0);
      this.mensajeGenerador.set(cantidad ? 'battle.generatorSaved' : 'battle.generatorDuplicate');
    } catch {
      this.error.set('battle.generatorSaveError');
    } finally {
      this.ocupado.set(false);
    }
  }

  cargar(id: string, lado: 'izquierda' | 'derecha') {
    const equipo = this.equipoService.obtener(id);
    if (!equipo) return;
    this[lado] = this.showdown.exportar(equipo);
    const formato = equipo.formatoCompetitivo;
    if (lado === 'izquierda' && formato && FORMATOS.some((opcion) => opcion.id === formato)) this.cambiarFormato(formato);
  }

  private configuracion() {
    return { formato: this.formato, izquierda: this.izquierda, derecha: this.derecha, dificultad: this.dificultad };
  }

  empezar() {
    this.frames = [];
    this.fecha = Date.now();
    this.ultimoEvento = '';
    this.guardado = false;
    this.enviar({ tipo: 'start', ...this.configuracion(), manual: this.manual,
      escenario: this.entrenamiento && this.formato === 'gen9customgame' ? this.escenario : undefined });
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
    if (esFormatoLibre(this.formato)) {
      this.error.set('battle.validationCustom');
      return;
    }
    this.enviar({ tipo: 'validate', formato: this.formato, texto: this.izquierda });
  }

  combo(b: EstadoBatalla) {
    const opciones = b.grupos.map((grupo) => {
      if (grupo.acciones.length === 1) return grupo.acciones[0].comando;
      return this.elecciones[grupo.posicion];
    });
    const cambios = opciones.filter((c) => c?.startsWith('switch '));
    return opciones.every(Boolean) && new Set(cambios).size === cambios.length ? opciones.join(', ') : '';
  }

  actuar(comando: string) {
    this.experiencia.indicar('action');
    this.enviar({ tipo: 'action', comando });
  }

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
    }, 900 / this.velocidad);
  }

  private async cargarHistorial() {
    try { this.historial.set(await this.replays.listar()); } catch { /* Almacenamiento opcional. */ }
  }

  private registrar(estado: EstadoBatalla) {
    if (this.guardado) return;
    const { turno, jugador, rival, activosJugador, activosRival, clima, terreno } = estado;
    const indice = this.ultimoEvento ? estado.eventos.lastIndexOf(this.ultimoEvento) : -1;
    const eventos = estado.eventos.slice(indice + 1);
    this.ultimoEvento = estado.eventos.at(-1) ?? '';
    if (this.frames.length >= 200) this.frames.splice(1, 1);
    this.frames.push(estado.lado === 'p2'
      ? { turno, jugador: rival, rival: jugador, activosJugador: activosRival, activosRival: activosJugador, clima, terreno, eventos }
      : { turno, jugador, rival, activosJugador, activosRival, clima, terreno, eventos });
    if (!estado.terminado) return;
    this.guardado = true;
    this.logros.registrarCombate(this.formato, estado.ganador === 'P1', this.entrenamiento && this.formato === 'gen9customgame');
    if (typeof crypto.randomUUID !== 'function') return;
    void this.replays.guardar({
      id: crypto.randomUUID(), fecha: this.fecha, duracion: Date.now() - this.fecha,
      formato: this.formato, ganador: estado.ganador, motor: '0.11.0', frames: this.frames,
    }).then(() => this.cargarHistorial()).catch(() => this.error.set('battle.replayError'));
  }

  ilustracion(p: Combatiente) {
    if (!p.arte) return '';
    return `${environment.spritesUrl}/other/official-artwork/${p.shiny ? 'shiny/' : ''}${p.arte}.png`;
  }

  exportarRepeticion(replay: Replay) {
    descargarArchivo(JSON.stringify(replay, null, 2), 'pokedex-combate.json', 'application/json');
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
          if (data.tipo === 'random') {
            this[data.lado] = data.texto;
            this.generados.update((anteriores) => ({ ...anteriores, [data.lado]: data }));
          }
          else if (data.tipo === 'state') {
            if (this.batalla()?.solicitud !== data.estado.solicitud) {
              for (const posicion of Object.keys(this.elecciones)) delete this.elecciones[+posicion];
            }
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
