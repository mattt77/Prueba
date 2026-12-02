import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { AlmacenamientoService, Estado } from '../services/almacenamiento.service';
import { IdiomaService } from '../services/idioma.service';
import { PokeApiService } from '../services/poke-api.service';
import { TemaService } from '../services/tema.service';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, IonHeader, IonTitle, IonToolbar, IonContent, TraducirPipe],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  readonly mensaje = signal('');
  readonly vista = signal<Estado | undefined>(undefined);
  readonly ocupado = signal(false);
  equipos = true;
  progreso = true;
  preferencias = true;
  confirmar = false;

  constructor(private datos: AlmacenamientoService, public idioma: IdiomaService, public tema: TemaService,
    private api: PokeApiService) {}

  async exportar() {
    try {
      const contenido = JSON.stringify(this.datos.consultar());
      const payload = { formato: 'pokedex-ultimate-backup', version: 1, fecha: new Date().toISOString(),
        contenido, hash: await this.hash(contenido) };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `pokedex-respaldo-${payload.fecha.slice(0, 10)}.json`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        if (this.preferencias) datos.perfil = respaldo.perfil;
        if (this.equipos) datos.equipos = respaldo.equipos;
        if (this.progreso) {
          datos.partidas = respaldo.partidas;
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
      if (this.preferencias) {
        if (respaldo.idioma) this.idioma.cambiar(respaldo.idioma);
        this.tema.cambiar(respaldo.tema);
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
