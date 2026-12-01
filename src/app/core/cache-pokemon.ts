import { Injectable } from '@angular/core';

interface Entrada {
  clave: string;
  datos: unknown;
  fecha: number;
}

const MAX_ENTRADAS = 300;
const MAX_RESPUESTA = 256_000;
export const VIGENCIA_CACHE = 7 * 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class CachePokemon {
  private base?: Promise<IDBDatabase | null>;

  private abrir() {
    return this.base ??= new Promise<IDBDatabase | null>((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const apertura = indexedDB.open('pokedex-cache', 1);
      apertura.onupgradeneeded = () => {
        const almacen = apertura.result.createObjectStore('respuestas', { keyPath: 'clave' });
        almacen.createIndex('fecha', 'fecha');
      };
      apertura.onsuccess = () => {
        apertura.result.onversionchange = () => {
          apertura.result.close();
          this.base = undefined;
        };
        resolve(apertura.result);
      };
      apertura.onerror = apertura.onblocked = () => resolve(null);
    });
  }

  async leer(clave: string): Promise<Entrada | undefined> {
    try {
      const bd = await this.abrir();
      if (!bd) return undefined;
      return await new Promise((resolve) => {
        const solicitud = bd.transaction('respuestas').objectStore('respuestas').get(clave);
        solicitud.onsuccess = () => resolve(solicitud.result as Entrada | undefined);
        solicitud.onerror = () => resolve(undefined);
      });
    } catch { return undefined; }
  }

  async guardar(clave: string, datos: unknown): Promise<void> {
    try {
      if ((JSON.stringify(datos)?.length ?? Infinity) > MAX_RESPUESTA) return;
      const bd = await this.abrir();
      if (!bd) return;
      const almacen = bd.transaction('respuestas', 'readwrite').objectStore('respuestas');
      almacen.put({ clave, datos, fecha: Date.now() } satisfies Entrada);
      const conteo = almacen.count();
      conteo.onsuccess = () => {
        let excedentes = conteo.result - MAX_ENTRADAS;
        if (excedentes <= 0) return;
        const cursor = almacen.index('fecha').openCursor();
        cursor.onsuccess = () => {
          const entrada = cursor.result;
          if (!entrada || excedentes-- <= 0) return;
          entrada.delete();
          entrada.continue();
        };
      };
    } catch { /* La caché es opcional si el dispositivo deniega el almacenamiento. */ }
  }

  async limpiar(): Promise<void> {
    const bd = await this.abrir();
    if (!bd) return;
    await new Promise<void>((resolve, reject) => {
      const tx = bd.transaction('respuestas', 'readwrite');
      tx.objectStore('respuestas').clear();
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  }
}
