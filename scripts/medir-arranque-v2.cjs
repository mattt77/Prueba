const { chromium } = require('@playwright/test');
const fixtures = require('../e2e/fixtures/pokeapi.json');

async function medir(browser, origen) {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  try {
    await contexto.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
    await contexto.route('https://pokeapi.co/api/v2/**', async (ruta) => {
      const path = new URL(ruta.request().url()).pathname.split('/').filter(Boolean).slice(2).join('/');
      const dato = fixtures[path];
      await ruta.fulfill({ status: dato ? 200 : 404, json: typeof dato === 'string' ? fixtures[dato] : dato ?? {} });
    });
    await contexto.route('https://raw.githubusercontent.com/PokeAPI/sprites/**', (ruta) => ruta.abort());
    const pagina = await contexto.newPage();
    const sesion = await contexto.newCDPSession(pagina);
    await pagina.goto(origen, { waitUntil: 'domcontentloaded' });
    await pagina.getByRole('button', { name: /bulbasaur/i }).waitFor();
    const pintura = await pagina.evaluate(() => ({
      primeraFichaMs: performance.now(),
      fcpMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    }));
    await sesion.send('HeapProfiler.collectGarbage');
    const memoria = await sesion.send('Runtime.getHeapUsage');
    return { ...pintura, heapMiB: memoria.usedSize / 1024 ** 2 };
  } finally {
    await contexto.close();
  }
}

async function principal() {
  const urls = process.argv.slice(2);
  if (urls.length !== 2) throw new Error('Indica las URLs de los dos builds de producción.');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const muestras = [[], []];
    for (const url of urls) await medir(browser, url);
    for (let i = 0; i < 5; i++) {
      const indices = i % 2 === 0 ? [0, 1] : [1, 0];
      for (const indice of indices) muestras[indice].push(await medir(browser, urls[indice]));
    }
    const mediana = (lista, clave) => {
      const ordenados = lista.map((m) => m[clave]).filter(Number.isFinite).sort((a, b) => a - b);
      return ordenados[Math.floor(ordenados.length / 2)]?.toFixed(2);
    };
    console.table(muestras.map((lista, i) => ({
      origen: urls[i],
      'Primera ficha (ms)': mediana(lista, 'primeraFichaMs'),
      'Primera pintura con contenido (ms)': mediana(lista, 'fcpMs'),
      'Heap de JS (MiB)': mediana(lista, 'heapMiB'),
    })));
  } finally {
    await browser.close();
  }
}

principal().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
