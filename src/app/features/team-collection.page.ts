import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { Equipo } from '../models/equipo.model';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { ShowdownService } from '../services/showdown.service';
import { descargarArchivo, descargarBlob } from '../utils/descargar-archivo';

@Component({
  selector: 'app-team-collection',
  imports: [FormsModule, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  template: `
    <ion-header><ion-toolbar color="danger"><ion-title>{{ 'collection.title' | t }}</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <main class="ultimate-workbench">
        <p>{{ 'collection.note' | t }}</p>
        <label>{{ 'collection.file' | t }}
          <input #archivo type="file" accept=".txt,text/plain" [disabled]="ocupado()" (change)="leer(archivo)" />
        </label>
        <label>{{ 'collection.text' | t }}
          <textarea [(ngModel)]="texto" (ngModelChange)="vista.set(null)" maxlength="160000" rows="10" [disabled]="ocupado()"></textarea>
        </label>
        <div class="workbench-actions">
          <button type="button" [disabled]="ocupado() || !texto.trim()" (click)="examinar()">{{ 'collection.preview' | t }}</button>
          <button type="button" [disabled]="ocupado()" (click)="exportar()">{{ 'collection.export' | t }}</button>
        </div>
        @if (vista(); as equipos) {
          <section class="workbench-card">
            <h2>{{ 'collection.preview' | t }}</h2>
            <ul>
              @for (equipo of equipos; track equipo.id) {
                <li>{{ equipo.nombre }} · {{ equipo.miembros.length }} Pokémon @if (equipo.formatoCompetitivo) { · {{ equipo.formatoCompetitivo }} }</li>
              }
            </ul>
            <div class="workbench-actions">
              <button type="button" [disabled]="ocupado()" (click)="importar()">{{ 'collection.import' | t }}</button>
            </div>
          </section>
        }
        <section class="workbench-card">
          <h2>{{ 'collection.share' | t }}</h2>
          <label>{{ 'collection.qrOpen' | t }}
            <input #codigo type="file" accept="image/png,image/jpeg,image/webp" [disabled]="ocupado()" (change)="leerCodigo(codigo)" />
          </label>
          <label>{{ 'tabs.equipo' | t }}
            <select [(ngModel)]="seleccion" [disabled]="ocupado()">
              <option value="">—</option>
              @for (e of guardados(); track e.id) { <option [value]="e.id">{{ e.nombre }}</option> }
            </select>
          </label>
          <div class="workbench-actions">
            <button type="button" [disabled]="!seleccion || ocupado()" (click)="imagen(true)">{{ 'collection.qrSave' | t }}</button>
            <button type="button" [disabled]="!seleccion || ocupado()" (click)="imagen(false)">{{ 'collection.cardSave' | t }}</button>
          </div>
        </section>
        @if (ocupado()) { <p role="status">{{ 'comun.cargando' | t }}</p> }
        @if (mensaje()) { <p role="status">{{ mensaje() | t }} @if (importados() !== null) { · {{ importados() }} }</p> }
      </main>
    </ion-content>
  `,
})
export class TeamCollectionPage {
  texto = '';
  seleccion = '';
  readonly guardados = signal<Equipo[]>([]);
  readonly vista = signal<Equipo[] | null>(null);
  readonly mensaje = signal('');
  readonly ocupado = signal(false);
  readonly importados = signal<number | null>(null);

  constructor(private equipos: EquipoService, private showdown: ShowdownService) {}

  ionViewWillEnter() { this.actualizarEquipos(); }

  private actualizarEquipos() { this.guardados.set(this.equipos.listar().filter((e) => e.miembros.length)); }

  async leerCodigo(campo: HTMLInputElement) {
    const archivo = campo.files?.[0];
    campo.value = '';
    if (!archivo || this.ocupado()) return;
    this.ocupado.set(true);
    this.vista.set(null);
    this.mensaje.set('');
    this.importados.set(null);
    try {
      const { leerQr } = await import('../utils/imagen-equipo');
      this.texto = await leerQr(archivo);
      this.vista.set(await this.showdown.importarColeccion(this.texto));
    } catch { this.mensaje.set('collection.qrInvalid'); }
    finally { this.ocupado.set(false); }
  }

  async imagen(qr: boolean) {
    const equipo = this.equipos.obtener(this.seleccion);
    if (!equipo || this.ocupado()) return;
    this.ocupado.set(true);
    this.mensaje.set('');
    this.importados.set(null);
    try {
      const { generarQr, fichaEquipo } = await import('../utils/imagen-equipo');
      if (qr) await this.showdown.prepararExportacion(equipo);
      const png = qr ? await generarQr(this.showdown.exportarColeccion([equipo])) :
        await fichaEquipo(equipo, equipo.miembros.map((m) => this.equipos.imagenDe(m)));
      descargarBlob(png, qr ? 'pokedex-equipo-qr.png' : 'pokedex-equipo.png');
    } catch (error) {
      this.mensaje.set(error instanceof Error && error.message.startsWith('collection.') ? error.message : 'collection.imageError');
    } finally { this.ocupado.set(false); }
  }

  async leer(campo: HTMLInputElement) {
    const archivo = campo.files?.[0];
    campo.value = '';
    if (!archivo) return;
    this.vista.set(null);
    this.mensaje.set('');
    this.importados.set(null);
    if (archivo.size > 640_000) {
      this.mensaje.set('importar.formato');
      return;
    }
    try { this.texto = await archivo.text(); }
    catch { this.mensaje.set('importar.formato'); }
  }

  async examinar() {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.mensaje.set('');
    this.importados.set(null);
    this.vista.set(null);
    try { this.vista.set(await this.showdown.importarColeccion(this.texto)); }
    catch (error) { this.mensaje.set(this.error(error)); }
    finally { this.ocupado.set(false); }
  }

  importar() {
    const vista = this.vista();
    if (!vista) return;
    try {
      this.importados.set(this.equipos.agregarColeccion(vista));
      this.vista.set(null);
      this.mensaje.set('collection.imported');
      this.actualizarEquipos();
    } catch (error) { this.mensaje.set(this.error(error)); }
  }

  async exportar() {
    const equipos = this.equipos.listar().filter((e) => e.miembros.length);
    this.importados.set(null);
    if (!equipos.length) { this.mensaje.set('collection.empty'); return; }
    this.ocupado.set(true);
    try {
      // Las consultas se ejecutan en serie para acotar la concurrencia.
      for (const equipo of equipos) await this.showdown.prepararExportacion(equipo);
      descargarArchivo(this.showdown.exportarColeccion(equipos), 'pokedex-showdown.txt', 'text/plain;charset=utf-8');
      this.mensaje.set('');
    } catch { this.mensaje.set('importar.formato'); }
    finally { this.ocupado.set(false); }
  }

  private error(dato: unknown) {
    return dato instanceof Error && dato.message.startsWith('importar.') ? dato.message : 'importar.datos';
  }
}
