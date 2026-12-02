import { randomBytes } from 'node:crypto';
import { createServer, IncomingMessage } from 'node:http';
import { MotorBatalla, validarEquipo } from '../src/app/engines/battle-engine';
import { FORMATOS, esFormatoLibre } from '../src/app/engines/battle-protocol';
import type { SalaEstado } from '../src/app/engines/room-protocol';

type Lado = 'p1' | 'p2';
interface Jugador { token: string; equipo: string }
interface Sala {
  codigo: string;
  formato: string;
  p1: Jugador;
  p2?: Jugador;
  motor?: MotorBatalla;
  actividad: number;
  resultado?: SalaEstado['resultado'];
}

const CADUCA = 45 * 60_000;
const MAX_SALAS = 64;

class ErrorHttp extends Error {
  constructor(readonly codigo: number, mensaje: string) { super(mensaje); }
}

async function leer(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new ErrorHttp(415, 'rooms.requestError');
  const trozos: Buffer[] = [];
  let largo = 0;
  // Evita que el iterador destruya el socket antes de poder contestar 413.
  for await (const trozo of req.iterator({ destroyOnReturn: false })) {
    largo += trozo.length;
    if (largo > 24_000) {
      req.resume();
      throw new ErrorHttp(413, 'rooms.requestError');
    }
    trozos.push(trozo);
  }
  try {
    const dato: unknown = JSON.parse(Buffer.concat(trozos).toString('utf8'));
    if (!dato || typeof dato !== 'object' || Array.isArray(dato)) throw new Error();
    return dato as Record<string, unknown>;
  } catch { throw new ErrorHttp(400, 'rooms.requestError'); }
}

function crearJugador(texto: unknown, formato: string): Jugador {
  if (typeof texto !== 'string') throw new ErrorHttp(400, 'battle.teamError');
  try {
    const problemas = validarEquipo(texto, formato);
    if (!esFormatoLibre(formato) && problemas.length) throw new Error(problemas.join('\n'));
  } catch (error) {
    throw new ErrorHttp(422, error instanceof Error ? error.message : 'battle.teamError');
  }
  return { equipo: texto, token: randomBytes(32).toString('base64url') };
}

function estado(sala: Sala, lado: Lado): SalaEstado {
  const batalla = sala.motor?.estado(lado, true) ?? null;
  if (batalla?.terminado) sala.resultado ??= { id: randomBytes(16).toString('hex'), fecha: Date.now() };
  return { codigo: sala.codigo, formato: sala.formato, lado, batalla, resultado: sala.resultado };
}

export function crearServidor(origins: string[]) {
  const salas = new Map<string, Sala>();
  const peticiones = new Map<string, { desde: number; cantidad: number }>();
  const servidor = createServer(async (req, res) => {
    const ahora = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Origin');
    const enviar = (codigo: number, body: unknown) => {
      res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };
    try {
      const origin = req.headers.origin;
      if (origin && !origins.includes(origin)) throw new ErrorHttp(403, 'rooms.originError');
      if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
        });
        res.end();
        return;
      }
      const ip = req.socket.remoteAddress ?? '';
      const cuenta = peticiones.get(ip);
      if (cuenta && ahora - cuenta.desde < 60_000) {
        if (++cuenta.cantidad > 360) throw new ErrorHttp(429, 'rooms.limit');
      } else peticiones.set(ip, { desde: ahora, cantidad: 1 });

      const path = new URL(req.url ?? '/', 'http://localhost').pathname;
      if (req.method === 'GET' && path === '/health') { enviar(200, { ok: true }); return; }
      if (req.method === 'POST' && path === '/rooms') {
        const cuerpo = await leer(req);
        const formato = FORMATOS.find((f) => f.id === cuerpo['formato'])?.id;
        if (!formato) throw new ErrorHttp(400, 'battle.formatError');
        if (salas.size >= MAX_SALAS) throw new ErrorHttp(503, 'rooms.limit');
        const p1 = crearJugador(cuerpo['equipo'], formato);
        let codigo = randomBytes(4).toString('hex').toUpperCase();
        while (salas.has(codigo)) codigo = randomBytes(4).toString('hex').toUpperCase();
        const sala = { codigo, formato, p1, actividad: ahora };
        salas.set(codigo, sala);
        enviar(201, { token: p1.token, estado: estado(sala, 'p1') });
        return;
      }

      const ruta = /^\/rooms\/([A-F0-9]{8})(?:\/(join|action))?$/.exec(path);
      const sala = ruta && salas.get(ruta[1]);
      if (!ruta || !sala) throw new ErrorHttp(404, 'rooms.notFound');
      if (ruta[2] === 'join' && req.method === 'POST') {
        const cuerpo = await leer(req);
        if (sala.p2) throw new ErrorHttp(409, 'rooms.full');
        const p2 = crearJugador(cuerpo['equipo'], sala.formato);
        try { sala.motor = new MotorBatalla(sala.formato, sala.p1.equipo, p2.equipo, 'normal'); }
        catch (error) { throw new ErrorHttp(422, error instanceof Error ? error.message : 'battle.teamError'); }
        sala.p2 = p2;
        sala.p1.equipo = '';
        sala.p2.equipo = '';
        sala.actividad = ahora;
        enviar(200, { token: p2.token, estado: estado(sala, 'p2') });
        return;
      }

      const token = req.headers.authorization;
      const lado = token === `Bearer ${sala.p1.token}` ? 'p1' : sala.p2 && token === `Bearer ${sala.p2.token}` ? 'p2' : null;
      if (!lado) throw new ErrorHttp(401, 'rooms.authError');
      if (!ruta[2] && req.method === 'GET') {
        enviar(200, estado(sala, lado));
        return;
      }
      if (ruta[2] === 'action' && req.method === 'POST') {
        const cuerpo = await leer(req);
        const comando = cuerpo['comando'];
        const solicitud = cuerpo['solicitud'];
        if (!sala.motor || typeof comando !== 'string' || comando.length > 120 || !Number.isSafeInteger(solicitud)) {
          throw new ErrorHttp(400, 'battle.actionError');
        }
        try { sala.motor.elegir(lado, comando, Number(solicitud)); }
        catch { throw new ErrorHttp(409, 'battle.actionError'); }
        sala.actividad = ahora;
        enviar(200, estado(sala, lado));
        return;
      }
      throw new ErrorHttp(405, 'rooms.requestError');
    } catch (error) {
      if (error instanceof ErrorHttp) enviar(error.codigo, { error: error.message });
      else if (!res.headersSent) enviar(500, { error: 'rooms.serverError' });
    }
  });
  servidor.requestTimeout = 15_000;
  servidor.headersTimeout = 10_000;
  const mantenimiento = setInterval(() => {
    const ahora = Date.now();
    for (const [codigo, sala] of salas) {
      if (ahora - sala.actividad > CADUCA) {
        sala.motor?.cerrar();
        salas.delete(codigo);
      }
    }
    for (const [ip, cuenta] of peticiones) if (ahora - cuenta.desde > 60_000) peticiones.delete(ip);
  }, 60_000);
  mantenimiento.unref();
  servidor.on('close', () => {
    clearInterval(mantenimiento);
    for (const sala of salas.values()) sala.motor?.cerrar();
  });
  return servidor;
}
