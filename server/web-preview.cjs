const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { resolve, sep, extname } = require('node:path');

const puerto = Number(process.env.TEST_WEB_PORT || 8110);
const raiz = resolve('www');
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};
createServer((req, res) => {
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname); }
  catch { res.writeHead(400).end(); return; }
  let archivo = resolve(raiz, '.' + ruta);
  if (archivo !== raiz && !archivo.startsWith(raiz + sep)) { res.writeHead(404).end(); return; }
  if (!extname(ruta)) archivo = resolve(raiz, 'index.html');
  try {
    const info = statSync(archivo);
    if (!info.isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': tipos[extname(archivo)] || 'application/octet-stream', 'Content-Length': info.size });
    if (req.method === 'HEAD') res.end();
    else createReadStream(archivo).pipe(res);
  } catch { res.writeHead(404).end(); }
}).listen(puerto, '127.0.0.1');
