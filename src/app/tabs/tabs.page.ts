import { Component } from '@angular/core';
import { addIcons } from 'ionicons';
import { calculatorOutline, ellipsisHorizontal, flashOutline, list, people } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  standalone: false,
})
export class TabsPage {
  constructor() {
    addIcons({ list, people, flashOutline, calculatorOutline, ellipsisHorizontal });
  }
}