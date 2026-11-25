// Pantalla tactil (tablets): el navegador de pruebas emula una tablet y todo
// se maneja con toques, sin mouse.

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {setup, teardown, newPage, waitForEditor, savedScripts} from './helpers.mjs';

before(setup);
after(teardown);

// Arrastra con un dedo desde un punto hasta otro.
async function touchDrag (page, from, to, steps = 12) {
    const session = await page.context().newCDPSession(page);
    const point = (x, y) => [{x: Math.round(x), y: Math.round(y), id: 1}];
    await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: point(from.x, from.y)});
    for (let i = 1; i <= steps; i++) {
        await session.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: point(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)
        });
        await page.waitForTimeout(15);
    }
    await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await session.detach();
}

test('en una tablet: crear, programar con el dedo, ejecutar y guardar', async () => {
    const page = await newPage({hasTouch: true, isMobile: true, viewport: {width: 1280, height: 800}});
    try {
        await page.goto('/index.html');
        await page.waitForURL('**/home.html*');
        await page.waitForSelector('#newproject');
        await page.tap('#newproject');
        await waitForEditor(page);

        const block = await page.locator('#palette > div').first().boundingBox();
        const scripts = await page.locator('#scripts').boundingBox();
        const target = {x: scripts.x + 260, y: scripts.y + 80};
        await touchDrag(page, {x: block.x + block.width / 2, y: block.y + block.height / 2}, target);
        await page.waitForFunction(() => window.ScratchJr.getBlocks().length === 1);

        // Un toque sobre el bloque lo ejecuta
        const before = await page.evaluate(() => window.ScratchJr.getSprite().xcoor);
        await page.touchscreen.tap(target.x, target.y);
        await page.waitForFunction((x) => window.ScratchJr.getSprite().xcoor > x, before);

        await page.tap('#flip');
        await page.waitForURL('**/home.html*');
        await page.waitForSelector('#newproject');
        assert.equal(await page.locator('.projectthumb').count(), 2);
        assert.equal((await savedScripts(page))[0][0][0], 'forward');
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
