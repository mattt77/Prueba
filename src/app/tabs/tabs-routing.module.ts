import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'tab1',
        loadChildren: () => import('../tab1/tab1.module').then(m => m.Tab1PageModule)
      },
      {
        path: 'tab2',
        loadChildren: () => import('../tab2/tab2.module').then(m => m.Tab2PageModule)
      },
      {
        path: 'tab3',
        loadChildren: () => import('../tab3/tab3.module').then(m => m.Tab3PageModule)
      },
      { path: 'battle', loadComponent: () => import('../features/battle-lab.page').then(m => m.BattleLabPage) },
      { path: 'tools', loadComponent: () => import('../features/tools.page').then(m => m.ToolsPage) },
      { path: 'more', loadComponent: () => import('../features/more.page').then(m => m.MorePage) },
      { path: 'encyclopedia', loadComponent: () => import('../features/encyclopedia.page').then(m => m.EncyclopediaPage) },
      { path: 'analysis', loadComponent: () => import('../features/analysis.page').then(m => m.AnalysisPage) },
      { path: 'trainer', loadComponent: () => import('../features/trainer.page').then(m => m.TrainerPage) },
      { path: 'rooms', loadComponent: () => import('../features/rooms.page').then(m => m.RoomsPage) },
      { path: 'collection', loadComponent: () => import('../features/team-collection.page').then(m => m.TeamCollectionPage) },
      { path: 'search', loadComponent: () => import('../features/search.page').then(m => m.SearchPage) },
      { path: 'guide', loadComponent: () => import('../features/guide.page').then(m => m.GuidePage) },
      { path: 'settings', loadComponent: () => import('../features/settings.page').then(m => m.SettingsPage) },
      {
        path: '',
        redirectTo: '/tabs/tab1',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '',
    redirectTo: '/tabs/tab1',
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class TabsPageRoutingModule {}
