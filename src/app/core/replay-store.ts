import { Injectable } from '@angular/core';
import { Combatiente } from '../engines/battle-protocol';

export interface ReplayFrame {
  turno: number;
  jugador?: Combatiente;
  rival?: Combatiente;
  activosJugador?: Combatiente[];
  activosRival?: Combatiente[];
  clima: string;
  terreno: string;
  eventos: string[];
}

export interface Replay {
  id: string;
  fecha: number;
  duracion: number;
  formato: string;
  ganador?: string;
  motor: '0.11.0';
  frames: ReplayFrame[];
}

export interface ResultadoSala {
  id: string;
  fecha: number;
  formato: string;
  lado: 'p1' | 'p2';
  resultado: 'victory' | 'defeat' | 'draw';
  turnos: number;
}

@Injectable({ providedIn: 'root' })
export class ReplayStore {
  private base?: Promise<IDBDatabase>;

  private abrir() {
    return this.base ??= new Promise<IDBDatabase>((resolve, reject) => {
      const apertura = indexedDB.open('pokedex-replays', 2);
      apertura.onupgradeneeded = ({ oldVersion }) => {
        if (oldVersion < 1) apertura.result.createObjectStore('batallas', { keyPath: 'id' }).createIndex('fecha', 'fecha');
        apertura.result.createObjectStore('salas', { keyPath: ['id', 'lado'] }).createIndex('fecha', 'fecha');
      };
      apertura.onsuccess = () => {
        apertura.result.onversionchange = () => { apertura.result.close(); this.base = undefined; };
        resolve(apertura.result);
      };
      apertura.onerror = apertura.onblocked = () => {
        this.base = undefined;
        reject(apertura.error);
      };
    });
  }

  guardar(repeticion: Replay) { return this.escribir('batallas', repeticion); }

  guardarSala(resultado: ResultadoSala) { return this.escribir('salas', resultado); }

  private async escribir(almacen: 'batallas' | 'salas', dato: Replay | ResultadoSala) {
    const base = await this.abrir();
    await new Promise<void>((resolve, reject) => {
      const tx = base.transaction(almacen, 'readwrite');
      const registros = tx.objectStore(almacen);
      registros.put(dato);
      const consulta = registros.count();
      consulta.onsuccess = () => {
        let excedentes = consulta.result - 20;
        if (excedentes <= 0) return;
        const cursor = registros.index('fecha').openCursor();
        cursor.onsuccess = () => {
          if (!cursor.result || excedentes-- <= 0) return;
          cursor.result.delete();
          cursor.result.continue();
        };
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  }

  listar() { return this.leer<Replay>('batallas'); }

  listarSalas() { return this.leer<ResultadoSala>('salas'); }

  private async leer<T>(almacen: 'batallas' | 'salas'): Promise<T[]> {
    const base = await this.abrir();
    return new Promise((resolve, reject) => {
      const consulta = base.transaction(almacen).objectStore(almacen).index('fecha').getAll();
      consulta.onsuccess = () => resolve((consulta.result as T[]).reverse());
      consulta.onerror = () => reject(consulta.error);
    });
  }
}
