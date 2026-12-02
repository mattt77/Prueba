import { crearServidor } from './rooms';

const port = Number(process.env['BATTLE_PORT'] ?? 8787);
const host = process.env['BATTLE_HOST'] ?? '127.0.0.1';
const origins = (process.env['BATTLE_ORIGINS'] ?? 'http://localhost:4200,http://127.0.0.1:4200,https://localhost')
  .split(',').map((o) => o.trim()).filter(Boolean);
crearServidor(origins).listen(port, host, () => {
  console.log(`Battle Lab · http://${host}:${port}`);
});
