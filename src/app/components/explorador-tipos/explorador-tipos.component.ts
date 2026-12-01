import { ChangeDetectorRef, Component, OnInit, output } from '@angular/core';
import { IonButton, IonSelect, IonSelectOption, IonSpinner } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { TraducirPipe } from '../../pipes/traducir.pipe';
import { NombresService } from '../../services/nombres.service';
import { TIPOS, TiposService } from '../../services/tipos.service';
import { ESTILO_TIPO } from '../../utils/tipos';

@Component({
  selector: 'app-explorador-tipos',
  imports: [IonButton, IonSelect, IonSelectOption, IonSpinner, TraducirPipe],
  template: `
    <section class="type-explorer">
      <div class="type-grid">
        @for (tipo of tipos; track tipo) {
          <button type="button" class="type-tag" [style.background]="estilo[tipo][0]"
            [attr.aria-pressed]="tipo === seleccionado" (click)="seleccionar(tipo)">
            <span aria-hidden="true">{{ estilo[tipo][1] }}</span> {{ nombres.tipo(tipo) }}
          </button>
        }
      </div>
      @if (cargando) {
        <ion-spinner [attr.aria-label]="'comun.cargando' | t"></ion-spinner>
      } @else if (error) {
        <p role="alert">{{ 'pokedex.error' | t }}</p>
        <ion-button (click)="ngOnInit()">{{ 'comun.reintentar' | t }}</ion-button>
      } @else {
        <h2>{{ nombres.tipo(seleccionado) }}</h2>
        <ion-button (click)="verPokemon.emit(seleccionado)">{{ 'tipos.verPokemon' | t }}</ion-button>
        <ion-select [label]="'tipos.segundo' | t" [value]="segundo"
          (ionChange)="segundo = $event.detail.value">
          <ion-select-option value="">{{ 'tipos.ninguno' | t }}</ion-select-option>
          @for (tipo of tipos; track tipo) {
            @if (tipo !== seleccionado) {
              <ion-select-option [value]="tipo">{{ nombres.tipo(tipo) }}</ion-select-option>
            }
          }
        </ion-select>
        <table>
          <thead><tr><th scope="col">{{ 'tipos.tipo' | t }}</th>
            <th scope="col">{{ 'tipos.ataque' | t }}</th><th scope="col">{{ 'tipos.defensa' | t }}</th>
          </tr></thead>
          <tbody>
            @for (fila of filas; track fila.tipo) {
              <tr><th scope="row">{{ nombres.tipo(fila.tipo) }}</th>
                <td>×{{ fila.ataque }}</td><td>×{{ fila.defensa }}</td></tr>
            }
          </tbody>
        </table>
      }
    </section>
  `,
  styles: [`
    .type-explorer { margin: auto; max-width: 58rem; padding: 1rem; }
    .type-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: .5rem; }
    button[aria-pressed="true"] { outline: 2px solid currentColor; outline-offset: -4px; }
    table { width: 100%; border-collapse: collapse; margin-top: .75rem; }
    th, td { padding: .5rem; text-align: left; border-bottom: 1px solid var(--ion-color-step-200, #aaa); }
  `],
})
export class ExploradorTiposComponent implements OnInit {
  readonly verPokemon = output<string>();
  readonly tipos = TIPOS;
  readonly estilo = ESTILO_TIPO;
  seleccionado = 'normal';
  segundo = '';
  cargando = true;
  error = false;

  constructor(private servicio: TiposService, public nombres: NombresService,
    private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    this.cargando = true;
    this.error = false;
    try {
      await Promise.all([firstValueFrom(this.servicio.cargar()), firstValueFrom(this.nombres.cargar())]);
    } catch {
      this.error = true;
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  seleccionar(tipo: string) {
    this.seleccionado = tipo;
    if (this.segundo === tipo) this.segundo = '';
  }

  get filas() {
    const defensores = [this.seleccionado, this.segundo].filter(Boolean);
    return this.servicio.ofensivas(this.seleccionado).map(({ tipo, multiplicador }) => ({
      tipo, ataque: multiplicador, defensa: this.servicio.multiplicador(tipo, defensores),
    }));
  }
}
