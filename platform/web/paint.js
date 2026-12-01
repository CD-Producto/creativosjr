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
// - sobre la hoja, una ayuda corta segun la herramienta.
// Solo se mueven elementos de lugar: el nucleo busca las herramientas
// recorriendo los cuatro grupos por id (Paint.selectButton), asi que no
// importa en cual quede cada una, y no se les agregan clases (Paint.getClass
// reemplaza la ultima clase por on/off).

import Paint from '../../src/painteditor/Paint.js';
import Path from '../../src/painteditor/Path.js';
import Camera from '../../src/painteditor/Camera.js';
import ScratchAudio from '../../src/utils/ScratchAudio.js';
import css from './theme/paint.css';
import {text} from './ui.js';

const SHAPES = ['path', 'ellipse', 'rect', 'tri'];
const HINTS = {
    select: 'hintSelect', paintbucket: 'hintPaintbucket', rotate: 'hintRotate', stamper: 'hintStamper',
    scissors: 'hintScissors', camera: 'hintCamera'
};
let lastShape = 'path';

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
    const done = document.getElementById('donecheck');
    done.setAttribute('data-label', text('paintDone'));
    done.title = text('paintDone');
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

if (window.scratchJrPage === 'editor') {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const layout = Paint.layout;
    Paint.layout = function () {
        layout.apply(Paint, arguments);
        skin();
        showMode('path');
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
