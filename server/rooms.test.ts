import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import { crearServidor } from './rooms';
import type { EntradaSala, SalaEstado } from '../src/app/engines/room-protocol';

const pikachu = 'Pikachu\nAbility: Static\n- Thunderbolt';
const blastoise = 'Blastoise\nAbility: Torrent\n- Tackle';

test('autoriza participantes, rechaza acciones obsoletas y permite retomar una sala', async () => {
  const servidor = crearServidor(['https://app.example']);
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const origen = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const peticion = (ruta: string, datos?: object, token?: string, origin = 'https://app.example') =>
    fetch(origen + ruta, {
      method: datos ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Origin: origin, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: datos && JSON.stringify(datos),
    });
  try {
    assert.equal((await peticion('/health', undefined, undefined, 'https://other.example')).status, 403);
    assert.equal((await peticion('/rooms', { formato: 'invalid', equipo: pikachu })).status, 400);
    const creada = await peticion('/rooms', { formato: 'gen9customgame', equipo: pikachu });
    assert.equal(creada.status, 201);
    assert.equal(creada.headers.get('access-control-allow-origin'), 'https://app.example');
    const primero = await creada.json() as EntradaSala;
    const sala = `/rooms/${primero.estado.codigo}`;
    assert.equal((await peticion(sala)).status, 401);
    const segundo = await (await peticion(sala + '/join', { equipo: blastoise })).json() as EntradaSala;
    assert.equal(segundo.estado.lado, 'p2');
    assert.equal((await peticion(sala + '/join', { equipo: blastoise })).status, 409);
    const a = await (await peticion(sala, undefined, primero.token)).json() as SalaEstado;
    const b = segundo.estado;
    assert.equal(a.batalla?.rival?.max, 100);
    assert.equal(a.batalla?.jugador?.nombre, 'Pikachu');
    assert.equal(b.batalla?.jugador?.nombre, 'Blastoise');
    assert.ok(!JSON.stringify(a).includes('Tackle'));
    assert.ok(!a.batalla?.eventos.find((evento) => /^\|switch\|p2a/.test(evento))?.includes('/299'));
    assert.equal((await peticion(sala + '/action', { solicitud: a.batalla?.solicitud, comando: 'move 5' }, primero.token)).status, 409);
    const x = { solicitud: a.batalla?.solicitud, comando: 'move 1' };
    assert.equal((await peticion(sala + '/action', x, primero.token)).status, 200);
    assert.equal((await peticion(sala + '/action', x, primero.token)).status, 409);
    const despues = await peticion(sala + '/action', { solicitud: b.batalla?.solicitud, comando: 'move 1' }, segundo.token);
    assert.equal(despues.status, 200);
    const nuevo = await (await peticion(sala, undefined, primero.token)).json() as SalaEstado;
    assert.equal(nuevo.batalla?.turno, 2);
    assert.notEqual(nuevo.batalla?.solicitud, a.batalla?.solicitud);
    assert.equal((await peticion(sala + '/action', x, primero.token)).status, 409);
    const terminal = await (await peticion(sala + '/action', { solicitud: nuevo.batalla?.solicitud, comando: 'forfeit' },
      primero.token)).json() as SalaEstado;
    assert.equal(terminal.batalla?.ganador, 'P2');
    assert.match(terminal.resultado?.id ?? '', /^[a-f0-9]{32}$/);
    assert.ok(terminal.resultado?.fecha);
    const resultadoRival = await (await peticion(sala, undefined, segundo.token)).json() as SalaEstado;
    assert.deepEqual(resultadoRival.resultado, terminal.resultado);
    assert.equal(resultadoRival.batalla?.ganador, 'P2');
  } finally {
    servidor.close();
    await once(servidor, 'close');
  }
});
