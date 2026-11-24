// Barra superior de CreativosJr en el editor: todos los botones a la vista.

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {setup, teardown, newPage, openLobby, createProject, saveAndGoHome, query} from './helpers.mjs';

before(setup);
after(teardown);

const inBar = (page, id) => page.evaluate((i) => document.getElementById(i).parentNode.id === 'cjr-topbar', id);

test('la barra tiene los botones del editor y vuelven a ella despues de pantalla completa', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        for (const id of ['flip', 'go', 'cjr-stop', 'full', 'grid', 'setbkg', 'addtext', 'resetall', 'cjr-save']) {
            assert.ok(await inBar(page, id), id + ' esta en la barra');
            assert.ok(await page.locator('#' + id).isVisible(), id + ' se ve');
        }
        assert.equal(await page.getAttribute('#cjr-stop', 'title'), 'Detener');
        // La ficha amarilla del proyecto ya no aparece
        assert.equal(await page.locator('#projectinfo').isVisible(), false);

        await page.click('#full');
        await page.waitForFunction(() => document.getElementById('stage').className.includes('fullscreen'));
        await page.click('#full');
        await page.waitForFunction(() => !document.getElementById('stage').className.includes('fullscreen'));
        assert.ok(await inBar(page, 'go'), 'la bandera volvio a la barra');
        assert.ok(await inBar(page, 'full'), 'pantalla completa volvio a la barra');

        // Las categorias marcan cual esta elegida (boton presionado)
        await page.locator('#selectors > div').nth(3).click();
        assert.equal(await page.locator('#selectors > div.selected').count(), 1);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('el nombre del proyecto se edita en la barra y se guarda', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        const field = page.locator('#cjr-topbar .pnamefield');
        await page.waitForFunction(() => document.querySelector('#cjr-topbar .pnamefield').value !== '');
        assert.equal(await field.inputValue(), 'Proyecto 1');
        await field.fill('La carrera');
        await field.press('Enter');
        await saveAndGoHome(page);
        const projects = await query(page, 'select name from projects');
        assert.deepEqual(projects.map((p) => p.name), ['La carrera']);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
