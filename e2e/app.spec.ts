import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';
import fixtures from './fixtures/pokeapi.json';

const routes: Record<string, unknown> = fixtures;

async function interceptar(page: Page, errorInicial = false) {
  let fallar = errorInicial;
  const arte = process.env['ARTE_CAPTURAS_ULTIMATE'];
  if (arte) {
    await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**/official-artwork/*.png', async (route) => {
      const nombre = new URL(route.request().url()).pathname.split('/').pop();
      if (nombre && /^(1|4|7|25|133|152)\.png$/.test(nombre)) {
        await route.fulfill({ path: join(arte, nombre) });
      } else {
        await route.continue();
      }
    });
  }
  await page.route('https://pokeapi.co/api/v2/**', async (route) => {
    const path = new URL(route.request().url()).pathname.split('/').filter(Boolean).slice(2).join('/');
    if (fallar && path === 'generation/1') {
      await route.fulfill({ status: 403, json: {} });
      return;
    }
    const dato = routes[path];
    await route.fulfill({ status: dato ? 200 : 404, json: typeof dato === 'string' ? routes[dato] : dato ?? {} });
  });
  return () => { fallar = false; };
}

async function inicio(page: Page) {
  await page.goto('/');
  await expect(page.locator('ion-tab-button')).toHaveCount(5);
}

test('busca, filtra, abre la ficha y compara efectividades', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  const bulb = page.getByRole('button', { name: /bulbasaur/i });
  await expect(bulb).toBeVisible();
  await expect(bulb).toContainText('Planta');
  const buscar = page.getByPlaceholder('Buscar por nombre o número');
  await buscar.fill('#025');
  await expect(page.getByRole('button', { name: /pikachu/i })).toBeVisible();
  await expect(bulb).toHaveCount(0);
  await buscar.fill('');
  await bulb.click();
  const detalle = page.locator('ion-modal');
  await expect(detalle.getByText('Total de estadísticas base')).toBeVisible();
  await expect(detalle.getByText('Espesura')).toBeVisible();
  await detalle.getByText('Evolución', { exact: true }).click();
  await expect(detalle.getByRole('button', { name: 'Ivysaur' })).toBeVisible();
  if (process.env['CAPTURAS_ULTIMATE']) await page.screenshot({ path: 'docs/capturas-ultimate/detalle.png' });
  await detalle.getByRole('button', { name: 'Cerrar' }).click();
  await page.locator('ion-segment-button[value=tipos]').click();
  await page.locator('app-explorador-tipos').getByRole('button', { name: /fuego/i }).click();
  await expect(page.getByRole('row', { name: /planta/i })).toContainText('×2');
  if (process.env['CAPTURAS_ULTIMATE']) await page.screenshot({ path: 'docs/capturas-ultimate/tipos.png' });
  await page.getByRole('button', { name: 'Ver Pokémon de este tipo' }).click();
  await expect(page.getByRole('button', { name: /charmander/i })).toBeVisible();
  await expect(bulb).toHaveCount(0);
  await page.locator('ion-segment-button').filter({ hasText: /^Gen II$/ }).click({ timeout: 4000 });
  await expect(page.getByText('No se encontraron Pokémon.')).toBeVisible();
  await page.locator('ion-tab-button[tab=tab2]').click();
  await expect(page.getByText('Mis equipos')).toBeVisible();
  await page.locator('ion-tab-button[tab=more]').click();
  await page.getByRole('link', { name: 'Trivia', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Comenzar' })).toBeVisible();
});

test('recupera la Pokédex y persiste un cambio de idioma', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  const restaurar = await interceptar(page, true);
  await inicio(page);
  await expect(page.getByText('No se pudieron cargar los Pokémon.', { exact: false })).toBeVisible();
  restaurar();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('button', { name: /bulbasaur/i })).toBeVisible();
  if (process.env['CAPTURAS_ULTIMATE']) {
    await expect(page.getByRole('button', { name: /bulbasaur/i })).toContainText('Planta');
    await page.locator('button.tarjeta img').evaluateAll((imgs) => Promise.all(imgs.map((img) => (img as HTMLImageElement).decode().catch(() => undefined))));
    await page.screenshot({ path: 'docs/capturas-ultimate/pokedex.png' });
  }
  await page.getByRole('button', { name: 'Idioma / Language' }).click();
  await page.getByRole('radio', { name: 'English' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByPlaceholder('Search by name or number')).toBeVisible();
  await page.reload();
  await expect(page.getByPlaceholder('Search by name or number')).toBeVisible();
});

test('crea, importa, persiste y elimina un equipo', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/*.png', (route) => {
    if (!route.request().url().endsWith('/leftovers.png')) return route.fulfill({ status: 404 });
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf1sAAAAASUVORK5CYII=', 'base64');
    return route.fulfill({ contentType: 'image/png', body: png });
  });
  await inicio(page);
  await page.locator('ion-tab-button[tab=tab2]').click();
  await page.locator('ion-fab-button').click();
  await page.locator('ion-alert input').fill('Bosque');
  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  await page.getByText('Bosque', { exact: true }).click();
  await page.locator('ion-button:has(ion-icon[name=share-outline])').click();
  await page.getByRole('button', { name: 'Importar Showdown' }).click();
  await page.locator('ion-modal textarea').fill('Bulbasaur\nAbility: Overgrow\nLevel: 50\nModest Nature\nEVs: 252 SpA / 252 Spe\n- Tackle');
  await page.getByRole('button', { name: 'Importar Showdown' }).click();
  await page.getByRole('alertdialog', { name: '¿Reemplazar los integrantes del equipo?' }).getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.locator('app-editor-equipo').getByText('Bulbasaur', { exact: true })).toBeVisible();
  await page.locator('ion-button:has(ion-icon[name=share-outline])').click();
  const exportado = page.locator('ion-modal textarea');
  await expect(exportado).toHaveValue(/Bulbasaur\nAbility: Overgrow\nLevel: 50\nModest Nature\nEVs: 252 SpA \/ 252 Spe\n- Tackle/);
  await page.locator('ion-modal').getByRole('button', { name: 'Cerrar' }).click();
  await page.reload();
  await expect(page.locator('app-editor-equipo').getByText('Bulbasaur', { exact: true })).toBeVisible();
  if (process.env['CAPTURAS_ULTIMATE']) await page.screenshot({ path: 'docs/capturas-ultimate/equipo.png' });
  await page.locator('app-editor-equipo ion-select').first().click();
  await page.getByRole('radio', { name: 'Gen 9 · OU', exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await page.locator('app-editor-equipo').getByText('Bulbasaur', { exact: true }).click();
  await expect(page.getByText('Estadísticas finales')).toBeVisible();
  const editor = page.locator('app-editor-miembro');
  await editor.locator('ion-select.naturaleza').click();
  await expect(page.getByRole('radio', { name: 'Fuerte · Sin cambios', exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Firme · +Ataque / −Ataque especial', exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(editor.locator('ion-select.naturaleza')).toHaveJSProperty('value', 'adamant');
  const equipado = editor.getByRole('button', { name: /^Objeto equipado/ });
  const buscarObjeto = editor.getByPlaceholder('Buscar objeto en español o inglés');
  await equipado.click();
  await buscarObjeto.fill('Fósil Domo');
  await expect(editor.getByText('No hay objetos que coincidan.')).toBeVisible();
  await buscarObjeto.fill("King's Rock");
  const roca = editor.getByRole('button', { name: /Roca del Rey.*Prohibido por el formato/ });
  await roca.scrollIntoViewIfNeeded();
  await expect(roca.locator('ion-icon')).toBeVisible();
  await buscarObjeto.fill('Leftovers');
  const restos = editor.getByRole('button', { name: 'Restos', exact: true });
  await restos.scrollIntoViewIfNeeded();
  const sprite = restos.locator('img');
  await expect(sprite).toHaveAttribute('src', /sprites\/items\/leftovers\.png$/);
  await expect.poll(() => sprite.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await restos.click();
  await expect(equipado).toHaveAccessibleName(/Restos/);
  await editor.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.locator('ion-button:has(ion-icon[name=share-outline])').click();
  await expect(exportado).toHaveValue(/Bulbasaur @ Leftovers/);
  await expect(exportado).toHaveValue(/Adamant Nature/);
  await page.locator('ion-modal').getByRole('button', { name: 'Cerrar' }).click();
  await page.reload();
  await page.locator('app-editor-equipo').getByText('Bulbasaur', { exact: true }).click();
  await expect(equipado).toHaveAccessibleName(/Restos/);
  await equipado.click();
  await expect(editor.getByRole('button', { name: 'Restos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await buscarObjeto.fill('restos');
  await expect(editor.getByRole('button', { name: 'Restos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await editor.getByRole('button', { name: 'Sin objeto', exact: true }).click();
  await editor.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.locator('ion-button:has(ion-icon[name=share-outline])').click();
  await expect(exportado).toHaveValue(/^Bulbasaur\n/);
  await page.locator('ion-modal').getByRole('button', { name: 'Cerrar' }).click();
  await page.locator('ion-back-button').click();
  await page.locator('app-tab2 ion-item-sliding').evaluate((element) => {
    const sliding = element as HTMLElement & { open(side: string): Promise<void> };
    return sliding.open('end');
  });
  await page.locator('app-tab2 ion-item-option').click();
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page.getByText('Bosque', { exact: true })).toHaveCount(0);
});

test('juega una ronda perfecta y usa una ficha shiny', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  await page.evaluate(() => { Math.random = () => 0; });
  await page.locator('ion-tab-button[tab=more]').click();
  await page.getByRole('link', { name: 'Trivia', exact: true }).click();
  await page.getByRole('button', { name: 'Comenzar' }).click();
  for (let i = 1; i <= 10; i++) {
    await page.getByRole('button', { name: 'Girar la ruleta' }).click();
    await page.getByRole('button', { name: 'Charmander', exact: true }).click();
    await page.getByRole('button', { name: i === 10 ? 'Ver resultado' : 'Siguiente' }).click();
  }
  await expect(page.getByText('10/10', { exact: true })).toBeVisible();
  await expect(page.getByText(/fichas shiny( ganadas)?:\s*1/i).first()).toBeVisible();
  if (process.env['CAPTURAS_ULTIMATE']) await page.screenshot({ path: 'docs/capturas-ultimate/trivia.png' });
  await page.locator('ion-tab-button[tab=tab2]').click();
  await page.locator('ion-fab-button').click();
  await page.locator('ion-alert input').fill('Brillo');
  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  await page.getByText('Brillo', { exact: true }).click();
  await page.locator('ion-button:has(ion-icon[name=share-outline])').click();
  await page.getByRole('button', { name: 'Importar Showdown' }).click();
  await page.locator('ion-modal textarea').fill('Bulbasaur\nShiny: Yes\n- Tackle');
  await page.getByRole('button', { name: 'Importar Showdown' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.locator('app-editor-equipo ion-icon[name=sparkles]')).toBeVisible();
  await page.locator('ion-tab-button[tab=more]').click();
  await page.getByRole('link', { name: 'Trivia', exact: true }).click();
  await page.getByRole('button', { name: 'Jugar otra vez' }).click();
  await expect(page.locator('app-tab3 .fichas ion-badge')).toHaveText('0');
});

test('ajusta el catálogo al teléfono y recuerda el tema oscuro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  const bulb = page.getByRole('button', { name: /bulbasaur/i });
  await expect(bulb).toBeVisible();
  const caja = await bulb.boundingBox();
  expect(caja?.width).toBeLessThan(195);
  await page.locator('ion-select.tema').click({ timeout: 4000 });
  await page.getByRole('radio', { name: 'Oscuro' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await expect(bulb).toBeVisible();
  if (process.env['CAPTURAS_ULTIMATE']) await page.screenshot({ path: 'docs/capturas-ultimate/movil.png' });
});

test('calcula daño y juega un turno real en Battle Lab', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  await page.locator('ion-tab-button[tab=tools]').click();
  const especies = page.getByLabel('Pokémon o forma (nombre Showdown)', { exact: true });
  await especies.nth(0).fill('Pikachu');
  await especies.nth(1).fill('Blastoise');
  await page.getByLabel('Movimientos separados por comas (máx. 4)').fill('Thunderbolt');
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await expect(page.getByText('108–128 / 299 PS')).toBeVisible();
  if (process.env['CAPTURAS_V2']) await page.screenshot({ path: 'docs/capturas-v2/calculadora.png' });
  await page.locator('ion-tab-button[tab=battle]').click();
  const equipos = page.getByLabel('Equipo en formato Showdown');
  await equipos.nth(0).fill('Pikachu\nAbility: Static\n- Thunderbolt');
  await equipos.nth(1).fill('Blastoise\nAbility: Torrent\n- Tackle');
  await page.getByRole('button', { name: 'Iniciar combate' }).click();
  await page.getByRole('button', { name: /^Thunderbolt · \d+/ }).click({ timeout: 20_000 });
  await expect(page.getByText(/Pikachu usó Thunderbolt/)).toBeVisible();
  if (process.env['CAPTURAS_V2']) await page.screenshot({ path: 'docs/capturas-v2/battle-lab.png' });
  await page.getByRole('button', { name: 'Rendirse' }).click();
  await expect(page.getByRole('heading', { name: 'Derrota' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a preparar' }).click();
  await page.getByText('Historial de combates', { exact: true }).click();
  await page.getByRole('button', { name: /^gen9customgame/ }).click();
  await expect(page.getByRole('heading', { name: /Repetición/ })).toBeVisible();
  await page.locator('details summary').filter({ hasText: 'Simular CPU contra CPU' }).click();
  await page.getByLabel('Cantidad de combates').fill('1');
  await page.getByRole('button', { name: 'Simular CPU contra CPU' }).click();
  await expect(page.getByText('1/1', { exact: true })).toBeVisible();
});

test('el catálogo reutiliza el índice de IndexedDB al perder la red de datos', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  await expect(page.getByRole('button', { name: /bulbasaur/i })).toBeVisible();
  await page.waitForFunction(() => new Promise<boolean>((resolve) => {
    const open = indexedDB.open('pokedex-cache', 1);
    open.onsuccess = () => {
      const db = open.result;
      const req = db.transaction('respuestas').objectStore('respuestas').get('https://pokeapi.co/api/v2/generation/1');
      req.onsuccess = () => { db.close(); resolve(Boolean(req.result)); };
      req.onerror = () => { db.close(); resolve(false); };
    };
    open.onerror = () => resolve(false);
  }));
  await page.route('https://pokeapi.co/api/v2/**', (route) => route.abort('internetdisconnected'));
  await page.reload();
  await expect(page.getByRole('button', { name: /bulbasaur/i })).toBeVisible();
});

test('exporta un respaldo verificable y restaura el perfil elegido', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await inicio(page);
  await page.locator('ion-tab-button[tab=more]').click();
  await page.getByRole('link', { name: 'Perfil del entrenador' }).click();
  await page.getByLabel('Nombre del entrenador').fill('Mateo');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Perfil guardado.')).toBeVisible();
  await page.goto('/tabs/settings');
  const descargando = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar JSON' }).click();
  const respaldo = await descargando;
  const archivo = await respaldo.path();
  await page.goto('/tabs/trainer');
  await expect(page.getByLabel('Nombre del entrenador')).toHaveValue('Mateo');
  await page.getByLabel('Nombre del entrenador').fill('Otro');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.goto('/tabs/settings');
  await page.getByLabel('Elegir respaldo').setInputFiles(archivo);
  await expect(page.getByRole('button', { name: 'Restaurar', exact: true })).toBeDisabled();
  await page.getByRole('checkbox', { name: /Confirmo el reemplazo/ }).check();
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(page.getByText('Respaldo restaurado.')).toBeVisible();
  await page.goto('/tabs/trainer');
  await expect(page.getByLabel('Nombre del entrenador')).toHaveValue('Mateo');
});

test('consulta PokéAPI real desde la enciclopedia', async ({ page }) => {
  test.skip(!process.env['POKEAPI_LIVE'], 'Integración con PokéAPI real bajo demanda');
  const endpoint = 'https://pokeapi.co/api/v2/move/thunderbolt';
  if (process.env['HTTPS_PROXY']) {
    // Chromium del entorno no hereda el proxy de la shell. El cuerpo procede de PokéAPI en cada ejecución.
    await page.route(endpoint, async (route) => {
      const { stdout } = await promisify(execFile)('curl', ['--fail', '--silent', '--show-error', '--max-time', '15', endpoint]);
      await route.fulfill({ status: 200, contentType: 'application/json', body: stdout });
    });
  }
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await page.goto('/tabs/encyclopedia');
  const respuesta = page.waitForResponse((r) => r.url() === endpoint, { timeout: 20_000 });
  await page.getByLabel('Nombre inglés o ID de PokéAPI').fill('thunderbolt');
  await page.getByRole('button', { name: 'Buscar por nombre' }).click();
  expect((await respuesta).ok()).toBe(true);
  await expect(page.getByRole('heading', { name: 'Rayo', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Potencia 90/)).toBeVisible();
  if (process.env['CAPTURAS_V2']) await page.screenshot({ path: 'docs/capturas-v2/enciclopedia.png' });
});

test('dos navegadores completan un turno de sala y retoman tras recargar', async ({ browser }) => {
  const a = await browser.newContext();
  const b = await browser.newContext();
  try {
    await a.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
    await b.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
    const primero = await a.newPage();
    const segundo = await b.newPage();
    await primero.goto('/tabs/rooms');
    await primero.getByLabel('Equipo en formato Showdown').fill('Pikachu\nAbility: Static\n- Thunderbolt');
    await primero.getByRole('button', { name: 'Crear sala' }).click();
    const codigo = primero.locator('h1 code');
    await expect(codigo).toHaveText(/^[0-9A-F]{8}$/);
    await segundo.goto('/tabs/rooms');
    await segundo.getByLabel('Código de sala').fill(await codigo.innerText());
    await segundo.getByLabel('Equipo en formato Showdown').fill('Blastoise\nAbility: Torrent\n- Tackle');
    await segundo.getByRole('button', { name: 'Unirse a una sala' }).click();
    await primero.getByRole('combobox', { name: 'Pikachu' }).selectOption('move 1');
    await segundo.getByRole('combobox', { name: 'Blastoise' }).selectOption('move 1');
    await primero.getByRole('button', { name: 'Confirmar turno' }).click();
    await expect(primero.getByText('Esperando la acción del rival.')).toBeVisible();
    await segundo.getByRole('button', { name: 'Confirmar turno' }).click();
    await expect(primero.getByText('Turno 2', { exact: true })).toBeVisible();
    if (process.env['CAPTURAS_CONTINUACION']) await primero.screenshot({ path: 'docs/capturas-v2/sala-privada.png' });
    await primero.reload();
    await expect(primero.getByText('Turno 2', { exact: true })).toBeVisible();
    await segundo.getByRole('button', { name: 'Rendirse' }).click();
    await expect(primero.getByRole('status').filter({ hasText: 'Victoria' })).toBeVisible();
    await primero.reload();
    await expect(primero.getByRole('status').filter({ hasText: 'Victoria' })).toBeVisible();
    const cerrar = 'Cerrar sesión local de la sala';
    await primero.getByRole('button', { name: cerrar }).click();
    await segundo.getByRole('button', { name: cerrar }).click();
    const historial = 'Resultados de salas privadas';
    const ganado = primero.getByRole('region', { name: historial }).getByRole('listitem');
    const perdido = segundo.getByRole('region', { name: historial }).getByRole('listitem');
    await expect(ganado).toHaveText([/Victoria · gen9customgame/]);
    await expect(perdido).toHaveText([/Derrota · gen9customgame/]);
  } finally {
    await a.close();
    await b.close();
  }
});

test('descarga una generación y consulta su ficha con la red de datos bloqueada', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.route('https://pokeapi.co/api/v2/pokemon-species/chikorita', (route) => route.fulfill({
    json: {
      evolution_chain: { url: 'https://pokeapi.co/api/v2/evolution-chain/79/' },
      flavor_text_entries: [], gender_rate: 1,
      generation: { name: 'generation-ii' }, varieties: [],
    },
  }));
  await page.route('https://pokeapi.co/api/v2/evolution-chain/79', (route) => route.fulfill({
    json: { chain: {
      species: { name: 'chikorita', url: 'https://pokeapi.co/api/v2/pokemon-species/152/' },
      evolves_to: [{ species: { name: 'bayleef', url: 'https://pokeapi.co/api/v2/pokemon-species/153/' }, evolves_to: [] }],
    } },
  }));
  const sprites = 'https://raw.githubusercontent.com/PokeAPI/sprites/**/official-artwork/**';
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf1sAAAAASUVORK5CYII=', 'base64');
  await page.route(sprites, (route) => route.fulfill({
    contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: png,
  }));
  await page.goto('/tabs/settings');
  await page.getByRole('combobox', { name: 'Generación' }).selectOption({ label: 'Gen 2' });
  await page.getByRole('checkbox', { name: 'Incluir ilustraciones normales y shiny disponibles' }).check();
  await page.getByRole('button', { name: 'Descargar o actualizar generación' }).click();
  await expect(page.getByText('Generación disponible sin red de datos.')).toBeVisible();
  await expect(page.getByText(/2 ilustraciones/)).toBeVisible();
  await page.route(sprites, (route) => route.fulfill({ status: 503 }));
  await page.getByRole('button', { name: 'Descargar o actualizar generación' }).click();
  await expect(page.getByText('No se pudo completar la descarga. La versión anterior sigue disponible.')).toBeVisible();
  if (process.env['CAPTURAS_CONTINUACION']) await page.screenshot({ path: 'docs/capturas-v2/descargas.png' });
  await page.getByRole('button', { name: 'Limpiar caché' }).click();
  await expect(page.getByText('Caché eliminada.')).toBeVisible();
  await page.route('https://pokeapi.co/api/v2/**', (route) => route.abort('internetdisconnected'));
  await page.route(sprites, (route) => route.abort('internetdisconnected'));
  await page.goto('/tabs/tab1');
  await page.locator('ion-segment-button').filter({ hasText: /^Gen II$/ }).click();
  const tarjeta = page.getByRole('button', { name: /chikorita/i });
  await expect(tarjeta.locator('img')).toHaveAttribute('src', /^blob:/);
  await tarjeta.click();
  const retrato = page.locator('ion-modal img[alt="chikorita"]');
  await expect(retrato).toHaveAttribute('src', /^blob:/);
  const normal = await retrato.getAttribute('src');
  await page.getByRole('button', { name: /shiny/i }).click();
  await expect(retrato).toHaveAttribute('src', /^blob:/);
  await expect(retrato).not.toHaveAttribute('src', normal!);
  await expect.poll(() => retrato.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await expect(page.getByText(/Total de estadísticas base/)).toBeVisible();
  await page.getByText('Evolución', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bayleef' })).toBeVisible();
  await page.goto('/tabs/tab3');
  await page.evaluate(() => { Math.random = () => 0; });
  await page.getByRole('checkbox', { name: 'Jugar con generaciones descargadas' }).check();
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click();
  await page.getByRole('button', { name: /Girar/ }).click();
  await expect(page.getByRole('heading', { name: /Chikorita/i })).toBeVisible();
  await page.goto('/tabs/settings');
  await page.getByRole('button', { name: 'Eliminar descarga Gen 2' }).click();
  await expect(page.getByText('Descarga eliminada.')).toBeVisible();
});

test('previsualiza, añade y deduplica una colección Showdown', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.goto('/tabs/collection');
  await page.getByLabel('Texto Showdown').fill('=== [gen9ou] Jardín ===\n\nBulbasaur\n- Tackle\n\n=== [gen9uu] Brasa ===\n\nCharmander\n- Scratch');
  const preview = page.getByRole('button', { name: 'Vista previa' });
  await preview.click();
  await expect(page.getByText('Jardín · 1 Pokémon · gen9ou')).toBeVisible();
  await expect(page.getByText('Brasa · 1 Pokémon · gen9uu')).toBeVisible();
  await page.getByRole('button', { name: 'Añadir equipos' }).click();
  await expect(page.getByRole('status')).toHaveText('Equipos añadidos · 2');
  await preview.click();
  await page.getByRole('button', { name: 'Añadir equipos' }).click();
  await expect(page.getByRole('status')).toHaveText('Equipos añadidos · 0');
  await page.locator('ion-tab-button[tab=tab2]').click();
  await page.getByLabel('Buscar por nombre').fill('jardin');
  await expect(page.getByRole('heading', { name: 'Jardín', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Brasa', exact: true })).toHaveCount(0);
});

test('el shell web de producción reabre sin red', async ({ page, context }) => {
  test.skip(!process.env['TEST_PWA'], 'Necesita npm run build antes de ejecutar');
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await page.goto('http://127.0.0.1:8110/tabs/more');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Perfil del entrenador' })).toBeVisible();
  await page.getByRole('link', { name: 'Perfil del entrenador' }).click();
  await expect(page.getByLabel('Nombre del entrenador')).toBeVisible();
  await page.evaluate(() => {
    if (!navigator.serviceWorker.controller) throw new Error('No hay service worker activo');
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel('Nombre del entrenador')).toBeVisible();
});

test('intercambia un equipo por QR y genera la ficha de imagen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.goto('/tabs/collection');
  await page.getByLabel('Texto Showdown').fill('=== [gen9ou] Equipo QR ===\n\nBulbasaur\n- Tackle');
  await page.getByRole('button', { name: 'Vista previa' }).click();
  await page.getByRole('button', { name: 'Añadir equipos' }).click();
  await page.getByRole('combobox', { name: 'Equipos' }).selectOption({ label: 'Equipo QR' });
  const esperandoQr = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar QR' }).click();
  const qr = await esperandoQr;
  expect(qr.suggestedFilename()).toBe('pokedex-equipo-qr.png');
  await page.getByLabel('Leer QR desde imagen').setInputFiles({
    name: 'equipo.png', mimeType: 'image/png', buffer: await import('node:fs/promises').then((fs) => qr.path().then((ruta) => fs.readFile(ruta))),
  });
  await expect(page.getByText('Equipo QR · 1 Pokémon · gen9ou')).toBeVisible();
  const esperandoImagen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar imagen del equipo' }).click();
  expect((await esperandoImagen).suggestedFilename()).toBe('pokedex-equipo.png');
});

test('la búsqueda global abre una ficha y guarda el historial', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.goto('/tabs/search');
  await page.getByRole('searchbox', { name: 'Buscar en Pokédex Ultimate' }).fill('bulba');
  await page.getByRole('link', { name: 'Bulbasaur', exact: true }).click();
  await expect(page.getByText(/Total de estadísticas base/)).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.goto('/tabs/search');
  await expect(page.getByRole('heading', { name: 'Consultas recientes' })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar bulbasaur', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Consultas recientes' })).toHaveCount(0);
});

test('genera un monotipo con semilla y valida un equipo para OU', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.goto('/tabs/battle');
  await page.getByText('Generador de equipos', { exact: true }).click();
  await page.getByLabel('Modalidad de generación').selectOption('mono');
  await page.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('water');
  await page.getByLabel(/Semilla de cuatro enteros/).fill('1,2,3,4');
  const equipo = page.getByLabel('Equipo en formato Showdown').first();
  await page.getByRole('button', { name: 'Generar equipo', exact: true }).first().click();
  await expect(equipo).toHaveValue(/Ability:/, { timeout: 20_000 });
  const monotipo = await equipo.inputValue();
  expect(monotipo.match(/^Ability:/gm)).toHaveLength(6);
  await expect(page.getByRole('button', { name: 'Guardar en Mis equipos' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Formato', exact: true }).selectOption('gen9ou');
  await expect(page.getByLabel('Modalidad de generación')).toHaveValue('format');
  await page.getByRole('button', { name: 'Generar equipo', exact: true }).first().click();
  await expect(equipo).not.toHaveValue(monotipo, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Comprobar legalidad' }).click();
  await expect(page.getByText('El equipo cumple el formato seleccionado.')).toBeVisible();
});

test('carga un movimiento frecuente como escenario editable de amenazas', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  const endpoint = 'https://raw.githubusercontent.com/pkmn/smogon/main/data/stats/gen9ou.json';
  await page.route(endpoint, async (route) => {
    if (process.env['META_LIVE']) {
      const { stdout } = await promisify(execFile)('curl', ['--fail', '--silent', '--show-error', '--max-time', '12', endpoint],
        { maxBuffer: 10 * 1024 * 1024 });
      await route.fulfill({ status: 200, contentType: 'application/json', body: stdout });
    } else {
      await route.fulfill({ json: { battles: 200, pokemon: {
        'Great Tusk': { usage: { weighted: 0.3049 }, moves: { 'Headlong Rush': 0.7 } },
      } } });
    }
  });
  await page.goto('/tabs/tools?modo=threat');
  await page.getByText('Amenazas potenciales por formato', { exact: true }).click();
  await page.getByRole('button', { name: 'Consultar estadísticas de uso' }).click();
  await expect(page.getByRole('link', { name: 'Smogon / pkmn' })).toHaveAttribute('href', endpoint);
  const primero = page.locator('details > summary').filter({ hasText: /^Great Tusk · / });
  await primero.click();
  const movimiento = page.getByRole('button', { name: /^Headlong Rush ·/ });
  await movimiento.click();
  await expect(page.getByLabel('Pokémon o forma (nombre Showdown)', { exact: true })).toHaveValue('Great Tusk');
  await expect(page.getByLabel('Movimientos separados por comas (máx. 4)')).toHaveValue('Headlong Rush');
});

test('guarda un equipo monotipo generado y lo encuentra en el constructor', async ({ page }) => {
  test.skip(!process.env['POKEAPI_LIVE'], 'Validación de sets históricos y formas con PokéAPI real bajo demanda');
  test.setTimeout(70_000);
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await page.route('https://pokeapi.co/api/v2/**', async (route) => {
    const { stdout } = await promisify(execFile)('curl',
      ['--fail', '--silent', '--show-error', '--max-time', '12', route.request().url()],
      { maxBuffer: 8 * 1024 * 1024 });
    await route.fulfill({ status: 200, contentType: 'application/json', body: stdout });
  });
  await page.goto('/tabs/battle');
  await page.getByText('Generador de equipos', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Modalidad de generación' }).selectOption('mono');
  await page.getByLabel(/Semilla de cuatro enteros/).fill('1,2,3,4');
  await page.getByRole('button', { name: 'Generar equipo', exact: true }).first().click();
  await page.getByRole('button', { name: 'Guardar en Mis equipos' }).click({ timeout: 20_000 });
  await expect(page.getByText('Equipo añadido a Mis equipos.')).toBeVisible({ timeout: 40_000 });
  await page.locator('ion-tab-button[tab=tab2]').click();
  await expect(page.getByRole('heading', { name: 'Generado · Monotipo' })).toBeVisible();
});

test('recorre un catálogo largo sin acumular tarjetas en el DOM', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('pokedex-idioma', 'es'));
  await interceptar(page);
  await page.route('https://pokeapi.co/api/v2/generation/1', (route) => route.fulfill({
    json: { pokemon_species: Array.from({ length: 180 }, (_, indice) => ({
      name: `ejemplo-${indice + 1}`, url: `https://pokeapi.co/api/v2/pokemon-species/${indice + 1}/`,
    })) },
  }));
  await page.goto('/tabs/tab1');
  const tarjetas = page.locator('button[data-posicion]');
  await expect(tarjetas.first()).toHaveAttribute('data-posicion', '0');
  const contenido = page.locator('app-tab1 ion-content');
  for (let ciclo = 0; ciclo < 5; ciclo++) {
    const anterior = Number(await tarjetas.first().getAttribute('data-posicion'));
    await contenido.evaluate(async (ion) => {
      const scroll = await (ion as HTMLElement & { getScrollElement(): Promise<HTMLElement> }).getScrollElement();
      scroll.scrollTop = scroll.scrollHeight;
    });
    await expect.poll(async () => Number(await tarjetas.first().getAttribute('data-posicion'))).toBeGreaterThan(anterior);
    expect(await tarjetas.count()).toBeLessThanOrEqual(24);
  }
  await expect.poll(async () => Number(await tarjetas.last().getAttribute('data-posicion'))).toBeGreaterThan(100);
  const posicion = Number(await tarjetas.last().getAttribute('data-posicion'));
  const ultimo = page.locator(`button[data-posicion="${posicion}"]`);
  const siguiente = posicion + 1;
  if (siguiente < 180) {
    await ultimo.evaluate((boton) => boton.focus({ preventScroll: true }));
    await expect(ultimo).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator(`button[data-posicion="${siguiente}"]`)).toBeFocused();
  }
  await page.getByPlaceholder('Buscar por nombre o número').fill('#1');
  await expect(tarjetas).toHaveCount(1);
  await expect(tarjetas.first()).toHaveAttribute('data-posicion', '0');
});
