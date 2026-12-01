import { describe, expect, it } from 'vitest';
import { firstValueFrom, of } from 'rxjs';
import { RespuestaTipo } from '../models/poke-api.model';
import { PokeApiService } from './poke-api.service';
import { TiposService } from './tipos.service';

describe('Efectividad por tipo', () => {
  it('multiplica dos tipos y da prioridad a las inmunidades', async () => {
    const doble: Record<string, string[]> = { grass: ['fire'], steel: ['fire'], water: ['electric'] };
    const mitad: Record<string, string[]> = { grass: ['grass'], steel: ['grass'], water: ['fire'] };
    const inmune: Record<string, string[]> = { ground: ['electric'] };
    const refs = (nombres: string[] = []) => nombres.map((name) => ({ name, url: '' }));
    const api = {
      get: (ruta: string) => {
        const tipo = ruta.split('/')[1];
        const respuesta: RespuestaTipo = {
          pokemon: [],
          damage_relations: {
            double_damage_from: refs(doble[tipo]), half_damage_from: refs(mitad[tipo]),
            no_damage_from: refs(inmune[tipo]), double_damage_to: [], half_damage_to: [], no_damage_to: [],
          },
        };
        return of(respuesta);
      },
    } as unknown as PokeApiService;
    const servicio = new TiposService(api);
    await firstValueFrom(servicio.cargar());
    expect(servicio.multiplicador('fire', ['grass', 'steel'])).toBe(4);
    expect(servicio.multiplicador('fire', ['grass'])).toBe(2);
    expect(servicio.multiplicador('fire', ['grass', 'water'])).toBe(1);
    expect(servicio.multiplicador('fire', ['water'])).toBe(0.5);
    expect(servicio.multiplicador('grass', ['grass', 'steel'])).toBe(0.25);
    expect(servicio.multiplicador('electric', ['water', 'ground'])).toBe(0);
  });
});
