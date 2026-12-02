import { Component, OnDestroy, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { FORMATOS, EstadoBatalla } from '../engines/battle-protocol';
import type { EntradaSala, SalaEstado } from '../engines/room-protocol';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { ShowdownService } from '../services/showdown.service';
import { ReplayStore, ResultadoSala } from '../core/replay-store';

const SESION = 'pokedex-room';
interface Sesion { servidor: string; codigo: string; token: string }

@Component({
  selector: 'app-rooms',
  imports: [DatePipe, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, TraducirPipe],
  templateUrl: './rooms.page.html',
})
export class RoomsPage implements OnDestroy {
  readonly formatos = FORMATOS;
  readonly sala = signal<SalaEstado | null>(null);
  readonly error = signal('');
  readonly ocupado = signal(false);
  readonly conexion = signal(true);
  readonly historial = signal<ResultadoSala[]>([]);
  readonly errorHistorial = signal(false);
  readonly elecciones: Record<number, string> = {};
  equipos: ReturnType<EquipoService['listar']> = [];
  servidor = 'http://127.0.0.1:8787';
  formato: string = FORMATOS[0].id;
  codigo = '';
  equipo = '';
  private sesion?: Sesion;
  private reloj?: ReturnType<typeof setTimeout>;
  private consulta?: AbortController;
  private activo = false;

  constructor(private equipoService: EquipoService, private showdown: ShowdownService, private replays: ReplayStore) {}

  ionViewWillEnter() {
    this.activo = true;
    void this.leerHistorial();
    this.equipos = this.equipoService.listar().filter((e) => e.miembros.length);
    try {
      const texto = sessionStorage.getItem(SESION);
      if (texto) {
        this.sesion = JSON.parse(texto) as Sesion;
        this.servidor = this.sesion.servidor;
        void this.sincronizar();
      }
    } catch { this.sesion = undefined; }
  }

  cargar(id: string) {
    const equipo = this.equipoService.obtener(id);
    if (!equipo) return;
    this.equipo = this.showdown.exportar(equipo);
    if (equipo.formatoCompetitivo) this.formato = equipo.formatoCompetitivo;
  }

  async entrar(unirse: boolean) {
    if (this.ocupado() || this.sesion) return;
    this.ocupado.set(true);
    this.error.set('');
    try {
      const servidor = this.origen(this.servidor);
      const codigo = this.codigo.trim().toUpperCase();
      if (unirse && !/^[A-F0-9]{8}$/.test(codigo)) throw new Error('rooms.notFound');
      const entrada = await this.peticion<EntradaSala>(servidor + (unirse ? `/rooms/${codigo}/join` : '/rooms'),
        { formato: this.formato, equipo: this.equipo });
      if (!this.activo) return;
      this.sesion = { servidor, codigo: entrada.estado.codigo, token: entrada.token };
      try { sessionStorage.setItem(SESION, JSON.stringify(this.sesion)); } catch { /* La sesión se mantiene en memoria. */ }
      this.aplicar(entrada.estado);
      this.programar();
    } catch (error) { this.error.set(this.mensaje(error)); }
    finally { this.ocupado.set(false); }
  }

  combo(b: EstadoBatalla): string {
    const opciones = this.opciones(b);
    return opciones.every(Boolean) ? opciones.join(', ') : '';
  }

  linea(evento: string) { return evento.split('|').filter(Boolean).join(' · '); }

  private opciones(b: EstadoBatalla) {
    return b.grupos.map((g) => g.acciones.length === 1 ? g.acciones[0].comando : this.elecciones[g.posicion]);
  }

  async actuar(comando: string, solicitud: number) {
    const s = this.sesion;
    if (!s || !comando || this.ocupado()) return;
    clearTimeout(this.reloj);
    this.consulta?.abort();
    this.ocupado.set(true);
    this.error.set('');
    try {
      const sala = await this.peticion<SalaEstado>(`${s.servidor}/rooms/${s.codigo}/action`, { comando, solicitud }, s.token);
      if (this.sesion === s) this.aplicar(sala);
    } catch (error) { this.error.set(this.mensaje(error)); }
    finally {
      this.ocupado.set(false);
      this.programar();
    }
  }

  salir() {
    this.sesion = undefined;
    this.sala.set(null);
    this.error.set('');
    clearTimeout(this.reloj);
    this.consulta?.abort();
    try { sessionStorage.removeItem(SESION); } catch { /* Almacenamiento opcional. */ }
  }

  ionViewWillLeave() {
    this.activo = false;
    clearTimeout(this.reloj);
    this.consulta?.abort();
  }

  ngOnDestroy() { this.ionViewWillLeave(); }

  private aplicar(sala: SalaEstado) {
    if (this.sala()?.batalla?.solicitud !== sala.batalla?.solicitud) {
      for (const posicion of Object.keys(this.elecciones)) delete this.elecciones[+posicion];
    }
    this.conexion.set(true);
    this.sala.set(sala);
    const b = sala.batalla;
    if (b?.terminado && sala.resultado) {
      const resultado = !b.ganador ? 'draw' : b.ganador.toLowerCase() === sala.lado ? 'victory' : 'defeat';
      void this.replays.guardarSala({ ...sala.resultado, formato: sala.formato, lado: sala.lado, resultado, turnos: b.turno })
        .then(() => this.leerHistorial()).catch(() => this.errorHistorial.set(true));
    }
  }

  private async leerHistorial() {
    try {
      this.historial.set(await this.replays.listarSalas());
      this.errorHistorial.set(false);
    } catch { this.errorHistorial.set(true); }
  }

  private programar() {
    clearTimeout(this.reloj);
    if (this.activo && this.sesion && !this.sala()?.batalla?.terminado) {
      this.reloj = setTimeout(() => void this.sincronizar(), 1500);
    }
  }

  private async sincronizar() {
    const s = this.sesion;
    if (!s || !this.activo || this.ocupado()) return;
    this.consulta?.abort();
    const consulta = new AbortController();
    this.consulta = consulta;
    try {
      const sala = await this.peticion<SalaEstado>(`${s.servidor}/rooms/${s.codigo}`, undefined, s.token, consulta.signal);
      if (this.sesion === s && this.activo && !consulta.signal.aborted) this.aplicar(sala);
    } catch (error) {
      if (consulta.signal.aborted) return;
      const mensaje = this.mensaje(error);
      if (mensaje === 'rooms.notFound' || mensaje === 'rooms.authError') {
        this.salir();
        this.error.set(mensaje);
        return;
      }
      this.conexion.set(false);
    }
    if (!consulta.signal.aborted) this.programar();
  }

  private origen(texto: string) {
    try {
      const url = new URL(texto.trim());
      const seguro = url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
      if (!seguro || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
      return url.origin;
    } catch { throw new Error('rooms.urlError'); }
  }

  private mensaje(error: unknown) {
    return error instanceof Error && !(error instanceof TypeError) && error.name !== 'TimeoutError'
      ? error.message : 'rooms.networkError';
  }

  private async peticion<T>(url: string, cuerpo?: object, token?: string, signal?: AbortSignal): Promise<T> {
    const headers: Record<string, string> = {};
    if (cuerpo) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const limite = AbortSignal.timeout(8000);
    const r = await fetch(url, { redirect: 'error', method: cuerpo ? 'POST' : 'GET', headers,
      body: cuerpo && JSON.stringify(cuerpo), signal: signal ? AbortSignal.any([signal, limite]) : limite });
    const dato = await r.json() as T & { error?: string };
    if (!r.ok) throw new Error(dato.error ?? 'rooms.serverError');
    return dato;
  }
}
