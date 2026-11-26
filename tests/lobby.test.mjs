// "Mis proyectos" de CreativosJr: botones visibles en cada proyecto.

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {setup, teardown, newPage, openLobby, createProject, dragBlockToScripts, saveAndGoHome, query}
    from './helpers.mjs';

before(setup);
after(teardown);

// Crea un proyecto con un bloque (un proyecto sin cambios no se guarda)
async function makeProject (page) {
    await createProject(page);
    await dragBlockToScripts(page);
    await saveAndGoHome(page);
    await page.waitForSelector('.projectthumb:not(#newproject) .cjr-actions');
}

const card = (page) => page.locator('.projectthumb:not(#newproject)').first();
const names = async (page) => (await query(page, 'select name from projects where deleted = ? order by id', ['NO']))
    .map((p) => p.name);

test('barra, saludo y tarjetas con sus cuatro botones', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        for (const id of ['cjr-lobbybar', 'cjr-open', 'cjr-language']) {
            assert.ok(await page.locator('#' + id).isVisible(), id);
        }
        assert.equal(await page.locator('#helptab, #booktab, #geartab').count(), 0, 'sin ayuda, guias ni ajustes');
        assert.match(await page.locator('.cjr-hello .bubble').textContent(), /Hola/);
        await makeProject(page);
        assert.equal(await card(page).locator('.cjr-btn').count(), 4);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('el idioma se elige en una ventana emergente', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        assert.equal(await page.textContent('#cjr-language'), 'Español');
        await page.click('#cjr-language');
        const options = page.locator('.cjr-language-list button');
        assert.deepEqual(await options.allTextContents(),
            ['Español', 'English', 'Italiano', 'Français', 'Português', 'Português BR']);
        assert.equal(await page.textContent('.cjr-language-list .selected'), 'Español');
        // Se cierra con la X
        await page.click('.cjr-close');
        await page.locator('.cjr-modal').waitFor({state: 'detached'});
        // Cambiar a ingles y volver a espanol
        await page.click('#cjr-language');
        await Promise.all([page.waitForNavigation(), options.nth(1).click()]);
        await page.waitForSelector('#cjr-open');
        assert.equal(await page.textContent('#cjr-open'), 'Open file');
        await page.click('#cjr-language');
        await Promise.all([page.waitForNavigation(), page.locator('.cjr-language-list button').nth(0).click()]);
        await page.waitForSelector('#cjr-open');
        assert.equal(await page.textContent('#cjr-open'), 'Abrir archivo');
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('acerca de: atribucion a ScratchJr y licencias', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await page.click('#cjr-about');
        assert.match(await page.textContent('.cjr-about-dialog blockquote'), /ScratchJr/);
        assert.equal(await page.locator('.cjr-about-dialog .cjr-link').count(), 12);
        // La licencia de ScratchJr esta incluida en la app
        const license = await page.evaluate(async () => (await fetch('legal/ScratchJr-LICENSE.txt')).text());
        assert.match(license, /Massachusetts Institute of Technology/);
        await page.keyboard.press('Escape');
        await page.locator('.cjr-modal').waitFor({state: 'detached'});
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('cambiar el nombre, duplicar y eliminar desde la tarjeta', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await makeProject(page);
        // Cambiar el nombre (con tilde)
        await card(page).locator('.rename').click();
        await page.locator('.cjr-rename').fill('Día de playa');
        await page.locator('.cjr-rename').press('Enter');
        await page.waitForTimeout(300);
        assert.deepEqual(await names(page), ['Día de playa']);
        assert.equal(await card(page).locator('h4').textContent(), 'Día de playa');
        // Duplicar
        await card(page).locator('.duplicate').click();
        await page.waitForFunction(() => document.querySelectorAll('.projectthumb:not(#newproject)').length === 2);
        assert.deepEqual(await names(page), ['Día de playa', 'Día de playa (copia)']);
        // Eliminar: pide confirmacion; cancelar no borra
        await card(page).locator('.delete').click();
        await page.click('.cjr-cancel');
        assert.equal(await page.locator('.projectthumb:not(#newproject)').count(), 2);
        await card(page).locator('.delete').click();
        await page.click('.cjr-delete');
        await page.waitForFunction(() => document.querySelectorAll('.projectthumb:not(#newproject)').length === 1);
        assert.equal((await names(page)).length, 1);
        // Los botones no abren el proyecto
        assert.match(page.url(), /home\.html/);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('descargar el proyecto como archivo desde la tarjeta', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await makeProject(page);
        const download = page.waitForEvent('download');
        await card(page).locator('.download').click();
        assert.match((await download).suggestedFilename(), /\.sjr$/);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
