import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TraducirPipe } from '../pipes/traducir.pipe';

@Component({
  selector: 'app-guide',
  imports: [RouterLink, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  template: `
    <ion-header><ion-toolbar color="danger"><ion-title>{{ 'guide.title' | t }}</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <main class="ultimate-workbench">
        <h1>{{ 'guide.title' | t }}</h1>
        <div class="workbench-grid">
          @for (paso of pasos; track paso.id) {
            <article class="workbench-card">
              <h2>{{ paso.titulo | t }}</h2>
              <p>{{ ('guide.' + paso.id) | t }}</p>
              <nav class="workbench-links"><a [routerLink]="paso.ruta">{{ paso.titulo | t }}</a></nav>
            </article>
          }
        </div>
      </main>
    </ion-content>
  `,
})
export class GuidePage {
  readonly pasos = [
    { id: 'dex', titulo: 'tabs.pokedex', ruta: '/tabs/tab1' },
    { id: 'team', titulo: 'tabs.equipo', ruta: '/tabs/tab2' },
    { id: 'analysis', titulo: 'v2.analysis', ruta: '/tabs/analysis' },
    { id: 'calc', titulo: 'v2.damage', ruta: '/tabs/tools' },
    { id: 'battle', titulo: 'battle.title', ruta: '/tabs/battle' },
    { id: 'quiz', titulo: 'tabs.trivia', ruta: '/tabs/tab3' },
    { id: 'offline', titulo: 'download.title', ruta: '/tabs/settings' },
  ];
}
