import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {
    setup, teardown, newPage, query, openLobby, createProject, waitForEditor,
    dragBlockToScripts, saveAndGoHome, savedScripts
} from './helpers.mjs';

before(setup);
after(teardown);

test('crear un proyecto, programar, guardar y reabrir', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        assert.equal(await page.locator('.projectthumb').count(), 1, 'el lobby empieza solo con "nuevo proyecto"');

        await createProject(page);
        await dragBlockToScripts(page, 0);
        await saveAndGoHome(page);

        // El proyecto aparece en el lobby con su miniatura
        assert.equal(await page.locator('.projectthumb').count(), 2);
        const scripts = await savedScripts(page);
        assert.equal(scripts.length, 1, 'se guardo un programa');
        assert.equal(scripts[0][0][0], 'forward', 'el programa empieza con "mover a la derecha"');

        // Sigue ahi despues de cerrar y volver a abrir la app
        await page.goto('/home.html');
        await page.waitForSelector('#newproject');
        await page.locator('.projectthumb').nth(1).locator('.aproject').click();
        await waitForEditor(page);
        assert.equal(await page.evaluate(() => window.ScratchJr.getBlocks().length), 1,
            'el bloque guardado se ve en el area de programacion');

        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('tocar un bloque mueve al personaje', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await dragBlockToScripts(page, 0);
        const before = await page.evaluate(() => window.ScratchJr.getSprite().xcoor);
        const scripts = await page.locator('#scripts').boundingBox();
        await page.mouse.click(scripts.x + 220, scripts.y + 60);
        await page.waitForFunction((x) => window.ScratchJr.getSprite().xcoor > x, before);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('el lobby muestra los textos en espanol', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        assert.equal((await page.textContent('#tabheader')).trim(), 'Mis proyectos');
        const projects = await query(page, 'select id from projects');
        assert.equal(projects.length, 0);
    } finally {
        await page.close();
    }
});
