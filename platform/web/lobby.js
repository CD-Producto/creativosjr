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
    logo.innerHTML = '<span><b>Creativos</b><i>Jr</i></span>';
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
    const about = button('cjr-about', text('about'), bar, openAbout);
    about.id = 'cjr-about';
}

// ---------- Sonidos propios (static/sounds/cjr-*.wav, scripts/sonidos.mjs) ----------

const SOUNDS = ['pop', 'close', 'open', 'duplicate', 'download', 'delete'];
let navigatingAt = 0;

function sound (name) {
    ScratchAudio.sndFX('cjr-' + name + '.wav');
}

function loadSounds () {
    for (const name of SOUNDS) {
        ScratchAudio.addSound('sounds/', 'cjr-' + name + '.wav', ScratchAudio.uiSounds);
    }
    // El original suena "keydown" al abrir un proyecto (y ni lo carga aca)
    const sndFX = ScratchAudio.sndFX;
    ScratchAudio.sndFX = function (name) {
        if (name === 'keydown.wav') {
            navigatingAt = Date.now();
            name = 'cjr-open.wav';
        }
        return sndFX.call(ScratchAudio, name);
    };
    // Antes de ir al editor el original guarda la posicion del scroll; se
    // demora un poquito el cambio de pagina para que se alcance a oir el sonido.
    const setfile = OS.setfile;
    OS.setfile = function (name, value, fcn) {
        if (name === 'homescroll.sjr' && fcn && Date.now() - navigatingAt < 500) {
            return setfile.call(OS, name, value, () => setTimeout(fcn, 250));
        }
        return setfile.apply(OS, arguments);
    };
}

// Cierra una ventana emergente con su animacion de salida
function closeModal (back, silent) {
    if (back.classList.contains('closing')) {
        return;
    }
    if (!silent) {
        sound('close');
    }
    back.classList.add('closing');
    back.addEventListener('animationend', () => back.remove(), {once: true});
    setTimeout(() => back.remove(), 400); // por si no hay animacion
}

// Ventana emergente generica: fondo oscuro y difuminado, X para cerrar;
// tambien se cierra con Escape o tocando afuera.
function modal (className, title) {
    const back = element('div', 'cjr-modal', document.body);
    const box = element('div', 'cjr-dialog ' + className, back);
    const onKey = (e) => {
        if (e.key === 'Escape') {
            close();
        }
    };
    const close = () => {
        closeModal(back);
        document.removeEventListener('keydown', onKey);
    };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => {
        if (e.target === back) {
            close();
        }
    });
    const x = element('button', 'cjr-close', box);
    x.title = text('close');
    x.onclick = close;
    element('h2', null, box).textContent = title;
    return {box, close};
}

// Bandera de cada idioma (assets/cjr/flags)
const FLAGS = {es: 'es', en: 'us', it: 'it', fr: 'fr', pt: 'pt', 'pt-br': 'br'};

// Ventana emergente para elegir el idioma
function openLanguages () {
    sound('pop');
    const {box, close} = modal('cjr-languages', text('language'));
    const list = element('div', 'cjr-language-list', box);
    const locales = window.Settings.supportedLocales;
    const current = currentLanguage();
    for (const name of Object.keys(locales)) {
        const option = element('button', name === current ? 'selected' : '', list);
        const flag = element('span', 'flag', option);
        flag.style.backgroundImage = 'url(assets/cjr/flags/' + (FLAGS[locales[name].toLowerCase()] || 'es') + '.svg)';
        element('span', 'name', option).textContent = name;
        option.onclick = () => {
            if (name === current) {
                close();
                return;
            }
            Cookie.set('localization', locales[name]);
            window.location.reload();
        };
    }
}

// Acerca de: atribucion a ScratchJr y licencias de lo que usa la app
const LINKS = [
    ['ScratchJr', 'scratchjr.org', 'https://www.scratchjr.org'],
    ['Scratch Foundation', 'scratchfoundation.org', 'https://www.scratchfoundation.org'],
    ['DevTech Research Group', 'Boston College', 'https://sites.bc.edu/devtech/'],
    ['Lifelong Kindergarten', 'MIT Media Lab', 'https://www.media.mit.edu/groups/lifelong-kindergarten/']
];

const COMPONENTS = [
    ['ScratchJr', 'BSD 3-Clause', 'legal/ScratchJr-LICENSE.txt'],
    ['Montserrat', 'SIL Open Font License 1.1', 'assets/fonts/Montserrat-OFL.txt'],
    ['ImageTracer.js', 'Unlicense', 'https://github.com/jankovicsandras/imagetracerjs'],
    ['sql.js', 'MIT', 'https://github.com/sql-js/sql.js'],
    ['JSZip', 'MIT', 'https://github.com/Stuk/jszip'],
    ['Snap.svg', 'Apache 2.0 / MIT', 'https://github.com/adobe-webplatform/Snap.svg'],
    ['intl-messageformat', 'BSD 3-Clause', 'https://github.com/formatjs/formatjs'],
    ['blueimp-md5', 'MIT', 'https://github.com/blueimp/JavaScript-MD5']
];

function link (parent, href, title, detail) {
    const a = element('a', 'cjr-link', parent);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    element('b', null, a).textContent = title;
    element('small', null, a).textContent = detail;
    return a;
}

function openAbout () {
    sound('pop');
    const {box} = modal('cjr-about-dialog', text('about'));
    const body = element('div', 'cjr-about-body', box);
    element('blockquote', null, body).textContent = text('aboutStatement');
    element('p', null, body).textContent = text('aboutCreators');
    element('h3', null, body).textContent = text('aboutOrgs');
    const orgs = element('div', 'cjr-links', body);
    for (const [title, detail, href] of LINKS) {
        link(orgs, href, title, detail);
    }
    element('h3', null, body).textContent = text('aboutLicenses');
    const licenses = element('div', 'cjr-links', body);
    for (const [title, license, href] of COMPONENTS) {
        link(licenses, href, title, license);
    }
    element('p', 'cjr-trademark', body).textContent = text('aboutTrademark');
    const logo = element('img', 'cjr-about-logo', body);
    logo.src = 'assets/cjr/logo-creativos.png';
    logo.alt = 'Creativos Digitales';
}

// Saludo junto al titulo "Mis proyectos". Cuando exista la mascota infantil
// de la app, poner aqui su imagen (por ahora solo el globo, sin repetir la
// mascota de la marca que ya esta en el logo).
const GREETING_MASCOT = 'assets/cjr/personaje.png';

function createGreeting () {
    const section = document.getElementById('topsection');
    const row = element('div', 'cjr-start', section);
    const hello = element('div', 'cjr-hello', row);
    if (GREETING_MASCOT) {
        hello.classList.add('with-mascot');
        const img = element('img', null, hello);
        img.src = GREETING_MASCOT;
        img.alt = '';
    }
    const bubble = element('span', 'bubble', hello);
    bubble.textContent = text('hello');
}

// El boton Nuevo proyecto mide lo mismo que una columna de la grilla
// (las columnas cambian con el ancho de la ventana).
function matchColumnWidth () {
    const grid = document.getElementById('scrollarea');
    if (!grid) {
        return;
    }
    const first = getComputedStyle(grid).gridTemplateColumns.split(' ')[0];
    if (first && first.endsWith('px')) {
        document.documentElement.style.setProperty('--col', first);
    }
}

// Cabecera compacta al bajar por la lista. Para no rebotar: se achica pasado
// cierto punto y vuelve a crecer recien al llegar arriba (el CSS agrega abajo
// el espacio que se gana, asi el recorrido del scroll no cambia).
function compactHeader () {
    const wrap = document.getElementById('wrapc');
    const root = document.documentElement;
    wrap.addEventListener('scroll', () => {
        const mini = root.classList.contains('cjr-mini');
        const room = wrap.scrollHeight - wrap.clientHeight;
        if (!mini && wrap.scrollTop > 40 && room > 60) {
            root.classList.add('cjr-mini');
        } else if (mini && wrap.scrollTop < 8) {
            root.classList.remove('cjr-mini');
        }
    }, {passive: true});
    new ResizeObserver(matchColumnWidth).observe(wrap);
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
    sound('duplicate');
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
    sound('download');
    IO.compressProject(card.id, (fullName) => {
        OS.sendSjrToShareDialog(fullName, '', '', 0);
    });
}

function remove (card) {
    sound('delete');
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
    const close = () => closeModal(back, true);
    const no = element('button', 'cjr-cancel', row);
    no.textContent = text('cancel');
    no.onclick = () => close();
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
        // Al refrescar la lista se crea otro: quitar el anterior
        const old = document.querySelector('#topsection #newproject');
        if (old) {
            old.remove();
        }
        emptyProjectThumbnail.apply(Home, arguments);
        const card = document.getElementById('newproject');
        if (card) {
            card.setAttribute('data-label', text('newProject'));
            // El boton va arriba, junto a la mascota, y no dentro de la grilla.
            // Fuera de la grilla no le llegan los eventos del original, asi que
            // crea el proyecto por su cuenta.
            requestAnimationFrame(matchColumnWidth);
            const row = document.querySelector('#topsection .cjr-start');
            if (row) {
                row.insertBefore(card, row.firstChild);
                let creating = false;
                card.addEventListener('click', () => {
                    if (creating) {
                        return;
                    }
                    creating = true;
                    sound('open');
                    navigatingAt = Date.now();
                    Home.createNewProject();
                });
            }
            if (!card.querySelector('.cjr-dots')) {
                element('span', 'cjr-dots', card);
            }
        }
    };
}

// Video de bienvenida: se ve una vez por sesion al abrir la app (no al volver
// del editor). Fondo blanco como el del video para que se funda; la pantalla
// de proyectos espera con sus animaciones en pausa hasta que termina.
const SPLASH_VIDEO = 'assets/cjr/intro.mp4';
let splashDone = Promise.resolve();

function shouldShowSplash () {
    if (navigator.webdriver) {
        return false; // pruebas automaticas
    }
    try {
        if (sessionStorage.getItem('cjr-splash')) {
            return false;
        }
        sessionStorage.setItem('cjr-splash', '1');
    } catch (e) {
        // sin almacenamiento: se muestra igual
    }
    return true;
}

function showSplash () {
    const root = document.documentElement;
    root.classList.add('cjr-splash');
    let finish;
    splashDone = new Promise((resolve) => {
        finish = resolve;
    });
    const build = () => {
        const back = element('div', 'cjr-splash-screen', document.body);
        const stage = element('div', 'cjr-splash-stage', back);
        const video = element('video', null, stage);
        video.src = SPLASH_VIDEO;
        video.playsInline = true;
        video.preload = 'auto';
        const bar = element('div', 'cjr-splash-progress', back);
        const fill = element('span', null, bar);
        let ended = false;
        const end = () => {
            if (ended) {
                return;
            }
            ended = true;
            back.classList.add('leaving');
            root.classList.remove('cjr-splash');
            finish();
            setTimeout(() => back.remove(), 350);
        };
        // La barra nunca retrocede, aunque el navegador reajuste la duracion
        let shown = 0;
        const tick = () => {
            if (video.duration && isFinite(video.duration)) {
                shown = Math.max(shown, Math.min(1, video.currentTime / video.duration));
                fill.style.transform = 'scaleX(' + shown + ')';
            }
            if (!ended) {
                requestAnimationFrame(tick);
            }
        };
        video.addEventListener('ended', end);
        video.addEventListener('error', end);
        // Se puede saltear tocando, pero solo si a los 2 s sigue en pantalla
        // (por si se traba); sin atajo de teclado.
        setTimeout(() => {
            back.classList.add('skippable');
            back.addEventListener('pointerdown', end);
        }, 2000);
        setTimeout(end, 6000); // por si el video no arranca
        // El personaje aparece recien cuando el video ya esta corriendo, y se
        // arranca una sola vez cuando ya cargo lo suficiente.
        video.addEventListener('playing', () => back.classList.add('playing'), {once: true});
        let started = false;
        const start = () => {
            if (started || ended) {
                return;
            }
            started = true;
            // Con sonido si el navegador lo permite; si no, en silencio
            video.play().catch(() => {
                video.muted = true;
                return video.play();
            }).catch(end);
        };
        video.addEventListener('canplaythrough', start, {once: true});
        setTimeout(start, 1500);
        requestAnimationFrame(tick);
    };
    if (document.body) {
        build();
    } else {
        document.addEventListener('DOMContentLoaded', build, {once: true});
    }
}

if (window.scratchJrPage === 'home') {
    const root = document.documentElement;
    root.classList.add('cjr');
    root.style.setProperty('--u', scaleMultiplier + 'px');
    const style = document.createElement('style');
    style.textContent = fontsCss + css;
    document.head.appendChild(style);
    wrapHome();
    if (shouldShowSplash()) {
        showSplash();
    }
    // Los textos dependen del idioma, que se carga justo antes de appinit
    const appinit = Lobby.appinit;
    Lobby.appinit = function () {
        // Las tarjetas entran animadas solo la primera vez que se dibujan
        document.documentElement.classList.add('cjr-intro');
        splashDone.then(() => setTimeout(() => document.documentElement.classList.remove('cjr-intro'), 3000));
        createBar();
        createGreeting();
        compactHeader();
        const result = appinit.apply(Lobby, arguments);
        loadSounds(); // despues de appinit, que reinicia la lista de sonidos
        return result;
    };
}
