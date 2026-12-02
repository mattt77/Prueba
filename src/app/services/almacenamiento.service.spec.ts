import { Preferences } from '@capacitor/preferences';
import { beforeEach, describe, expect, it } from 'vitest';
import { AlmacenamientoService } from './almacenamiento.service';
import { EquipoService } from './equipo.service';
import { FichasService } from './fichas.service';
import { LogrosService } from './logros.service';
import { PokemonDetalle } from '../models/pokemon.model';

const pokemon: PokemonDetalle = {
  id: 1, name: 'bulbasaur', especie: 'bulbasaur', imagen: '', shiny: null,
  tipos: ['grass', 'poison'], altura: 0.7, peso: 6.9, stats: [], ataques: [], habilidades: [],
};

describe('Preferences, equipos y fichas', () => {
  beforeEach(async () => {
    localStorage.clear();
    await Preferences.clear();
  });

  it('migra equipos, idioma y saldo, conserva las claves y no repite la migración', async () => {
    const legado = JSON.stringify([{ id: 'existente', nombre: 'Original', miembros: [], actualizado: 1 }]);
    localStorage.setItem('pokedex-equipos', legado);
    localStorage.setItem('pokedex-idioma', 'en');
    localStorage.setItem('pokedex-fichas-shiny', '2');

    const primerInicio = new AlmacenamientoService();
    await primerInicio.cargar();
    expect(primerInicio.consultar()).toMatchObject({ idioma: 'en', fichas: 2, equipos: [{ id: 'existente' }] });
    expect(localStorage.getItem('pokedex-equipos')).toBe(legado);

    localStorage.setItem('pokedex-fichas-shiny', '10');
    const segundoInicio = new AlmacenamientoService();
    await segundoInicio.cargar();
    expect(segundoInicio.consultar().fichas).toBe(2);
  });

  it('mantiene el saldo al guardar, duplicar, rechazar y eliminar equipos', async () => {
    const almacen = new AlmacenamientoService();
    await almacen.cargar();
    const fichas = new FichasService(almacen);
    const equipos = new EquipoService(almacen);
    expect(fichas.registrarPartida('a', 'dificil', 10)).toBe(2);
    expect(fichas.registrarPartida('a', 'dificil', 10)).toBe(0);
    expect(fichas.registrarPartida('b', 'facil', 9)).toBe(0);
    expect(fichas.historial()).toHaveLength(2);

    const equipo = equipos.crear('Bosque');
    const shiny = { ...equipos.crearMiembro(pokemon), shiny: true };
    equipo.miembros = [shiny];
    expect(equipos.guardar(equipo)).toBe(true);
    expect(fichas.cantidad()).toBe(1);
    expect(equipos.duplicar(equipo, 'Copia').miembros[0].shiny).toBe(false);
    expect(fichas.cantidad()).toBe(1);

    equipo.miembros = [shiny, shiny, shiny];
    expect(equipos.guardar(equipo)).toBe(false);
    expect(equipos.obtener(equipo.id)?.miembros).toHaveLength(1);
    equipo.miembros = Array(7).fill({ ...shiny, shiny: false });
    expect(equipos.guardar(equipo)).toBe(false);

    equipos.eliminar(equipo.id);
    expect(fichas.cantidad()).toBe(2);
    const reabierto = new AlmacenamientoService();
    await reabierto.cargar();
    expect(reabierto.consultar()).toMatchObject({ fichas: 2, equipos: [{ nombre: 'Copia' }] });
  });

  it('preserva el estado dañado antes de recuperar los datos anteriores', async () => {
    await Preferences.set({ key: 'pokedex-ultimate-v1', value: '{corrupto' });
    localStorage.setItem('pokedex-idioma', 'es');
    const almacenamiento = new AlmacenamientoService();
    await almacenamiento.cargar();
    expect(almacenamiento.consultar().idioma).toBe('es');
    expect((await Preferences.get({ key: 'pokedex-ultimate-v1-recuperacion' })).value).toBe('{corrupto');
  });

  it('conserva las medallas y el progreso al eliminar un equipo y reabrir la aplicación', async () => {
    const almacenamiento = new AlmacenamientoService();
    await almacenamiento.cargar();
    const equipos = new EquipoService(almacenamiento);
    const logros = new LogrosService(almacenamiento);

    const equipo = equipos.crear('Bosque');
    const fechaEquipo = almacenamiento.consultar().logros?.team;
    expect(fechaEquipo).toEqual(expect.any(Number));
    equipos.eliminar(equipo.id);
    logros.registrarCombate('gen9ou', true, true);
    logros.registrarCombate('gen8ou', false, false);
    logros.registrarCombate('gen7ou', false, false);

    const reabierto = new AlmacenamientoService();
    await reabierto.cargar();
    expect(reabierto.consultar()).toMatchObject({
      equipos: [],
      logros: { team: fechaEquipo, win: expect.any(Number), training: expect.any(Number), formats: expect.any(Number) },
      combate: { disputados: 3, victorias: 1, formatos: ['gen9ou', 'gen8ou', 'gen7ou'] },
    });
  });
});
