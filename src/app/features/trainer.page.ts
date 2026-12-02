import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { ReplayStore } from '../core/replay-store';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { AlmacenamientoService, Perfil } from '../services/almacenamiento.service';

@Component({
  selector: 'app-trainer',
  imports: [FormsModule, IonHeader, IonTitle, IonToolbar, IonContent, TraducirPipe],
  template: `
    <ion-header><ion-toolbar color="danger"><ion-title>{{ 'v2.profile' | t }}</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <main class="ultimate-workbench">
        <h1><span aria-hidden="true">{{ avatar() }}</span> {{ 'v2.profile' | t }}</h1>
        <form class="workbench-card" (ngSubmit)="guardar()">
          <label>{{ 'v2.trainerName' | t }} <input name="nombre" [(ngModel)]="perfil.nombre" maxlength="32" /></label>
          <label>{{ 'v2.favorite' | t }} <input name="favorito" [(ngModel)]="perfil.favorito" maxlength="50" /></label>
          <label>Avatar
            <select name="avatar" [(ngModel)]="perfil.avatar">
              <option value="star">★</option><option value="bolt">ϟ</option><option value="leaf">✿</option>
            </select>
          </label>
          <div class="workbench-actions"><button type="submit">{{ 'comun.guardar' | t }}</button></div>
          @if (mensaje()) { <p role="status">{{ mensaje() | t }}</p> }
        </form>
        <div class="workbench-grid">
          <section class="workbench-card">
            <h2>{{ 'v2.progress' | t }}</h2>
            <p>{{ 'tabs.equipo' | t }} · {{ progreso().equipos }}</p>
            <p>{{ 'trivia.record' | t }} · {{ progreso().record }}/10</p>
            <p>{{ 'trivia.tusFichas' | t }} · {{ progreso().fichas }}</p>
            <p>{{ 'battle.history' | t }} · {{ combates() }}</p>
            <p>{{ 'battle.victory' | t }} · {{ victorias() }}</p>
          </section>
          <section class="workbench-card">
            <h2>{{ 'v2.achievements' | t }}</h2>
            @for (logro of logros(); track logro.clave) {
              <p>{{ logro.clave | t }} · {{ (logro.cumplido ? 'v2.completed' : 'v2.pending') | t }}</p>
            }
          </section>
        </div>
      </main>
    </ion-content>
  `,
})
export class TrainerPage {
  perfil: Perfil = { nombre: '', favorito: '', avatar: 'star', creado: Date.now() };
  readonly mensaje = signal('');
  readonly combates = signal(0);
  readonly victorias = signal(0);
  readonly progreso = signal({ equipos: 0, record: 0, fichas: 0, completo: false });

  constructor(private almacenamiento: AlmacenamientoService, private historial: ReplayStore) {}

  ionViewWillEnter() {
    const datos = this.almacenamiento.consultar();
    if (datos.perfil) this.perfil = datos.perfil;
    this.progreso.set({ equipos: datos.equipos.length,
      record: datos.partidas.reduce((max, partida) => Math.max(max, partida.aciertos), 0),
      fichas: datos.fichas, completo: datos.equipos.some((e) => e.miembros.length === 6) });
    void this.historial.listar().then((lista) => {
      this.combates.set(lista.length);
      this.victorias.set(lista.filter((r) => r.ganador === 'P1').length);
    }).catch(() => undefined);
  }

  avatar() { return { star: '★', bolt: 'ϟ', leaf: '✿' }[this.perfil.avatar]; }

  guardar() {
    try {
      this.almacenamiento.actualizar((datos) => datos.perfil = { ...this.perfil,
        nombre: this.perfil.nombre.trim(), favorito: this.perfil.favorito.trim() });
      this.mensaje.set('v2.profileSaved');
    } catch { this.mensaje.set('v2.backupError'); }
  }

  logros() {
    const p = this.progreso();
    return [
      { clave: 'v2.badgeTeam', cumplido: p.equipos > 0 },
      { clave: 'v2.badgeFull', cumplido: p.completo },
      { clave: 'v2.badgeTrivia', cumplido: p.record === 10 },
      { clave: 'v2.badgeWin', cumplido: this.victorias() > 0 },
    ];
  }
}
