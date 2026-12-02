import { environment } from '../../environments/environment';

export function claveIlustracion(url: string): string | undefined {
  const prefijo = environment.spritesUrl + '/';
  if (!url.startsWith(prefijo)) return undefined;
  const ruta = url.slice(prefijo.length);
  if (!/^(?:other\/official-artwork\/)?(?:shiny\/)?[1-9]\d{0,5}\.png$/.test(ruta)) return undefined;
  return 'arte/' + ruta;
}
