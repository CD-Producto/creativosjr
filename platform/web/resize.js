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

// Al recargar por un cambio de tamano no se muestra el telon gris de "cargando":
// el editor reaparece directamente, con menos parpadeo.
const QUIET_KEY = 'scratchjr-web.quietReload';

function quietStart () {
    let quiet = false;
    try {
        quiet = window.sessionStorage.getItem(QUIET_KEY) === '1';
        window.sessionStorage.removeItem(QUIET_KEY);
    } catch (e) {
        return;
    }
    if (!quiet || window.scratchJrPage !== 'editor') {
        return;
    }
    const style = document.createElement('style');
    style.textContent = '#backdrop, #modaldialog {opacity: 0 !important;}';
    document.head.appendChild(style);
    // El telon vuelve a la normalidad cuando el proyecto termino de cargar
    // (el nucleo lo oculta), para que sirva en los demas dialogos.
    let attempts = 100;
    const timer = setInterval(() => {
        const backdrop = document.getElementById('backdrop');
        if ((backdrop && backdrop.style.display === 'none') || --attempts <= 0) {
            clearInterval(timer);
            style.remove();
        }
    }, 200);
}

function reload () {
    reloading = true;
    const page = window.scratchJrPage;
    try {
        window.sessionStorage.setItem(QUIET_KEY, '1');
    } catch (e) {
        // sin almacenamiento de sesion: se recarga con el telon normal
    }
    if (page === 'editor' && window.ScratchJr && window.ScratchJr.saveProject) {
        window.ScratchJr.saveProject(null, () => window.location.reload());
    } else {
        window.location.reload();
    }
}

function rescaleHome () {
    initial.width = window.innerWidth;
    initial.height = window.innerHeight;
    const scale = Math.min(window.innerHeight, window.innerWidth * 768 / 1024) / 768;
    window.scaleMultiplier = scale;
    document.documentElement.style.setProperty('--u', scale + 'px');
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
    // Mis proyectos se dibuja con nuestra hoja de estilos, medida en --u:
    // alcanza con recalcularla, sin recargar (asi no se corta el video de
    // entrada cuando el navegador acomoda la ventana al abrir).
    if (window.scratchJrPage === 'home') {
        rescaleHome();
        return;
    }
    if (isBusy()) {
        timer = setTimeout(check, RETRY_MS);
        return;
    }
    reload();
}

if (window.top === window && PAGES.indexOf(window.scratchJrPage) > -1) {
    quietStart();
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(check, SETTLE_MS);
    });
}
