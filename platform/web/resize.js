// Adaptacion al tamano de la ventana.
//
// El nucleo calcula todas las medidas una sola vez, al cargar la pagina
// (fue pensado para tablets, donde la pantalla no cambia). En un navegador
// la ventana si cambia: se maximiza, se gira la tablet, se cambia el zoom.
// Cuando eso pasa guardamos el proyecto y recargamos la pagina para que
// todo se vuelva a calcular con el tamano nuevo.

const PAGES = ['index', 'home', 'editor'];
const SETTLE_MS = 500; // esperar a que el usuario termine de mover la ventana
const RETRY_MS = 1000;

const initial = {width: window.innerWidth, height: window.innerHeight};
let timer = null;
let reloading = false;

function isTyping () {
    const el = document.activeElement;
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

function isOpen (id) {
    const el = document.getElementById(id);
    return !!el && /\bappear\b/.test(el.className);
}

// No interrumpir al nino a mitad de un dibujo, de escribir un nombre o de
// elegir un personaje: se espera a que termine.
function isBusy () {
    if (isTyping() || isOpen('paintframe') || isOpen('libframe')) {
        return true;
    }
    const editor = window.ScratchJr;
    return window.scratchJrPage === 'editor' && !!editor && editor.onHold;
}

function reload () {
    reloading = true;
    const page = window.scratchJrPage;
    if (page === 'index') {
        // "back" evita repetir la animacion de bienvenida
        window.location.href = 'index.html?back=yes';
    } else if (page === 'editor' && window.ScratchJr && window.ScratchJr.saveProject) {
        window.ScratchJr.saveProject(null, () => window.location.reload());
    } else {
        window.location.reload();
    }
}

function check () {
    timer = null;
    if (reloading) {
        return;
    }
    const widthChanged = Math.abs(window.innerWidth - initial.width) > 1;
    const heightChanged = Math.abs(window.innerHeight - initial.height) > 1;
    if (!widthChanged && !heightChanged) {
        return;
    }
    // En telefonos y tablets el alto cambia solo: aparece el teclado o se
    // esconde la barra del navegador. Eso no es un cambio de pantalla.
    const touchDevice = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (touchDevice && !widthChanged) {
        return;
    }
    if (isBusy()) {
        timer = setTimeout(check, RETRY_MS);
        return;
    }
    reload();
}

if (window.top === window && PAGES.indexOf(window.scratchJrPage) > -1) {
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(check, SETTLE_MS);
    });
}
