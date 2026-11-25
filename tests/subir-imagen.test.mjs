// Subir una imagen PNG como personaje y como fondo (platform/web/upload.js).

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {setup, teardown, newPage, openLobby, createProject} from './helpers.mjs';

before(setup);
after(teardown);

// PNG de prueba sobre fondo transparente: un dibujo plano (circulo rojo con
// contorno) o, con photo, ruido de colores como el de una foto.
async function makePng (page, w, h, photo = false) {
    const base64 = await page.evaluate(([w, h, photo]) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, Math.min(w, h) / 3, 0, Math.PI * 2);
        if (photo) {
            ctx.save();
            ctx.clip();
            const img = ctx.createImageData(w, h);
            let seed = 7;
            for (let i = 0; i < img.data.length; i++) {
                seed = (seed * 1103515245 + 12345) % 2147483648;
                img.data[i] = (i % 4 === 3) ? 255 : seed % 256;
            }
            const tmp = document.createElement('canvas');
            tmp.width = w;
            tmp.height = h;
            tmp.getContext('2d').putImageData(img, 0, 0);
            ctx.drawImage(tmp, 0, 0);
            ctx.restore();
        } else {
            ctx.fillStyle = '#E53935';
            ctx.fill();
            ctx.lineWidth = 8;
            ctx.strokeStyle = '#1E3A4F';
            ctx.stroke();
        }
        return c.toDataURL('image/png').split(',')[1];
    }, [w, h, photo]);
    return {name: 'pelota roja.png', mimeType: 'image/png', buffer: Buffer.from(base64, 'base64')};
}

async function uploadFrom (page, openLibrary, file) {
    await page.click(openLibrary);
    await page.waitForSelector('#cjr-upload', {state: 'visible'});
    const chooser = page.waitForEvent('filechooser');
    await page.click('#cjr-upload');
    await (await chooser).setFiles(file);
    await page.waitForFunction(() => document.querySelector('#layer1 image, #layer1 path:not(#staticbkg)'));
}

async function saveDrawing (page) {
    await page.click('#donecheck');
    await page.waitForFunction(() => document.getElementById('paintframe').className.includes('disappear'));
    await page.waitForTimeout(800);
}

test('un dibujo PNG se vectoriza: queda en zonas que se pintan por separado', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await uploadFrom(page, '#library .addsprite', await makePng(page, 300, 200));
        assert.equal(await page.inputValue('form[name=spriteform] input'), 'Pelota roja');
        assert.equal(await page.locator('#layer1 image').count(), 0, 'no queda como imagen');
        const fills = await page.evaluate(() => [...new Set([...document.querySelectorAll('#layer1 path')]
            .map((p) => p.getAttribute('fill')))]);
        assert.ok(fills.length >= 2, 'rojo y contorno por separado: ' + fills);
        await saveDrawing(page);
        await page.waitForFunction(() => document.querySelectorAll('#spritecc .spritethumb').length === 2);
        assert.equal(await page.evaluate(() => window.ScratchJr.getSprite().name), 'Pelota roja');
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('una foto PNG entra como imagen, recortada por su silueta', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await uploadFrom(page, '#library .addsprite', await makePng(page, 300, 200, true));
        assert.equal(await page.locator('#layer1 image').count(), 1);
        // La figura que recorta la imagen sigue la forma del circulo, no un rectangulo
        const points = await page.evaluate(() =>
            document.querySelector('#layer1 path[id^=pathborder_image]').getAttribute('d').split('L').length);
        assert.ok(points > 8, 'contorno con ' + points + ' puntos');
        await saveDrawing(page);
        await page.waitForFunction(() => document.querySelectorAll('#spritecc .spritethumb').length === 2);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('subir un SVG: cada forma queda como figura del editor, con sus colores', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        // Como los exporta Canva o un vectorizador: CSS, grupos con transform, arcos
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
            '<style>.a{fill:#5CC56E;stroke:#1E3A4F;stroke-width:6}</style>' +
            '<g transform="translate(50 50) scale(1.5)"><circle class="a" cx="100" cy="100" r="80"/>' +
            '<path d="M60 100a40 30 0 1 0 80 0a40 30 0 1 0 -80 0z" fill="#FFE9A8"/></g></svg>';
        await page.click('#library .addsprite');
        await page.waitForSelector('#cjr-upload', {state: 'visible'});
        const chooser = page.waitForEvent('filechooser');
        await page.click('#cjr-upload');
        await (await chooser).setFiles({name: 'sapo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg)});
        await page.waitForFunction(() => document.querySelectorAll('#layer1 path').length === 2);
        const shapes = await page.evaluate(() => [...document.querySelectorAll('#layer1 path')]
            .map((p) => [p.getAttribute('fill'), p.getAttribute('stroke'), /^[MLCZ0-9.,\-]+$/.test(p.getAttribute('d'))]));
        assert.deepEqual(shapes, [['rgb(92,197,110)', 'rgb(30,58,79)', true], ['rgb(255,233,168)', null, true]]);
        assert.equal(await page.locator('#layer1 image').count(), 0, 'no es una imagen');
        await saveDrawing(page);
        await page.waitForFunction(() => document.querySelectorAll('#spritecc .spritethumb').length === 2);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('subir un PNG como fondo: entra como imagen, sin vectorizar', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await uploadFrom(page, '#setbkg', await makePng(page, 800, 600));
        // Los fondos entran tal como son: no se vectorizan
        assert.equal(await page.locator('#layer1 image').count(), 1);
        await saveDrawing(page);
        const bkg = await page.evaluate(() => window.ScratchJr.stage.currentPage.md5);
        assert.ok(bkg && bkg.endsWith('.svg'), 'fondo ' + bkg);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
