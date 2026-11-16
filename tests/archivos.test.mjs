import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {
    setup, teardown, newPage, query, openLobby, createProject, waitForEditor, dragBlockToScripts,
    saveAndGoHome, savedScripts
} from './helpers.mjs';

before(setup);
after(teardown);

// La ficha del proyecto pide resolver una suma antes de compartir ("para padres").
async function solveParentalGate (page) {
    const problem = await page.textContent('.parentalgateproblem');
    const answer = String(problem.split('+').reduce((sum, n) => sum + Number(n), 0));
    await page.locator('.parentalgatechoice', {hasText: new RegExp('^' + answer + '$')}).click();
}

test('guardar un proyecto como archivo y abrirlo en otro equipo', async () => {
    const folder = await mkdtemp(path.join(tmpdir(), 'scratchjr-'));
    const file = path.join(folder, 'proyecto.sjr');
    const first = await newPage({acceptDownloads: true});
    const second = await newPage();
    try {
        // Equipo 1: crear un proyecto y guardarlo como archivo desde su ficha
        await openLobby(first);
        await createProject(first);
        await dragBlockToScripts(first, 0);
        await first.click('#projectinfo');
        await first.click('#infoboxParentsSectionButton');
        await solveParentalGate(first);
        assert.equal((await first.textContent('#infoboxShareButtonEmail')).trim(), 'Guardar archivo');
        assert.equal(await first.locator('#infoboxShareButtonAirdrop').count(), 0);
        const download = first.waitForEvent('download');
        await first.click('#infoboxShareButtonEmail');
        const saved = await download;
        assert.match(saved.suggestedFilename(), /\.sjr$/);
        await saved.saveAs(file);
        assert.ok((await stat(file)).size > 500, 'el archivo tiene contenido');

        // Equipo 2 (navegador sin proyectos): abrirlo con el boton del lobby
        await openLobby(second);
        assert.equal(await second.locator('.projectthumb').count(), 1);
        const chooser = second.waitForEvent('filechooser');
        await second.click('#opentab');
        await (await chooser).setFiles(file);
        await second.waitForFunction(() => document.querySelectorAll('.projectthumb').length === 2);

        const projects = await query(second, 'select id, name, isgift from projects');
        assert.equal(projects.length, 1);
        assert.equal(projects[0].isgift, '1', 'se marca como proyecto recibido');
        const scripts = await savedScripts(second, projects[0].id);
        assert.equal(scripts[0][0][0], 'forward', 'el programa llego completo');

        // Y se puede abrir y seguir editando
        await second.locator('.projectthumb').nth(1).locator('.aproject').click();
        await waitForEditor(second);
        assert.equal(await second.evaluate(() => window.ScratchJr.getBlocks().length), 1);

        assert.deepEqual(first.errors, []);
        assert.deepEqual(second.errors, []);
    } finally {
        await first.close();
        await second.close();
        await rm(folder, {recursive: true, force: true});
    }
});

test('un archivo que no es un proyecto no rompe el lobby', async () => {
    const page = await newPage();
    try {
        await openLobby(page);
        let message = null;
        page.on('dialog', (dialog) => {
            message = dialog.message();
            dialog.accept();
        });
        const chooser = page.waitForEvent('filechooser');
        await page.click('#opentab');
        await (await chooser).setFiles({name: 'falso.sjr', mimeType: 'application/zip', buffer: Buffer.from('esto no es un zip')});
        await page.waitForTimeout(500);
        assert.equal(message, 'No se pudo abrir el archivo.');
        assert.equal((await query(page, 'select id from projects')).length, 0);
        // El lobby sigue funcionando
        await createProject(page);
        await saveAndGoHome(page);
    } finally {
        await page.close();
    }
});
