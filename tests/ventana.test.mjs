import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {
    setup, teardown, newPage, openLobby, createProject, waitForEditor, dragBlockToScripts
} from './helpers.mjs';

before(setup);
after(teardown);

// La interfaz se dibuja en proporcion al alto de la ventana (768 = escala 1).
const scale = (page) => page.evaluate(() => window.scaleMultiplier);

test('al cambiar el tamano de la ventana el editor se adapta sin perder el trabajo', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await dragBlockToScripts(page, 0);
        assert.equal(await scale(page), 1);

        const reloaded = page.waitForEvent('load');
        await page.setViewportSize({width: 1600, height: 900});
        await reloaded;
        await waitForEditor(page);

        assert.equal(await scale(page), 900 / 768, 'la interfaz se recalculo para el alto nuevo');
        assert.equal(await page.evaluate(() => window.ScratchJr.getBlocks().length), 1,
            'el bloque que no se habia guardado sigue en el programa');
        const stage = await page.locator('#stage').boundingBox();
        assert.ok(stage.x + stage.width <= 1600 && stage.y + stage.height <= 900, 'el escenario cabe en la ventana');
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('el lobby tambien se adapta', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        const reloaded = page.waitForEvent('load');
        await page.setViewportSize({width: 1366, height: 600});
        await reloaded;
        await page.waitForSelector('#newproject');
        assert.equal(await scale(page), 600 / 768);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('no se recarga mientras el nino escribe', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        // Simula un campo de texto con el cursor dentro (por ejemplo, el nombre del proyecto)
        await page.evaluate(() => {
            const input = document.createElement('input');
            input.id = 'campo-de-prueba';
            document.body.appendChild(input);
            input.focus();
            window.sigueViva = true;
        });
        await page.setViewportSize({width: 1280, height: 720});
        await page.waitForTimeout(2500);
        assert.equal(await page.evaluate(() => window.sigueViva), true, 'la pagina no se recargo');

        // Al terminar de escribir, se adapta
        const reloaded = page.waitForEvent('load');
        await page.evaluate(() => document.getElementById('campo-de-prueba').blur());
        await reloaded;
        await waitForEditor(page);
        assert.equal(await scale(page), 720 / 768);
    } finally {
        await page.close();
    }
});
