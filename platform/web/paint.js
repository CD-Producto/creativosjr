// Piel de CreativosJr para el editor de pintura (propuesta E,
// docs/diseno/pintura.html?v=e). Los estilos estan en theme/paint.css.
//
// El nucleo arma el editor una sola vez (Paint.layout). Despues de eso:
// - el panel izquierdo ("Dibujar") junta las formas, el grosor y los colores,
//   con un titulo para cada seccion;
// - el panel derecho queda: mover y rellenar | girar, duplicar y cortar | foto.
// Solo se mueven elementos de lugar: el nucleo busca las herramientas
// recorriendo los cuatro grupos por id (Paint.selectButton), asi que no
// importa en cual quede cada una, y no se les agregan clases (Paint.getClass
// reemplaza la ultima clase por on/off).

import Paint from '../../src/painteditor/Paint.js';
import css from './theme/paint.css';
import {text} from './ui.js';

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

function skin () {
    const left = document.getElementById('paintpalette');
    const shapes = document.getElementById('painttools');
    const sizes = document.getElementById('sizeSelector');
    const colors = document.querySelector('#paintframe .swatchpalette-container');
    if (!left || !shapes || !sizes || !colors) {
        return;
    }
    left.insertBefore(label('paintDraw'), shapes);
    left.insertBefore(label('paintSize'), sizes);
    left.appendChild(label('paintColors'));
    left.appendChild(colors);

    // El balde, justo debajo de mover (es la herramienta que mas se usa)
    const select = document.getElementById('selectortools');
    const edit = document.getElementById('edittools');
    const rotate = toolOf('rotate');
    const bucket = toolOf('paintbucket');
    if (rotate && edit) {
        edit.insertBefore(rotate, edit.firstChild);
    }
    if (bucket && select) {
        select.appendChild(bucket);
    }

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
    };
    let timer = null;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(fitToWindow, 150);
    });
}
