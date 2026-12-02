import { ExperienciaService } from '../services/experiencia.service';
import type { Experiencia } from '../services/almacenamiento.service';
import { ConsultasService } from '../services/consultas.service';
import { descargarArchivo } from '../utils/descargar-archivo';
import { DecimalPipe } from '@angular/common';
import { DescargaPokemon, DescargasPokemon } from '../core/descargas-pokemon';
import { DescargaGeneracionService } from '../services/descarga-generacion.service';
import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { AlmacenamientoService, Estado } from '../services/almacenamiento.service';
import { IdiomaService } from '../services/idioma.service';
import { PokeApiService } from '../services/poke-api.service';
import { TemaService } from '../services/tema.service';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, DecimalPipe, FormsModule, IonHeader, IonTitle, IonToolbar, IonContent, TraducirPipe],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  readonly opcionesExperiencia = ['sonidos', 'musica', 'vibracion', 'movimientoReducido', 'textoGrande'] as const;
  readonly generaciones = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  readonly descargas = signal<DescargaPokemon[]>([]);
  readonly descargando = signal(false);
  readonly avance = signal({ hechos: 0, total: 0 });
  readonly mensajeDescarga = signal('');
  generacion = 1;
  incluirIlustraciones = false;
  private controlDescarga?: AbortController;
  readonly mensaje = signal('');
  readonly vista = signal<Estado | undefined>(undefined);
  readonly ocupado = signal(false);
  equipos = true;
  progreso = true;
  preferencias = true;
  confirmar = false;
  modo: 'replace' | 'merge' = 'replace';

  constructor(private datos: AlmacenamientoService, public idioma: IdiomaService, public tema: TemaService,
    private api: PokeApiService, private inventario: DescargasPokemon, private descarga: DescargaGeneracionService, public historial: ConsultasService, public experiencia: ExperienciaService) {}

  async ionViewWillEnter() {
    await this.actualizarDescargas();
    this.elegirGeneracion(this.generacion);
  }

  elegirGeneracion(id: number) {
    this.generacion = id;
    this.incluirIlustraciones = this.descargas().some((paquete) => paquete.id === id && !!paquete.ilustraciones);
  }

  ionViewWillLeave() { this.cancelarDescarga(); }

  async descargarGeneracion() {
    if (this.descargando()) return;
    const control = new AbortController();
    this.controlDescarga = control;
    this.descargando.set(true);
    this.avance.set({ hechos: 0, total: 0 });
    this.mensajeDescarga.set('');
    try {
      await this.descarga.descargar(this.generacion, this.incluirIlustraciones, control.signal,
        (hechos, total) => this.avance.set({ hechos, total }));
      await this.actualizarDescargas();
      this.mensajeDescarga.set('download.success');
    } catch (error) {
      this.mensajeDescarga.set(control.signal.aborted ? 'download.cancelled' :
        error instanceof Error && error.message.startsWith('download.') ? error.message : 'download.error');
    } finally {
      control.abort();
      this.controlDescarga = undefined;
      this.descargando.set(false);
    }
  }

  cancelarDescarga() { this.controlDescarga?.abort(); }

  tituloDescarga(d: DescargaPokemon) {
    return typeof d.id === 'number' ? `Gen ${d.id}` : d.nombre ?? d.id;
  }

  esPaquete(d: DescargaPokemon) { return typeof d.id === 'number'; }

  async quitarDescarga(id: number | string) {
    if (this.descargando()) return;
    try {
      await this.inventario.actualizar(id);
      this.api.invalidar();
      await this.actualizarDescargas();
      this.mensajeDescarga.set('download.removed');
    } catch { this.mensajeDescarga.set('download.storage'); }
  }

  private async actualizarDescargas() {
    try { this.descargas.set(await this.inventario.listar()); }
    catch { this.mensajeDescarga.set('download.storage'); }
  }

  ajustar<K extends keyof Experiencia>(clave: K, valor: Experiencia[K]) {
    try { this.experiencia.actualizar(clave, valor); }
    catch { this.mensaje.set('download.storage'); }
  }

  guardarHistorial(activado: boolean) {
    try { this.historial.activar(activado); }
    catch { this.mensaje.set('download.storage'); }
  }

  async exportar() {
    try {
      const contenido = JSON.stringify(this.datos.consultar());
      const payload = { formato: 'pokedex-ultimate-backup', version: 1, fecha: new Date().toISOString(),
        contenido, hash: await this.hash(contenido) };
      descargarArchivo(JSON.stringify(payload, null, 2), `pokedex-respaldo-${payload.fecha.slice(0, 10)}.json`, 'application/json');
    } catch { this.mensaje.set('v2.backupError'); }
  }

  async examinar(input: HTMLInputElement) {
    const archivo = input.files?.[0];
    input.value = '';
    this.vista.set(undefined);
    this.confirmar = false;
    this.mensaje.set('');
    if (!archivo) return;
    this.ocupado.set(true);
    try {
      if (archivo.size > 2_000_000) throw new Error();
      const datos: unknown = JSON.parse(await archivo.text());
      if (!datos || typeof datos !== 'object' || !('contenido' in datos) ||
        typeof datos.contenido !== 'string' || !('hash' in datos) || datos.hash !== await this.hash(datos.contenido) ||
        !('formato' in datos) || datos.formato !== 'pokedex-ultimate-backup' ||
        !('version' in datos) || datos.version !== 1) throw new Error();
      this.vista.set(this.datos.validarRespaldo(JSON.parse(datos.contenido)));
    } catch { this.mensaje.set('v2.backupError'); }
    finally { this.ocupado.set(false); }
  }

  restaurar() {
    const respaldo = this.vista();
    if (!respaldo || !this.confirmar) return;
    try {
      this.datos.actualizar((datos) => {
        if (this.modo === 'merge') {
          if (this.equipos) {
            const ids = new Set(datos.equipos.map((e) => e.id));
            const nuevos = respaldo.equipos.filter((e) => !ids.has(e.id));
            const coste = nuevos.flatMap((e) => e.miembros).filter((m) => m.shiny).length;
            if (coste > datos.fichas) throw new Error();
            datos.equipos.push(...nuevos);
            datos.fichas -= coste;
          }
          if (this.progreso) {
            const ids = new Set(datos.partidas.map((p) => p.id));
            datos.partidas.push(...respaldo.partidas.filter((p) => !ids.has(p.id)));
            datos.partidas.sort((a, b) => b.fecha - a.fecha);
            datos.logros = { ...respaldo.logros, ...datos.logros };
            datos.combate ??= respaldo.combate;
          }
          if (this.preferencias) datos.perfil ??= respaldo.perfil;
          return;
        }
        if (this.preferencias) {
          datos.perfil = respaldo.perfil;
          datos.guardarConsultas = respaldo.guardarConsultas;
          datos.consultas = respaldo.consultas;
          datos.experiencia = respaldo.experiencia;
        }
        if (this.equipos) datos.equipos = respaldo.equipos;
        if (this.progreso) {
          datos.partidas = respaldo.partidas;
          datos.logros = respaldo.logros;
          datos.combate = respaldo.combate;
          // El saldo y los shinies activados pertenecen a la misma instantánea.
          if (this.equipos) datos.fichas = respaldo.fichas;
        }
        if (this.equipos && !this.progreso) {
          const activos = datos.equipos.flatMap((e) => e.miembros).filter((m) => m.shiny).length;
          const anteriores = this.datos.consultar().equipos.flatMap((e) => e.miembros).filter((m) => m.shiny).length;
          if (activos > datos.fichas + anteriores) throw new Error();
          datos.fichas += anteriores - activos;
        }
      });
      if (this.preferencias && this.modo === 'replace') {
        if (respaldo.idioma) this.idioma.cambiar(respaldo.idioma);
        this.tema.cambiar(respaldo.tema);
        this.experiencia.recargar();
      }
      this.vista.set(undefined);
      this.mensaje.set('v2.backupRestored');
    } catch { this.mensaje.set('v2.backupError'); }
  }

  async limpiar() {
    try {
      await this.api.limpiarCache();
      this.mensaje.set('v2.cacheCleared');
    } catch { this.mensaje.set('v2.backupError'); }
  }

  private async hash(contenido: string) {
    const bytes = new TextEncoder().encode(contenido);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
}
