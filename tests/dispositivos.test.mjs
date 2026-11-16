// Microfono y camara. El navegador de pruebas usa dispositivos simulados
// (un tono de audio y un video de prueba), asi que no hace falta hardware.

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {
    setup, teardown, newPage, tablet, openLobby, createProject, waitForEditor, saveAndGoHome
} from './helpers.mjs';

before(setup);
after(teardown);

const SOUND_CATEGORY = 3;

// Lee un archivo del usuario como bytes.
async function readFile (page, name) {
    return page.evaluate(async (file) => {
        const length = await window.iOS.call('io_getmedialen', file, 'prueba');
        const base64 = await window.iOS.call('io_getmediadata', 'prueba', 0, length);
        await window.iOS.call('io_getmediadone', 'prueba');
        return Array.from(atob(base64), (c) => c.charCodeAt(0));
    }, name);
}

test('grabar un sonido con el microfono y usarlo en el proyecto', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);

        // Categoria de sonido: el ultimo elemento de la paleta es el boton de grabar
        await page.locator('#selectors > div').nth(SOUND_CATEGORY + 1).click();
        await page.waitForTimeout(300);
        const blocksBefore = await page.locator('#palette > div').count();
        await page.locator('#palette > div').last().click();
        await page.waitForSelector('#recorddialog.in');

        await page.click('#id_record');
        await page.waitForTimeout(1500);
        const lit = await page.locator('#soundvolume .soundlevel:not(.off)').count();
        assert.ok(lit > 0, 'el medidor de volumen reacciona al microfono');
        await page.click('#id_stop');
        await page.waitForTimeout(300);
        await page.click('#recorddialog .recorddone');
        await page.waitForSelector('#recorddialog:not(.in)', {state: 'attached'});
        // Todo personaje trae el sonido "pop"; el grabado se agrega despues
        await page.waitForFunction(() => window.ScratchJr.getSprite().sounds.length === 2);

        // El sonido queda en el personaje, como bloque en la paleta y como archivo WAV
        const name = await page.evaluate(() => window.ScratchJr.getSprite().sounds[1]);
        assert.match(name, /\.wav$/);
        assert.equal(await page.locator('#palette > div').count(), blocksBefore + 1, 'aparece un bloque para el sonido grabado');
        const bytes = await readFile(page, name);
        assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'RIFF', 'es un archivo WAV');
        assert.ok(bytes.length > 44 + 20000, 'contiene mas de un segundo de audio');
        assert.ok(bytes.slice(44).some((b) => b !== 0), 'el audio no es silencio');

        // Al guardar y reabrir el proyecto, el sonido sigue disponible
        await saveAndGoHome(page);
        await page.locator('.projectthumb').nth(1).locator('.aproject').click();
        await waitForEditor(page);
        assert.deepEqual(await page.evaluate(() => window.ScratchJr.getSprite().sounds), ['pop.mp3', name]);
        const registered = await tablet(page, 'io_registersound', 'Documents', name);
        assert.ok(Number(registered.split(',')[1]) > 1, 'el sonido guardado se puede reproducir');

        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('sin microfono, el grabador se cierra sin romper el editor', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        await page.evaluate(() => {
            navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('sin permiso'));
        });
        await page.locator('#selectors > div').nth(SOUND_CATEGORY + 1).click();
        await page.waitForTimeout(300);
        await page.locator('#palette > div').last().click();
        await page.waitForSelector('#recorddialog.in');
        await page.click('#id_record');
        await page.waitForSelector('#recorddialog:not(.in)', {state: 'attached'});
        assert.deepEqual(await page.evaluate(() => window.ScratchJr.getSprite().sounds), ['pop.mp3']);
        await saveAndGoHome(page);
        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});

test('rellenar una forma con una foto de la camara', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        await createProject(page);
        const original = await page.evaluate(() => window.ScratchJr.getSprite().md5);

        // Abrir el editor de dibujo del personaje y elegir la herramienta camara
        await page.locator('.spritethumb .brush').first().click();
        await page.waitForSelector('#paintframe.appear');
        await page.waitForSelector('#layer1 path');
        await page.locator('.tool.camera').click();

        // Tocar la forma del personaje: aparece el video dentro de ella
        const shape = await page.evaluate(() => {
            const box = document.querySelector('#layer1 path').getBoundingClientRect();
            return {x: box.x + box.width / 2, y: box.y + box.height / 2};
        });
        await page.mouse.click(shape.x, shape.y);
        await page.waitForSelector('#capture');
        await page.waitForFunction(() => {
            const video = document.querySelector('video');
            return !!video && video.videoWidth > 0;
        });
        const videoBox = await page.locator('video').boundingBox();
        assert.ok(Math.abs(videoBox.x + videoBox.width / 2 - shape.x) < 30 &&
            Math.abs(videoBox.y + videoBox.height / 2 - shape.y) < 30, 'el video aparece sobre la forma elegida');

        // Tomar la foto: se cierra la camara y la forma queda rellena con la imagen
        await page.locator('#capture').click();
        await page.waitForFunction(() => !document.querySelector('video'));
        await page.waitForSelector('#layer1 image');
        const href = await page.evaluate(() => document.querySelector('#layer1 image').getAttribute('xlink:href'));
        assert.match(href, /^data:image\/png;base64,/);
        assert.ok(href.length > 2000, 'la foto tiene contenido');

        // Aceptar el dibujo: el personaje pasa a usar el dibujo nuevo
        await page.locator('#paintframe .paintdone').click();
        await page.waitForSelector('#paintframe:not(.appear)', {state: 'attached'});
        await page.waitForFunction((md5) => window.ScratchJr.getSprite().md5 !== md5, original);
        const svg = String.fromCharCode(...await readFile(page, await page.evaluate(() => window.ScratchJr.getSprite().md5)));
        assert.ok(svg.includes('<image'), 'el dibujo guardado incluye la foto');

        assert.deepEqual(page.errors, []);
    } finally {
        await page.close();
    }
});
