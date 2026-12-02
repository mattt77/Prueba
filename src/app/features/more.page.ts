import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TraducirPipe } from '../pipes/traducir.pipe';

@Component({
  selector: 'app-more',
  imports: [RouterLink, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  template: `
    <ion-header><ion-toolbar color="danger"><ion-title>{{ 'v2.more' | t }}</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <nav class="ultimate-workbench workbench-links" [attr.aria-label]="'v2.more' | t">
        <a routerLink="/tabs/search">{{ 'globalSearch.title' | t }}</a>
        <a routerLink="/tabs/tab3">{{ 'tabs.trivia' | t }}</a>
        <a routerLink="/tabs/encyclopedia">{{ 'v2.encyclopedia' | t }}</a>
        <a routerLink="/tabs/analysis">{{ 'v2.analysis' | t }}</a>
        <a routerLink="/tabs/trainer">{{ 'v2.profile' | t }}</a>
        <a routerLink="/tabs/rooms">{{ 'rooms.title' | t }}</a>
        <a routerLink="/tabs/collection">{{ 'collection.title' | t }}</a>
        <a routerLink="/tabs/guide">{{ 'guide.title' | t }}</a>
        <a routerLink="/tabs/settings">{{ 'v2.settings' | t }}</a>
      </nav>
    </ion-content>
  `,
})
export class MorePage {}
