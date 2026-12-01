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
  await expect(page.locator('ion-tab-button')).toHaveCount(3);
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
  await page.locator('ion-tab-button[tab=tab3]').click();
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
  await page.locator('app-editor-equipo').getByText('Bulbasaur', { exact: true }).click();
  await expect(page.getByText('Estadísticas finales')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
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
  await page.locator('ion-tab-button[tab=tab3]').click();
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
  await page.locator('ion-tab-button[tab=tab3]').click();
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
