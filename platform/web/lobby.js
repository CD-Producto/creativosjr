// Piel de CreativosJr para "Mis proyectos" (propuesta E).
//
// Los estilos estan en theme/lobby.css. Aqui se arma la barra superior
// (logo, Abrir archivo, Ajustes), el saludo de la mascota y, en cada
// proyecto, botones visibles para cambiar el nombre, duplicar, descargar y
// eliminar (en el original solo se podia eliminar manteniendo presionado).
// Las pestanas de ayuda y de guias del original se ocultan.

import fontsCss from './theme/fonts.css';
import css from './theme/lobby.css';
import {scaleMultiplier} from '../../src/utils/lib.js';
import Home from '../../src/lobby/Home.js';
import Lobby from '../../src/lobby/Lobby.js';
import OS from '../../src/tablet/OS.js';
import IO from '../../src/tablet/IO.js';
import Project from '../../src/editor/ui/Project.js';
import ScratchAudio from '../../src/utils/ScratchAudio.js';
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

// El nucleo ignora el cambio de pagina durante el segundo que tarda en armar
// la lista de proyectos: se reintenta hasta que lo acepte.
function goTo (page, attempts = 15) {
    Lobby.setPage(page);
    if (document.documentElement.getAttribute('data-page') !== page && attempts > 0) {
        setTimeout(() => goTo(page, attempts - 1), 100);
    }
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
    const home = button('cjr-home', text('home'), bar, () => goTo('home'));
    home.id = 'cjr-home';
    home.textContent = text('home');
    const open = button('cjr-open', text('open'), bar, () => {
        share.pickAndImport().catch((e) => {
            console.error('No se pudo importar el proyecto', e); // eslint-disable-line no-console
            window.alert(text('error'));
        });
    });
    open.id = 'cjr-open';
    open.textContent = text('openShort');
    const gear = button('cjr-gear', text('settings'), bar, () => goTo('gear'));
    gear.id = 'cjr-gear';
}

// Saludo de la mascota junto al titulo "Mis proyectos"
function createGreeting () {
    const section = document.getElementById('topsection');
    const hello = element('div', 'cjr-hello', section);
    hello.innerHTML = '<img src="assets/cjr/mascota.png" alt=""><span class="bubble"></span>';
    hello.querySelector('.bubble').textContent = text('hello');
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

// La pagina actual (proyectos o ajustes) como clase en <html>, para la barra
function trackPage () {
    const changePage = Lobby.changePage;
    Lobby.changePage = function (page) {
        changePage.apply(Lobby, arguments);
        document.documentElement.setAttribute('data-page', page);
    };
}

if (window.scratchJrPage === 'home') {
    const root = document.documentElement;
    root.classList.add('cjr');
    root.setAttribute('data-page', 'home');
    root.style.setProperty('--u', scaleMultiplier + 'px');
    const style = document.createElement('style');
    style.textContent = fontsCss + css;
    document.head.appendChild(style);
    wrapHome();
    trackPage();
    // Los textos dependen del idioma, que se carga justo antes de appinit
    const appinit = Lobby.appinit;
    Lobby.appinit = function () {
        createBar();
        createGreeting();
        return appinit.apply(Lobby, arguments);
    };
}
