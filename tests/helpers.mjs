// Utilidades compartidas por las pruebas: servidor local, navegador y
// atajos para recorrer la app como lo haria un nino.

import {chromium} from 'playwright-core';
import {startServer} from '../scripts/static-server.mjs';

// Se usa un navegador ya instalado (Edge viene con Windows). Para usar
// Chrome: BROWSER_CHANNEL=chrome npm test
const channel = process.env.BROWSER_CHANNEL || 'msedge';

let server = null;
let browser = null;

export async function setup () {
    server = await startServer(0);
    browser = await chromium.launch({
        channel,
        headless: !process.env.HEADED,
        args: [
            // Microfono y camara simulados, sin dialogo de permiso
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--autoplay-policy=no-user-gesture-required'
        ]
    });
}

export async function teardown () {
    if (browser) {
        await browser.close();
    }
    if (server) {
        await new Promise((resolve) => server.server.close(resolve));
    }
}

// Cada prueba recibe un navegador "limpio": sin proyectos guardados.
export async function newPage (options = {}) {
    const context = await browser.newContext(Object.assign({
        viewport: {width: 1024, height: 768},
        locale: 'es-ES',
        baseURL: server.url
    }, options));
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    page.on('response', (response) => {
        if (response.status() >= 400) {
            page.errors.push(response.status() + ' ' + response.url());
        }
    });
    page.close = () => context.close();
    return page;
}

export const url = (path) => server.url + path;

// Llama al puente nativo igual que lo hace el nucleo.
export function tablet (page, method, ...params) {
    return page.evaluate(([m, p]) => window.iOS.call(m, ...p), [method, params]);
}

export async function query (page, stmt, values = []) {
    return JSON.parse(await tablet(page, 'database_query', JSON.stringify({stmt, values})));
}

export async function openLobby (page) {
    await page.goto('/index.html');
    await page.click('#startcode.show');
    await page.waitForURL('**/home.html*');
    await page.waitForSelector('#newproject');
}

export async function createProject (page) {
    await page.click('#newproject');
    await waitForEditor(page);
}

export async function waitForEditor (page) {
    await page.waitForURL('**/editor.html*');
    await page.waitForSelector('#palette > div');
    // El editor termina de cargar cuando el personaje ya esta en el escenario
    await page.waitForFunction(() => {
        const sprite = window.ScratchJr && window.ScratchJr.getSprite && window.ScratchJr.getSprite();
        return !!(sprite && sprite.div && sprite.div.style.visibility !== 'hidden');
    });
    // Al terminar de cargar, el nucleo vuelve a dibujar la paleta 100 ms despues
    await page.waitForTimeout(400);
}

// Arrastra con el mouse el bloque numero `index` de la paleta al area de programacion.
export async function dragBlockToScripts (page, index = 0) {
    const blockLocator = page.locator('#palette > div').nth(index);
    await blockLocator.waitFor({state: 'visible'});
    await page.locator('#scripts').waitFor({state: 'visible'});
    const block = await blockLocator.boundingBox();
    const scripts = await page.locator('#scripts').boundingBox();
    await page.mouse.move(block.x + block.width / 2, block.y + block.height / 2);
    await page.mouse.down();
    await page.mouse.move(scripts.x + 220, scripts.y + 60, {steps: 12});
    await page.mouse.up();
}

export async function saveAndGoHome (page) {
    await page.click('#flip');
    await page.waitForURL('**/home.html*');
    await page.waitForSelector('#newproject');
}

// Devuelve los programas (listas de bloques) del primer personaje del proyecto.
export async function savedScripts (page, projectId = 1) {
    const rows = await query(page, 'select json from projects where id = ?', [projectId]);
    const project = JSON.parse(rows[0].json);
    const firstPage = project[project.pages[0]];
    const sprite = firstPage[firstPage.sprites[0]];
    return sprite.scripts;
}
