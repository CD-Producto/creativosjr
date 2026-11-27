// Piel visual de CreativosJr para el editor.
//
// Los estilos estan en theme/editor.css. Aqui se arma la barra superior y se
// mueven a ella los botones que el nucleo crea en otros lugares (inicio,
// bandera, pantalla completa, cuadricula, fondo, texto, reiniciar) y el campo
// del nombre del proyecto. Se agregan dos botones propios: Detener y Guardar.

import fontsCss from './theme/fonts.css';
import css from './theme/editor.css';
import {scaleMultiplier} from '../../src/utils/lib.js';
import ScratchJr from '../../src/editor/ScratchJr.js';
import UI from '../../src/editor/ui/UI.js';
import Project from '../../src/editor/ui/Project.js';
import Alert from '../../src/editor/ui/Alert.js';
import Thumbs from '../../src/editor/ui/Thumbs.js';
import Events from '../../src/utils/Events.js';
import Sprite from '../../src/editor/engine/Sprite.js';
import BlockSpecs from '../../src/editor/blocks/BlockSpecs.js';
import SVG2Canvas from '../../src/utils/SVG2Canvas.js';
import IO from '../../src/tablet/IO.js';
import OS from '../../src/tablet/OS.js';
import {text} from './ui.js';

const TOOLS = ['full', 'grid', 'setbkg', 'addtext', 'resetall'];

function whenReady (test, callback, attempts = 150) {
    const value = test();
    if (value) {
        callback(value);
    } else if (attempts > 0) {
        setTimeout(() => whenReady(test, callback, attempts - 1), 100);
    }
}

function element (tag, id, className) {
    const el = document.createElement(tag);
    if (id) {
        el.id = id;
    }
    if (className) {
        el.className = className;
    }
    return el;
}

// La barra se crea antes que el resto del editor: el nucleo calcula el alto
// del area de programas segun lo que queda debajo.
function createTopBar (frame) {
    const bar = element('div', 'cjr-topbar');
    bar.appendChild(element('div', 'cjr-slot-home'));
    bar.appendChild(element('div', 'cjr-slot-name'));
    bar.appendChild(element('div', null, 'grow'));
    bar.appendChild(element('div', 'cjr-slot-go'));
    const stop = element('div', 'cjr-stop');
    stop.onclick = (e) => {
        if (window.ScratchJr && !ScratchJr.onHold) {
            ScratchJr.stopStripsFromTop(e);
        }
    };
    bar.appendChild(stop);
    bar.appendChild(element('div', null, 'grow'));
    bar.appendChild(element('div', 'cjr-slot-tools'));
    bar.appendChild(element('div', null, 'sep'));
    const save = element('div', 'cjr-save');
    save.onclick = saveFile;
    bar.appendChild(save);
    frame.insertBefore(bar, frame.firstChild);
    return bar;
}

// Reemplaza un marcador de la barra por el elemento del nucleo.
function place (slotId, el) {
    const slot = document.getElementById(slotId);
    if (slot) {
        slot.replaceWith(el);
    } else {
        // Ya ubicado antes (por ejemplo al volver de pantalla completa)
        document.getElementById('cjr-topbar').insertBefore(el, document.getElementById('cjr-stop'));
    }
}

function moveTools () {
    const bar = document.getElementById('cjr-topbar');
    const go = document.getElementById('go');
    go.title = text('play');
    if (document.getElementById('cjr-slot-go')) {
        place('cjr-slot-go', go);
    } else {
        bar.insertBefore(go, document.getElementById('cjr-stop'));
    }
    // La bandera siempre inicia (en el original, si ya corria, la detenia)
    go.onclick = (e) => ScratchJr.runStrips(e);

    const anchor = document.getElementById('cjr-slot-tools') || bar.querySelector('.sep');
    for (const id of TOOLS) {
        const el = document.getElementById(id);
        if (el) {
            el.title = text(id);
            bar.insertBefore(el, anchor);
        }
    }
    const slot = document.getElementById('cjr-slot-tools');
    if (slot) {
        slot.remove();
    }
}

function setupBar () {
    // Los textos se ponen aqui: el idioma se carga junto con el editor
    const save = document.getElementById('cjr-save');
    save.textContent = text('saveShort');
    save.title = text('save');
    document.getElementById('cjr-stop').title = text('stop');

    const flip = document.getElementById('flip');
    flip.title = text('home');
    place('cjr-slot-home', flip);

    // Campo del nombre: el mismo que usaba la ficha del proyecto
    const form = document.getElementById('title');
    if (form) {
        place('cjr-slot-name', form);
        const input = form.querySelector('input');
        whenReady(() => Project.metadata && Project.metadata.name, (name) => {
            input.value = name;
        });
        input.onblur = () => {
            if (input.value !== Project.metadata.name) {
                UI.handleTextFieldSave(true);
            }
        };
    }
    moveTools();
    fitScripts();
    chooseBackgroundOnNewScene();
    nativeSpriteScroll();

    document.querySelector('.leftpanel').setAttribute('data-title', text('sprites'));
    document.querySelector('.rightpanel').setAttribute('data-title', text('scenes'));

    // Al salir de pantalla completa el nucleo devuelve la bandera y el boton
    // de pantalla completa al escenario: los traemos de vuelta a la barra.
    // (No se agregan clases a esos botones: el nucleo compara className.)
    const bar = document.getElementById('cjr-topbar');
    const enter = UI.enterFullScreen;
    UI.enterFullScreen = function () {
        enter.apply(UI, arguments);
        bar.style.display = 'none';
    };
    const quit = UI.quitFullScreen;
    UI.quitFullScreen = function () {
        quit.apply(UI, arguments);
        bar.style.display = '';
        moveTools();
    };
}

// El nucleo estira el area de codigo hasta el borde de la ventana; la
// acortamos para que se vea su borde inferior con el mismo margen que los
// costados. (El contenido sigue usando el tamano original y se recorta.)
function fitScripts () {
    const scripts = document.getElementById('scripts');
    if (!scripts) {
        return;
    }
    const margin = 14 * scaleMultiplier;
    const height = window.innerHeight - scripts.getBoundingClientRect().top - margin;
    scripts.style.height = Math.round(height) + 'px';
}

// Agregar una escena abre la biblioteca de fondos para elegir el de la nueva
// escena (en el original agregaba una escena en blanco).
function chooseBackgroundOnNewScene () {
    const add = Thumbs.clickOnEmptyPage;
    Thumbs.clickOnEmptyPage = function (e) {
        add.apply(Thumbs, arguments);
        if (!ScratchJr.onHold) {
            UI.addBackground(e);
        }
    };
}

// Lista de personajes: el nucleo la desplaza moviendo la lista (style.top) y
// ademas el contenedor tiene scroll nativo (rueda del mouse). Mezclados, al
// volver arriba con la rueda el primer personaje quedaba cortado. Aqui todo
// usa solo el scroll nativo: mostrar el personaje elegido y arrastrar con el
// dedo mueven scrollTop.
function nativeSpriteScroll () {
    const list = () => document.getElementById('spritecc');
    UI.spriteInView = function (spr) {
        const thumb = spr && spr.thumbnail;
        const sc = list();
        if (!thumb || !sc) {
            return;
        }
        const box = sc.parentNode;
        sc.style.top = '0px';
        const top = sc.offsetTop + thumb.offsetTop;
        const bottom = top + thumb.offsetHeight;
        if (top < box.scrollTop) {
            box.scrollTop = top - sc.offsetTop;
        } else if (bottom > box.scrollTop + box.clientHeight) {
            box.scrollTop = bottom - box.clientHeight + sc.offsetTop;
        }
        UI.needsScroll();
    };
    UI.spriteScolling = function (e) {
        const pt = Events.getTargetPoint(e);
        const delta = Events.dragmousey - pt.y;
        Events.dragmousey = pt.y;
        const sc = list();
        sc.style.top = '0px';
        sc.parentNode.scrollTop += delta;
    };
}

// Guardar el proyecto como archivo .sjr (lo que antes hacia "correo" tras la
// suma para padres).
function saveFile (e) {
    if (ScratchJr.onHold) {
        return;
    }
    const input = document.querySelector('#title input');
    if (input && input.value && input.value !== Project.metadata.name) {
        UI.handleTextFieldSave(true);
    }
    ScratchJr.onHold = true;
    ScratchJr.stopStripsFromTop(e);
    Project.prepareToSave(ScratchJr.currentProject, () => {
        Alert.close();
        IO.compressProject(ScratchJr.currentProject, (fullName) => {
            ScratchJr.onHold = false;
            OS.sendSjrToShareDialog(fullName, '', '', 0);
        });
    });
}

// Area de codigo: de fondo, la imagen del personaje semitransparente (el
// nucleo mostraba solo su silueta en linea gris, que casi no se ve).
function costumeWatermark () {
    const activate = Sprite.prototype.activate;
    Sprite.prototype.activate = function () {
        const outline = this.watermark;
        if (this.svg) {
            this.watermark = this.svg;
        }
        try {
            activate.apply(this, arguments);
        } finally {
            this.watermark = outline;
        }
    };
}

// Personaje elegido en el escenario: contorno blanco mas fino (el nucleo lo
// dibuja 12 unidades mas ancho que el trazo) y semitransparente.
function softSelectionOutline () {
    SVG2Canvas.drawElementOutline = function (elem, ctx) {
        if (elem.nodeName === 'image' || elem.nodeName === 'clipPath') {
            return;
        }
        const color = window.Settings.spriteOutlineColor;
        const isImage = elem.id.indexOf('pathborder_image') > -1;
        ctx.fillStyle = (isImage || elem.getAttribute('fill') !== 'none') ? color : 'rgba(0, 0, 0,0)';
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = (Number(elem.getAttribute('stroke-width')) || 0) + 6;
        ctx.miterLimit = 2;
        ctx.linejoin = 'round';
        SVG2Canvas.processXMLnode(elem, ctx, SVG2Canvas.drawElementOutline);
    };
    const select = Sprite.prototype.select;
    Sprite.prototype.select = function () {
        select.apply(this, arguments);
        if (this.border) {
            this.border.style.opacity = '0.7';
        }
    };
}

// Miniaturas de escenas con bordes rectos: el nucleo las recorta con una
// mascara de bordes "rasgados". Una mascara blanca lisa no recorta nada.
function plainSceneThumbs () {
    const plain = document.createElement('canvas');
    plain.width = 132;
    plain.height = 99;
    const ctx = plain.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, plain.width, plain.height);
    Object.defineProperty(BlockSpecs, 'canvasMask', {get: () => plain, set: () => {}, configurable: true});
    // Lo mismo para la miniatura del proyecto que se ve en "Mis proyectos"
    Object.defineProperty(BlockSpecs, 'projectThumb', {get: () => plain, set: () => {}, configurable: true});
}

// Miniatura del proyecto para "Mis proyectos": el original la guarda en
// 192x144 y la tarjeta la muestra mas grande, asi que se veia pixelada. Se
// guarda al doble (384x288) y los personajes se achican con suavizado alto.
function sharperProjectThumbs () {
    const getThumbnailPNG = Project.getThumbnailPNG;
    Project.getThumbnailPNG = function (page, w, h, fcn) {
        return getThumbnailPNG.call(Project, page, w * 2, h * 2, fcn);
    };
    const drawSprites = Project.drawSprites;
    Project.drawSprites = function (page, scale, c) {
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        return drawSprites.apply(Project, arguments);
    };
}

if (window.scratchJrPage === 'editor') {
    sharperProjectThumbs();
    costumeWatermark();
    softSelectionOutline();
    plainSceneThumbs();
    const root = document.documentElement;
    root.classList.add('cjr');
    root.style.setProperty('--u', scaleMultiplier + 'px');
    const style = document.createElement('style');
    style.textContent = fontsCss + css;
    document.head.appendChild(style);

    document.addEventListener('DOMContentLoaded', () => {
        createTopBar(document.getElementById('frame'));
        whenReady(() => document.getElementById('go') && document.getElementById('flip'), setupBar);
    });
}
