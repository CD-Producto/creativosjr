// Piel de CreativosJr para "Mis proyectos" (propuesta E).
//
// Los estilos estan en theme/lobby.css. Aqui se arma la barra superior
// (logo, Abrir archivo, Idioma), el saludo y, en cada proyecto, botones
// visibles para cambiar el nombre, duplicar, descargar y eliminar (en el
// original solo se podia eliminar manteniendo presionado). El idioma se
// elige en una ventana emergente.

import fontsCss from './theme/fonts.css';
import css from './theme/lobby.css';
import {scaleMultiplier} from '../../src/utils/lib.js';
import Home from '../../src/lobby/Home.js';
import Lobby from '../../src/lobby/Lobby.js';
import OS from '../../src/tablet/OS.js';
import IO from '../../src/tablet/IO.js';
import Project from '../../src/editor/ui/Project.js';
import ScratchAudio from '../../src/utils/ScratchAudio.js';
import Localization from '../../src/utils/Localization.js';
import Cookie from '../../src/utils/Cookie.js';
import * as share from './share.js';
import {text} from './ui.js';

function element (tag, className, parent) {
    const el = document.createElement(tag);
    if (className) {
        el.className = className;
    }
    if (parent) {
        parent.appendChild(el);
    }
    return el;
}

// Un boton propio dentro de la grilla: el nucleo escucha mousedown/mouseup
// en toda la zona de proyectos para abrirlos, asi que se cortan esos eventos.
function isolate (el) {
    for (const type of ['mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) {
        el.addEventListener(type, (e) => e.stopPropagation());
    }
}

function button (className, title, parent, onclick) {
    const b = element('div', 'cjr-btn ' + className, parent);
    b.title = title;
    b.setAttribute('role', 'button');
    isolate(b);
    b.addEventListener('click', (e) => {
        e.preventDefault();
        onclick(e);
    });
    return b;
}

// ---------- Barra superior ----------

function currentLanguage () {
    const locales = window.Settings.supportedLocales;
    const current = String(Localization.currentLocale || '').toLowerCase();
    return Object.keys(locales).find((name) => locales[name].toLowerCase() === current) || '';
}

function createBar () {
    const topbar = document.getElementById('topbar');
    const bar = element('div', null, topbar);
    bar.id = 'cjr-lobbybar';
    const logo = element('div', 'cjr-logo', bar);
    logo.innerHTML = '<img src="assets/cjr/mascota.png" alt=""><span><b>Creativos</b><i>Jr</i></span>';
    logo.onclick = () => {
        window.location.href = 'index.html?back=yes';
    };
    element('div', 'grow', bar);
    const open = button('cjr-open', text('open'), bar, () => {
        share.pickAndImport().catch((e) => {
            console.error('No se pudo importar el proyecto', e); // eslint-disable-line no-console
            window.alert(text('error'));
        });
    });
    open.id = 'cjr-open';
    open.textContent = text('openShort');
    const language = button('cjr-language', text('language'), bar, openLanguages);
    language.id = 'cjr-language';
    language.textContent = currentLanguage();
}

// Ventana emergente para elegir el idioma
function openLanguages () {
    ScratchAudio.sndFX('tap.wav');
    const back = element('div', 'cjr-modal', document.body);
    const box = element('div', 'cjr-dialog cjr-languages', back);
    const close = () => back.remove();
    const x = element('button', 'cjr-close', box);
    x.title = text('close');
    x.onclick = close;
    const title = element('h2', null, box);
    title.textContent = text('language');
    const list = element('div', 'cjr-language-list', box);
    const locales = window.Settings.supportedLocales;
    const current = currentLanguage();
    for (const name of Object.keys(locales)) {
        const option = element('button', name === current ? 'selected' : '', list);
        option.textContent = name;
        option.onclick = () => {
            if (name === current) {
                close();
                return;
            }
            Cookie.set('localization', locales[name]);
            window.location.reload();
        };
    }
    back.addEventListener('click', (e) => {
        if (e.target === back) {
            close();
        }
    });
    document.addEventListener('keydown', function onKey (e) {
        if (e.key === 'Escape') {
            close();
            document.removeEventListener('keydown', onKey);
        }
    });
}

// Saludo junto al titulo "Mis proyectos". Cuando exista la mascota infantil
// de la app, poner aqui su imagen (por ahora solo el globo, sin repetir la
// mascota de la marca que ya esta en el logo).
const GREETING_MASCOT = null;

function createGreeting () {
    const section = document.getElementById('topsection');
    const hello = element('div', 'cjr-hello', section);
    if (GREETING_MASCOT) {
        hello.classList.add('with-mascot');
        const img = element('img', null, hello);
        img.src = GREETING_MASCOT;
        img.alt = '';
    }
    const bubble = element('span', 'bubble', hello);
    bubble.textContent = text('hello');
}

// ---------- Tarjetas de proyectos ----------

function query (cond, values, items) {
    return new Promise((resolve) => {
        IO.query(OS.database, {cond, values, items}, (str) => resolve(JSON.parse(str)));
    });
}

function refresh () {
    Home.displayYourProjects();
}

function rename (card, title) {
    if (card.querySelector('input')) {
        return;
    }
    const input = element('input', 'cjr-rename');
    input.value = title.textContent;
    input.maxLength = 40;
    isolate(input);
    title.parentNode.insertBefore(input, title);
    title.style.display = 'none';
    input.focus();
    input.select();
    let done = false;
    const finish = (save) => {
        if (done) {
            return;
        }
        done = true;
        const name = input.value.trim();
        input.remove();
        title.style.display = '';
        if (save && name && name !== title.textContent) {
            title.textContent = name;
            OS.setfield(OS.database, card.id, 'name', name);
        }
    };
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            finish(true);
        } else if (e.key === 'Escape') {
            finish(false);
        }
    });
    input.addEventListener('blur', () => finish(true));
}

async function duplicate (card, name) {
    const rows = await query('id = ?', [card.id], ['name', 'json', 'thumbnail', 'version', 'isgift']);
    if (!rows.length) {
        return;
    }
    const data = IO.parseProjectData(rows[0]);
    const parse = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
    IO.createProject({
        name: text('copyName').replace('%s', name),
        version: data.version,
        json: parse(data.json),
        thumbnail: parse(data.thumbnail)
    }, refresh);
}

function download (card) {
    IO.compressProject(card.id, (fullName) => {
        OS.sendSjrToShareDialog(fullName, '', '', 0);
    });
}

function remove (card) {
    ScratchAudio.sndFX('cut.wav');
    Project.thumbnailUnique(card.thumb, card.id, (isUnique) => {
        if (isUnique && card.thumb) {
            OS.remove(card.thumb, OS.trace);
        }
    });
    OS.setfield(OS.database, card.id, 'deleted', 'YES', () => card.remove());
}

// Ventanita para confirmar antes de borrar
function confirmDelete (name, onYes) {
    const back = element('div', 'cjr-modal', document.body);
    const box = element('div', 'cjr-dialog', back);
    element('div', 'cjr-dialog-icon', box);
    const msg = element('p', null, box);
    msg.textContent = text('deleteAsk').replace('%s', name);
    const row = element('div', 'cjr-dialog-buttons', box);
    const close = () => back.remove();
    const no = element('button', 'cjr-cancel', row);
    no.textContent = text('cancel');
    no.onclick = close;
    const yes = element('button', 'cjr-delete', row);
    yes.textContent = text('delete');
    yes.onclick = () => {
        close();
        onYes();
    };
    back.addEventListener('click', (e) => {
        if (e.target === back) {
            close();
        }
    });
    yes.focus();
}

function decorate (card) {
    const title = card.querySelector('.projecttitle h4');
    const actions = element('div', 'cjr-actions');
    const name = () => title.textContent;
    button('rename', text('rename'), actions, () => rename(card, title));
    button('duplicate', text('duplicate'), actions, () => duplicate(card, name()));
    button('download', text('download'), actions, () => download(card));
    button('delete', text('delete'), actions, () => confirmDelete(name(), () => remove(card)));
    // Antes de la "x" del original: el nucleo usa el ultimo hijo como esa x
    card.insertBefore(actions, card.querySelector('.closex'));
}

function wrapHome () {
    const addProjectLink = Home.addProjectLink;
    Home.addProjectLink = function (parent) {
        const before = parent.childElementCount;
        addProjectLink.apply(Home, arguments);
        if (parent.childElementCount > before) {
            decorate(parent.lastElementChild);
        }
    };
    const emptyProjectThumbnail = Home.emptyProjectThumbnail;
    Home.emptyProjectThumbnail = function () {
        emptyProjectThumbnail.apply(Home, arguments);
        const card = document.getElementById('newproject');
        if (card) {
            card.setAttribute('data-label', text('newProject'));
        }
    };
}

if (window.scratchJrPage === 'home') {
    const root = document.documentElement;
    root.classList.add('cjr');
    root.style.setProperty('--u', scaleMultiplier + 'px');
    const style = document.createElement('style');
    style.textContent = fontsCss + css;
    document.head.appendChild(style);
    wrapHome();
    // Los textos dependen del idioma, que se carga justo antes de appinit
    const appinit = Lobby.appinit;
    Lobby.appinit = function () {
        createBar();
        createGreeting();
        return appinit.apply(Lobby, arguments);
    };
}
