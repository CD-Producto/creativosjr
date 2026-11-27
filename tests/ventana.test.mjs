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
        // Se adapta sin recargar (asi no se corta el video de entrada)
        let reloaded = false;
        page.on('load', () => {
            reloaded = true;
        });
        await page.setViewportSize({width: 1366, height: 600});
        await page.waitForFunction(() => window.scaleMultiplier === 600 / 768);
        assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--u')),
            (600 / 768) + 'px');
        await page.waitForTimeout(800);
        assert.equal(reloaded, false);
        await page.waitForSelector('#newproject');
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

// Rectangulo que ocupa un elemento en la ventana.
const box = (page, selector) => page.evaluate((s) => {
    const b = document.querySelector(s).getBoundingClientRect();
    return {left: b.left, top: b.top, right: b.right, bottom: b.bottom};
}, selector);

test('en una ventana angosta todo se encoge junto: nada se superpone ni se sale', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await dragBlockToScripts(page, 0);

        const reloaded = page.waitForEvent('load');
        await page.setViewportSize({width: 620, height: 700});
        await reloaded;
        await waitForEditor(page);

        // Mas angosta que 4:3: la escala la marca el ancho, no el alto
        assert.equal(await scale(page), 620 / 1024);
        assert.equal(await page.evaluate(() => window.ScratchJr.getBlocks().length), 1);

        const stage = await box(page, '#stage');
        const sprites = await box(page, '#library');
        const pages = await box(page, '#pages');
        assert.ok(sprites.right <= stage.left, 'la lista de personajes no tapa el escenario');
        assert.ok(pages.left >= stage.right, 'la lista de paginas no tapa el escenario');
        assert.ok(pages.right <= 620, 'la lista de paginas cabe en la ventana');

        // Los bloques siguen dentro de su barra, en una sola fila
        const palette = await box(page, '#palette');
        const blocks = await page.evaluate(() => Array.from(document.querySelectorAll('#palette > div'), (el) => {
            const b = el.getBoundingClientRect();
            return {left: b.left, top: b.top, right: b.right, bottom: b.bottom};
        }));
        assert.ok(blocks.length >= 8);
        for (const b of blocks) {
            assert.ok(b.left >= palette.left && b.right <= palette.right &&
                b.top >= palette.top - 1 && b.bottom <= palette.bottom + 1, 'cada bloque queda dentro de la barra');
        }

        // La miniatura del personaje cabe en su casilla (antes media siempre 64px)
        const thumb = await box(page, '.spritethumb');
        const picture = await box(page, '.spritethumb .thumbcanvas');
        assert.ok(picture.bottom <= thumb.bottom + 1, 'la miniatura no se sale de su casilla');

        // Sin barras de desplazamiento en la pagina
        const overflow = await page.evaluate(() => ({
            x: document.documentElement.scrollWidth - window.innerWidth,
            y: document.documentElement.scrollHeight - window.innerHeight
        }));
        assert.deepEqual(overflow, {x: 0, y: 0});

        // El telon de carga, oculto durante la recarga, vuelve a estar disponible
        await page.waitForFunction(() => getComputedStyle(document.getElementById('modaldialog')).opacity !== '0' ||
            document.getElementById('modaldialog').style.display === 'none');
        await page.waitForTimeout(400);
        assert.equal(await page.evaluate(() => Array.from(document.querySelectorAll('style'))
            .some((s) => s.textContent.includes('#backdrop, #modaldialog'))), false);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('la app abre directo en Mis proyectos', async () => {
    const page = await newPage();
    try {
        await page.goto('/index.html');
        await page.waitForURL('**/home.html*');
        await page.waitForSelector('#newproject');
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
