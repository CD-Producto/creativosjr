// Piel de CreativosJr para el editor de pintura (propuesta E,
// docs/diseno/pintura.html?v=e). Los estilos estan en theme/paint.css.
//
// El nucleo arma el editor una sola vez (Paint.layout). Despues de eso:
// - a la izquierda, las herramientas: dibujar, rellenar y mover | girar,
//   duplicar y cortar | foto. "Dibujar" es un boton propio que vuelve a la
//   ultima forma usada;
// - a la derecha, las opciones: formas, grosor y colores. Formas y grosor
//   se atenuan si no se esta dibujando (tocarlas vuelve a dibujar); los
//   colores sirven siempre (el nucleo pasa solo a rellenar al elegir uno);
// - sobre la hoja, una ayuda corta segun la herramienta;
// - en la barra, un boton Volver (arriba a la izquierda) que cierra sin
//   guardar, preguntando antes si el dibujo tiene cambios.
// Solo se mueven elementos de lugar: el nucleo busca las herramientas
// recorriendo los cuatro grupos por id (Paint.selectButton), asi que no
// importa en cual quede cada una, y no se les agregan clases (Paint.getClass
// reemplaza la ultima clase por on/off).

import Paint from '../../src/painteditor/Paint.js';
import Path from '../../src/painteditor/Path.js';
import Camera from '../../src/painteditor/Camera.js';
import ScratchAudio from '../../src/utils/ScratchAudio.js';
import PaintUndo from '../../src/painteditor/PaintUndo.js';
import PaintAction from '../../src/painteditor/PaintAction.js';
import ScratchJr from '../../src/editor/ScratchJr.js';
import Ghost from '../../src/painteditor/Ghost.js';
import css from './theme/paint.css';
import {text} from './ui.js';

const SHAPES = ['path', 'ellipse', 'rect', 'tri'];
const HINTS = {
    select: 'hintSelect', paintbucket: 'hintPaintbucket', rotate: 'hintRotate', stamper: 'hintStamper',
    scissors: 'hintScissors', camera: 'hintCamera'
};
let lastShape = 'path';
// Paso de deshacer donde termino de cargar el dibujo: el nucleo registra la
// carga con record(true) y cada cambio del chico con record()
let loadedAt = 0;

function label (key) {
    const el = document.createElement('div');
    el.className = 'cjr-plabel';
    el.textContent = text(key);
    return el;
}

function toolOf (key) {
    const icon = document.querySelector(`#paintframe .tool[key="${key}"]`);
    return icon && icon.parentNode;
}

// Modo actual en el marco (data-cjr-mode = draw o la herramienta), para
// que el CSS marque el boton Dibujar y atenue formas y grosor; y la ayuda.
function showMode (key) {
    const frame = document.getElementById('paintframe');
    if (!frame) {
        return;
    }
    const drawing = SHAPES.indexOf(key) > -1;
    if (drawing) {
        lastShape = key;
    }
    frame.setAttribute('data-cjr-mode', drawing ? 'draw' : key);
    const hint = document.getElementById('cjr-hint');
    if (hint) {
        hint.textContent = HINTS[key] ? text(HINTS[key]) : '';
        // Volver a mostrarla desde el principio (aunque se repita la herramienta)
        hint.classList.remove('show');
        void hint.offsetWidth;
        hint.classList.add('show');
    }
}

function startDrawing (e) {
    if (e.touches && e.touches.length > 1) {
        return;
    }
    e.preventDefault();
    if (Camera.active) {
        return;
    }
    Path.quitEditMode();
    if (e.currentTarget && e.currentTarget.id === 'cjr-draw') {
        ScratchAudio.sndFX('tap.wav');
    }
    Paint.selectButton(lastShape);
}

function drawButton () {
    const box = document.createElement('div');
    box.className = 'cjr-drawbox';
    const button = document.createElement('div');
    button.id = 'cjr-draw';
    button.title = text('draw');
    // Con ontouchstart el nucleo no toma el toque como inicio de un trazo
    button.ontouchstart = startDrawing;
    button.onmousedown = startDrawing;
    box.appendChild(button);
    return box;
}

// Cerrar sin guardar: lo mismo que hace Listo (Paint.backToProject) pero
// sin el paso de guardar.
function discard () {
    Path.quitEditMode();
    Camera.close();
    PaintAction.clearDragGroup();
    ScratchJr.unfocus();
    Paint.close();
    ScratchJr.onBackButtonCallback.pop();
}

// Para que el nucleo no tome los toques sobre nuestros elementos como el
// comienzo de un trazo (escucha en window)
function keepTouches (el) {
    const stop = (e) => e.stopPropagation();
    el.addEventListener('mousedown', stop);
    el.addEventListener('touchstart', stop);
}

function askDiscard () {
    const frame = document.getElementById('paintframe');
    const back = document.createElement('div');
    back.id = 'cjr-paintask';
    keepTouches(back);
    const box = document.createElement('div');
    box.className = 'cjr-pdialog';
    const icon = document.createElement('div');
    icon.className = 'cjr-pdialog-icon';
    const question = document.createElement('p');
    question.textContent = text('discardAsk');
    const row = document.createElement('div');
    row.className = 'cjr-pdialog-buttons';
    const keep = document.createElement('button');
    keep.className = 'cjr-keep';
    keep.textContent = text('keepDrawing');
    const leave = document.createElement('button');
    leave.className = 'cjr-leave';
    leave.textContent = text('discardLeave');
    row.appendChild(keep);
    row.appendChild(leave);
    box.appendChild(icon);
    box.appendChild(question);
    box.appendChild(row);
    back.appendChild(box);
    frame.appendChild(back);
    const close = () => back.remove();
    keep.onclick = () => {
        ScratchAudio.sndFX('tap.wav');
        close();
    };
    leave.onclick = () => {
        ScratchAudio.sndFX('tap.wav');
        close();
        discard();
    };
    back.onclick = (e) => {
        if (e.target === back) {
            close();
        }
    };
    keep.focus();
}

// Botones que actuan al soltar (como el resto de la app) y mientras se
// mantienen apretados se ven hundidos (data-pressed). Si el dedo o el
// cursor se suelta fuera del boton, no pasa nada.
function onRelease (button, action) {
    let pressed = false;
    const press = (e) => {
        if (e.touches && e.touches.length > 1) {
            return;
        }
        // Que el nucleo no lo tome como el comienzo de un trazo
        e.preventDefault();
        e.stopPropagation();
        pressed = true;
        button.setAttribute('data-pressed', '');
    };
    const release = (e) => {
        if (!pressed) {
            return;
        }
        pressed = false;
        button.removeAttribute('data-pressed');
        const point = e.changedTouches ? e.changedTouches[0] : e;
        const box = button.getBoundingClientRect();
        if (point.clientX >= box.left && point.clientX <= box.right &&
            point.clientY >= box.top && point.clientY <= box.bottom) {
            action(e);
        }
    };
    button.ontouchstart = press;
    button.onmousedown = press;
    window.addEventListener('mouseup', release, true);
    window.addEventListener('touchend', release, true);
    window.addEventListener('touchcancel', () => {
        pressed = false;
        button.removeAttribute('data-pressed');
    }, true);
}

function goBack () {
    if (Paint.saving || PaintAction.dragGroup.length > 0 || document.getElementById('cjr-paintask')) {
        return;
    }
    ScratchAudio.sndFX('tap.wav');
    // Si el dibujo cambio desde que se abrio (y no se deshizo), se pregunta
    if (PaintUndo.index > loadedAt) {
        askDiscard();
    } else {
        discard();
    }
}

function backButton () {
    const button = document.createElement('div');
    button.id = 'cjr-back';
    button.title = text('paintBack');
    onRelease(button, goBack);
    return button;
}

function skin () {
    const options = document.getElementById('paintpalette');
    const shapes = document.getElementById('painttools');
    const sizes = document.getElementById('sizeSelector');
    const colors = document.querySelector('#paintframe .swatchpalette-container');
    if (!options || !shapes || !sizes || !colors) {
        return;
    }
    const shapesLabel = label('paintShapes');
    const sizesLabel = label('paintSize');
    shapesLabel.classList.add('cjr-drawonly');
    sizesLabel.classList.add('cjr-drawonly');
    options.insertBefore(shapesLabel, shapes);
    options.insertBefore(sizesLabel, sizes);
    options.appendChild(label('paintColors'));
    options.appendChild(colors);
    // Elegir un grosor sin estar dibujando vuelve a dibujar (en captura:
    // el nucleo detiene la propagacion del toque en cada grosor)
    const sizeFirst = (e) => {
        if (document.getElementById('paintframe').getAttribute('data-cjr-mode') !== 'draw') {
            startDrawing(e);
        }
    };
    sizes.addEventListener('mousedown', sizeFirst, true);
    sizes.addEventListener('touchstart', sizeFirst, true);

    // Herramientas: dibujar, rellenar, mover | girar, duplicar, cortar | foto
    const select = document.getElementById('selectortools');
    const edit = document.getElementById('edittools');
    const rotate = toolOf('rotate');
    const bucket = toolOf('paintbucket');
    if (rotate && edit) {
        edit.insertBefore(rotate, edit.firstChild);
    }
    if (bucket && select) {
        select.insertBefore(bucket, select.firstChild);
    }
    select.parentNode.insertBefore(drawButton(), select);

    const hint = document.createElement('div');
    hint.id = 'cjr-hint';
    document.querySelector('#paintframe .workspacebkg-container').appendChild(hint);

    for (const icon of document.querySelectorAll('#paintframe .tool[key]')) {
        icon.title = text(icon.getAttribute('key'));
    }
    const top = document.querySelector('#paintframe .paintop');
    top.insertBefore(backButton(), top.firstChild);

    const done = document.getElementById('donecheck');
    done.setAttribute('data-label', text('paintDone'));
    done.title = text('paintDone');
    // Listo tambien actua al soltar (el nucleo guardaba al apretar)
    onRelease(done, (e) => Paint.backToProject(e));
    for (const key of ['undo', 'redo']) {
        const button = document.getElementById('id_p' + key);
        if (button) {
            button.title = text(key);
        }
    }
}

// La ventana cambio de tamano (o de zoom) con el editor de pintura abierto.
// resize.js no recarga en ese momento para no cortar el dibujo (recarga al
// cerrarlo), asi que el editor de pintura se reacomoda solo: recalcula su
// propia --u (la misma cuenta que scaleMultiplier) y la hoja vuelve a
// encajar en el lugar nuevo con la funcion del nucleo.
function fitToWindow () {
    const frame = document.getElementById('paintframe');
    if (!frame || !/\bappear\b/.test(frame.className)) {
        return;
    }
    const scale = Math.min(window.innerHeight, window.innerWidth * 768 / 1024) / 768;
    frame.style.setProperty('--u', scale + 'px');
    Paint.scaleToFit();
}

// Nombre del dibujo: el nucleo anula el clic sobre la hoja (preventDefault),
// asi que el campo no perdia el foco al tocar fuera y solo se confirmaba con
// Enter. Antes que el nucleo, si el campo esta activo y se toca otra cosa,
// se suelta (eso confirma el nombre, igual que Enter).
function confirmNameOnOutsideTouch (e) {
    const field = document.activeElement;
    if (field && field.tagName === 'INPUT' && field.closest('#paintframe') && e.target !== field) {
        field.blur();
    }
}

// Balde: el nucleo busca que se toco en una mascara donde cada figura esta
// pintada como se ve, asi que un trazo a mano que no se cerro (sin relleno)
// solo existe como linea, y tocar adentro no pintaba nada (habia que tocar
// la linea). Si con el balde se toca adentro del contorno de un trazo
// abierto, se le pasa ese trazo al nucleo como si se hubiera tocado su linea
// (lo rellena igual que antes). Se mira de arriba hacia abajo: si arriba
// hay otra figura en ese punto, gana esa.
function isOpenStroke (el) {
    const fill = el.getAttribute('fill');
    return el.tagName === 'path' && (fill === null || fill === 'none') && el.getAttribute('fixed') !== 'yes';
}

function pointOf (evt) {
    const touch = (evt.touches && evt.touches[0]) || (evt.changedTouches && evt.changedTouches[0]) || evt;
    return touch && touch.clientX !== undefined ? touch : null;
}

function shapesFromTop (layer) {
    return Array.from(layer.querySelectorAll('path, ellipse, rect, polygon, circle')).reverse();
}

function localPoint (shape, touch) {
    const screen = shape.getScreenCTM();
    return screen ? new DOMPoint(touch.clientX, touch.clientY).matrixTransform(screen.inverse()) : null;
}

function hasStroke (shape) {
    const stroke = shape.getAttribute('stroke');
    return stroke && stroke !== 'none' && Number(shape.getAttribute('stroke-width')) > 0 &&
        shape.getAttribute('fixed') !== 'yes';
}

// Balde sobre el borde: el nucleo siempre pinta el relleno (el borde se
// cambiaba tocando la figura con el lapiz). Si lo primero que hay en el
// punto tocado, de arriba hacia abajo, es el borde de una figura, se pinta
// ese borde; si es el relleno de una figura, sigue el nucleo.
function paintStrokes () {
    const paintRegion = PaintAction.paintRegion;
    PaintAction.paintRegion = function (evt) {
        const layer = document.getElementById('layer1');
        const touch = evt && pointOf(evt);
        if (layer && touch) {
            for (const shape of shapesFromTop(layer)) {
                const point = localPoint(shape, touch);
                if (!point || typeof shape.isPointInStroke !== 'function') {
                    continue;
                }
                if (hasStroke(shape) && shape.isPointInStroke(point)) {
                    ScratchAudio.sndFX('splash.wav');
                    shape.setAttribute('stroke', Paint.fillcolor);
                    PaintUndo.record();
                    return;
                }
                // El relleno de una figura (o el interior de un trazo abierto,
                // que se va a rellenar) tapa lo que hay debajo: sigue el nucleo
                const fill = shape.getAttribute('fill');
                if ((isOpenStroke(shape) || (fill !== null && fill !== 'none')) && shape.isPointInFill(point)) {
                    break;
                }
            }
        }
        paintRegion.apply(PaintAction, arguments);
    };
}

function fillInsideOpenStrokes () {
    const findTarget = Ghost.findTarget;
    Ghost.findTarget = function (evt) {
        const hit = findTarget.apply(Ghost, arguments);
        const layer = document.getElementById('layer1');
        if (Paint.mode !== 'paintbucket' || !evt || !layer) {
            return hit;
        }
        const touch = pointOf(evt);
        if (!touch) {
            return hit;
        }
        for (const shape of shapesFromTop(layer)) {
            if (hit && (shape === hit || hit.contains(shape))) {
                return hit;
            }
            if (!isOpenStroke(shape) || typeof shape.isPointInFill !== 'function') {
                continue;
            }
            const point = localPoint(shape, touch);
            if (point && shape.isPointInFill(point)) {
                return shape;
            }
        }
        return hit;
    };
}

if (window.scratchJrPage === 'editor') {
    fillInsideOpenStrokes();
    paintStrokes();
    window.addEventListener('mousedown', confirmNameOnOutsideTouch, true);
    window.addEventListener('touchstart', confirmNameOnOutsideTouch, true);
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const layout = Paint.layout;
    Paint.layout = function () {
        layout.apply(Paint, arguments);
        skin();
        showMode('path');
    };
    const record = PaintUndo.record;
    PaintUndo.record = function (loading) {
        record.apply(PaintUndo, arguments);
        if (loading) {
            loadedAt = PaintUndo.index;
        }
    };
    const selectButton = Paint.selectButton;
    Paint.selectButton = function (key) {
        selectButton.apply(Paint, arguments);
        showMode(key);
    };
    let timer = null;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(fitToWindow, 150);
    });
}
