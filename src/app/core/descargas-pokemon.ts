import { Injectable } from '@angular/core';

export interface DescargaPokemon {
  id: number | string;
  nombre?: string;
  cantidad: number;
  bytes: number;
  fecha: number;
  ilustraciones?: number;
}

interface Recurso { id: number | string; clave: string; datos: unknown }

@Injectable({ providedIn: 'root' })
export class DescargasPokemon {
  private base?: Promise<IDBDatabase>;

  private abrir(): Promise<IDBDatabase> {
    return this.base ??= new Promise<IDBDatabase>((resolve, reject) => {
      const solicitud = indexedDB.open('pokedex-descargas', 1);
      solicitud.onupgradeneeded = () => {
        const bd = solicitud.result;
        bd.createObjectStore('manifiestos', { keyPath: 'id' });
        const recursos = bd.createObjectStore('recursos', { keyPath: ['id', 'clave'] });
        recursos.createIndex('ruta', 'clave');
        recursos.createIndex('generacion', 'id');
      };
      solicitud.onsuccess = () => {
        solicitud.result.onversionchange = () => { solicitud.result.close(); this.base = undefined; };
        resolve(solicitud.result);
      };
      solicitud.onerror = solicitud.onblocked = () => reject(new Error('download.storage'));
    }).catch((error: unknown) => {
      this.base = undefined;
      throw error;
    });
  }

  async leer(clave: string): Promise<unknown> {
    try {
      const bd = await this.abrir();
      const consulta = bd.transaction('recursos').objectStore('recursos').index('ruta').get(clave);
      return await this.resultado<Recurso | undefined>(consulta).then((r) => r?.datos);
    } catch { return undefined; }
  }

  async listar(): Promise<DescargaPokemon[]> {
    const bd = await this.abrir();
    return this.resultado<DescargaPokemon[]>(bd.transaction('manifiestos').objectStore('manifiestos').getAll());
  }

  private resultado<T>(consulta: IDBRequest): Promise<T> {
    return new Promise((resolve, reject) => {
      consulta.onsuccess = () => resolve(consulta.result as T);
      consulta.onerror = () => reject(consulta.error);
    });
  }

  async actualizar(id: number | string, datos?: { manifiesto: DescargaPokemon; recursos: Map<string, unknown> }, signal?: AbortSignal) {
    const bd = await this.abrir();
    signal?.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const tx = bd.transaction(['manifiestos', 'recursos'], 'readwrite');
      const abortar = () => tx.abort();
      signal?.addEventListener('abort', abortar, { once: true });
      tx.oncomplete = () => { signal?.removeEventListener('abort', abortar); resolve(); };
      tx.onabort = () => { signal?.removeEventListener('abort', abortar); reject(tx.error ?? new Error('download.storage')); };
      const recursos = tx.objectStore('recursos');
      const manifiestos = tx.objectStore('manifiestos');
      const cursor = recursos.index('generacion').openCursor(IDBKeyRange.only(id));
      cursor.onsuccess = () => {
        if (cursor.result) {
          cursor.result.delete();
          cursor.result.continue();
        } else if (datos) {
          for (const [clave, cuerpo] of datos.recursos) recursos.put({ id, clave, datos: cuerpo } satisfies Recurso);
          manifiestos.put(datos.manifiesto);
        } else manifiestos.delete(id);
      };
    });
  }
}
