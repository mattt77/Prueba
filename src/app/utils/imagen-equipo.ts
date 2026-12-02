import type { Equipo } from '../models/equipo.model';

function canvas(ancho: number, alto: number) {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('collection.imageError');
  return { lienzo, ctx };
}

function png(lienzo: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    lienzo.toBlob((blob) => blob ? resolve(blob) : reject(new Error('collection.imageError')), 'image/png'));
}

export async function generarQr(texto: string) {
  if (new TextEncoder().encode(texto).byteLength > 1600) throw new Error('collection.qrLarge');
  const { encode } = await import('uqr');
  const qr = encode(texto, { ecc: 'M', border: 4 });
  const modulo = 8;
  const { lienzo, ctx } = canvas(qr.size * modulo, qr.size * modulo);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = '#111';
  qr.data.forEach((fila, y) => fila.forEach((oscuro, x) => {
    if (oscuro) ctx.fillRect(x * modulo, y * modulo, modulo, modulo);
  }));
  return png(lienzo);
}

export async function leerQr(archivo: File) {
  if (archivo.size > 6_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type)) {
    throw new Error('collection.qrInvalid');
  }
  const { default: decodificar } = await import('jsqr');
  const bitmap = await createImageBitmap(archivo, { resizeWidth: 960 });
  try {
    const { ctx } = canvas(bitmap.width, bitmap.height);
    ctx.drawImage(bitmap, 0, 0);
    const imagen = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    const resultado = decodificar(imagen.data, imagen.width, imagen.height)?.data.trim();
    if (!resultado || resultado.length > 16000) throw new Error('collection.qrInvalid');
    return resultado;
  } finally { bitmap.close(); }
}

function cargarImagen(url: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!url.startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/')) { resolve(null); return; }
    const imagen = new Image();
    const limite = setTimeout(() => resolver(null), 2200);
    const resolver = (resultado: HTMLImageElement | null) => {
      clearTimeout(limite);
      imagen.onload = imagen.onerror = null;
      resolve(resultado);
    };
    imagen.crossOrigin = 'anonymous';
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => resolver(null);
    imagen.src = url;
  });
}

export async function fichaEquipo(equipo: Equipo, imagenes: string[]) {
  const ilustraciones = await Promise.all(imagenes.map(cargarImagen));
  const { lienzo, ctx } = canvas(900, 178 + Math.ceil(equipo.miembros.length / 2) * 198);
  ctx.fillStyle = '#101629';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = '#eb7898';
  ctx.font = '700 23px system-ui';
  ctx.fillText('POKÉDEX ULTIMATE', 36, 54);
  ctx.fillStyle = '#fff';
  ctx.font = '700 40px system-ui';
  ctx.fillText(equipo.nombre, 36, 104, 825);
  ctx.font = '20px system-ui';
  ctx.fillText(equipo.formatoCompetitivo ?? 'Custom', 36, 136, 825);
  equipo.miembros.forEach((m, i) => {
    const x = 36 + (i % 2) * 425;
    const y = 174 + Math.floor(i / 2) * 198;
    ctx.fillStyle = '#232c43';
    ctx.beginPath();
    ctx.roundRect(x, y, 404, 169, 18);
    ctx.fill();
    const ilustracion = ilustraciones[i];
    if (ilustracion) ctx.drawImage(ilustracion, x + 8, y + 32, 92, 92);
    else {
      ctx.fillStyle = '#d6deff';
      ctx.font = '700 22px system-ui';
      ctx.fillText('#' + m.pokemonId, x + 12, y + 88);
    }
    ctx.fillStyle = '#fff';
    ctx.font = '700 24px system-ui';
    ctx.fillText(m.apodo || m.name, x + 106, y + 37, 282);
    ctx.font = '17px system-ui';
    ctx.fillText(`${m.tipos.join(' / ')} · Lv. ${m.nivel}${m.shiny ? ' ★' : ''}`, x + 106, y + 68, 282);
    ctx.fillText([m.habilidad, m.objeto, m.naturaleza].filter(Boolean).join(' · '), x + 106, y + 97, 282);
    ctx.fillStyle = '#d6deff';
    ctx.fillText(m.ataques.join(' / '), x + 106, y + 129, 282);
  });
  return png(lienzo);
}
