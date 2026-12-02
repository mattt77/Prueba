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

@Injectable({ providedIn: 'root' })
export class ReplayStore {
  private base?: Promise<IDBDatabase>;

  private abrir() {
    return this.base ??= new Promise<IDBDatabase>((resolve, reject) => {
      const apertura = indexedDB.open('pokedex-replays', 1);
      apertura.onupgradeneeded = () => {
        apertura.result.createObjectStore('batallas', { keyPath: 'id' }).createIndex('fecha', 'fecha');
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

  async guardar(repeticion: Replay) {
    const base = await this.abrir();
    await new Promise<void>((resolve, reject) => {
      const tx = base.transaction('batallas', 'readwrite');
      const registros = tx.objectStore('batallas');
      registros.put(repeticion);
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

  async listar(): Promise<Replay[]> {
    const base = await this.abrir();
    return new Promise((resolve, reject) => {
      const consulta = base.transaction('batallas').objectStore('batallas').index('fecha').getAll();
      consulta.onsuccess = () => resolve((consulta.result as Replay[]).reverse());
      consulta.onerror = () => reject(consulta.error);
    });
  }
}
