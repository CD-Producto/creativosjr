// Ajustes de interfaz propios de la edicion web: abrir y guardar proyectos
// como archivos .sjr.
//
// En las apps nativas los proyectos se comparten por correo o AirDrop y se
// reciben con "abrir con". En un navegador eso equivale a descargar un
// archivo y a elegirlo desde el equipo.

import Localization from '../../src/utils/Localization.js';

const TEXT = {
    es: {save: 'Guardar archivo', open: 'Abrir un proyecto guardado', error: 'No se pudo abrir el archivo.'},
    en: {save: 'Save file', open: 'Open a saved project', error: 'The file could not be opened.'},
    pt: {save: 'Guardar ficheiro', open: 'Abrir um projeto guardado', error: 'Não foi possível abrir o ficheiro.'},
    'pt-br': {save: 'Salvar arquivo', open: 'Abrir um projeto salvo', error: 'Não foi possível abrir o arquivo.'},
    fr: {save: 'Enregistrer', open: 'Ouvrir un projet enregistré', error: 'Impossible d\'ouvrir le fichier.'},
    it: {save: 'Salva file', open: 'Apri un progetto salvato', error: 'Impossibile aprire il file.'},
    de: {save: 'Datei speichern', open: 'Gespeichertes Projekt öffnen', error: 'Die Datei konnte nicht geöffnet werden.'},
    ca: {save: 'Desa el fitxer', open: 'Obre un projecte desat', error: 'No s\'ha pogut obrir el fitxer.'}
};

// Textos de la barra del editor (CreativosJr). Si falta un idioma se usa ingles.
Object.assign(TEXT.es, {
    saveShort: 'Guardar', play: 'Jugar', stop: 'Detener', home: 'Mis proyectos', full: 'Pantalla completa',
    grid: 'Cuadrícula', setbkg: 'Elegir fondo', addtext: 'Agregar texto', resetall: 'Volver a empezar',
    sprites: 'Personajes', scenes: 'Escenas',
    upload: 'Subir imagen', uploadError: 'No se pudo usar esa imagen.', character: 'Personaje',
    openShort: 'Abrir archivo', language: 'Idioma', close: 'Cerrar', about: 'Acerca de CreativosJr',
    aboutStatement: 'CreativosJr es la versión de ScratchJr de Creativos Digitales para sus clases. Está basada en el ' +
        'código abierto de ScratchJr, pero no es un producto oficial de ScratchJr ni está afiliada a sus creadores.',
    aboutCreators: 'ScratchJr, un entorno de programación visual para niños pequeños, fue creado por el grupo de ' +
        'investigación DevTech de la Universidad Tufts (hoy en Boston College), el grupo Lifelong Kindergarten del ' +
        'MIT Media Lab y Playful Invention Company. Hoy lo mantienen DevTech y la Scratch Foundation, que lo ofrecen ' +
        'gratis y abierto para que todos los niños puedan aprender a programar. ¡Gracias!',
    aboutOrgs: 'ScratchJr y sus creadores', aboutLicenses: 'Licencias del software',
    aboutTrademark: 'Scratch, ScratchJr y el Gato de Scratch son marcas del MIT. Aquí solo se nombran para indicar ' +
        'el origen del código.', hello: '¡Hola! ¿Qué vamos a crear hoy?',
    newProject: 'Nuevo proyecto', rename: 'Cambiar nombre', duplicate: 'Duplicar', download: 'Descargar archivo',
    delete: 'Eliminar', cancel: 'Cancelar', deleteAsk: '¿Eliminar el proyecto «%s»?', copyName: '%s (copia)'
});
Object.assign(TEXT.en, {
    saveShort: 'Save', play: 'Play', stop: 'Stop', home: 'My projects', full: 'Full screen',
    grid: 'Grid', setbkg: 'Choose background', addtext: 'Add text', resetall: 'Start over',
    sprites: 'Characters', scenes: 'Scenes',
    upload: 'Upload image', uploadError: 'That image could not be used.', character: 'Character',
    openShort: 'Open file', language: 'Language', close: 'Close', about: 'About CreativosJr',
    aboutStatement: 'CreativosJr is the version of ScratchJr that Creativos Digitales uses in its classes. It is ' +
        'based on the open-source ScratchJr code, but it is not an official ScratchJr product and is not affiliated ' +
        'with its creators.',
    aboutCreators: 'ScratchJr, a visual programming environment for young children, was created by the DevTech ' +
        'Research Group at Tufts University (now at Boston College), the Lifelong Kindergarten Group at the MIT Media ' +
        'Lab and Playful Invention Company. It is now run by DevTech and the Scratch Foundation, who keep it free and ' +
        'open so every child can learn to code. Thank you!',
    aboutOrgs: 'ScratchJr and its creators', aboutLicenses: 'Software licenses',
    aboutTrademark: 'Scratch, ScratchJr and the Scratch Cat are trademarks of MIT. They are named here only to ' +
        'describe where the code comes from.', hello: 'Hi! What shall we create today?',
    newProject: 'New project', rename: 'Rename', duplicate: 'Duplicate', download: 'Download file',
    delete: 'Delete', cancel: 'Cancel', deleteAsk: 'Delete the project “%s”?', copyName: '%s (copy)'
});
// Editor de pintura (platform/web/paint.js)
Object.assign(TEXT.es, {
    paintShapes: 'Formas', paintSize: 'Grosor', paintColors: 'Colores', paintDone: 'Listo', undo: 'Deshacer',
    redo: 'Rehacer', draw: 'Dibujar', path: 'Lápiz', ellipse: 'Círculo', rect: 'Rectángulo', tri: 'Triángulo',
    select: 'Mover', paintbucket: 'Rellenar', rotate: 'Girar', stamper: 'Duplicar', scissors: 'Cortar',
    camera: 'Foto',
    hintSelect: 'Toca una forma y arrástrala para moverla',
    hintPaintbucket: 'Elige un color y toca una forma para pintarla',
    hintRotate: 'Toca una forma y arrástrala para girarla',
    hintStamper: 'Toca una forma para duplicarla',
    hintScissors: 'Toca una forma para quitarla',
    hintCamera: 'Toca una forma para ponerle una foto',
    paintBack: 'Volver', discardAsk: '¿Salir sin guardar los cambios del dibujo?', keepDrawing: 'Seguir dibujando',
    discardLeave: 'Salir sin guardar'
});
Object.assign(TEXT.en, {
    paintShapes: 'Shapes', paintSize: 'Size', paintColors: 'Colors', paintDone: 'Done', undo: 'Undo',
    redo: 'Redo', draw: 'Draw', path: 'Pencil', ellipse: 'Circle', rect: 'Rectangle', tri: 'Triangle',
    select: 'Move', paintbucket: 'Fill', rotate: 'Rotate', stamper: 'Duplicate', scissors: 'Cut',
    camera: 'Photo',
    hintSelect: 'Tap a shape and drag it to move it',
    hintPaintbucket: 'Pick a color and tap a shape to fill it',
    hintRotate: 'Tap a shape and drag it to turn it',
    hintStamper: 'Tap a shape to duplicate it',
    hintScissors: 'Tap a shape to remove it',
    hintCamera: 'Tap a shape to put a photo in it',
    paintBack: 'Back', discardAsk: 'Leave without saving your drawing?', keepDrawing: 'Keep drawing',
    discardLeave: 'Leave without saving'
});
Object.assign(TEXT.pt, {saveShort: 'Guardar', sprites: 'Personagens', scenes: 'Cenas'});
Object.assign(TEXT['pt-br'], {saveShort: 'Salvar', sprites: 'Personagens', scenes: 'Cenas'});

export function text (key) {
    const locale = String(Localization.currentLocale || 'en').toLowerCase();
    const table = TEXT[locale] || TEXT[locale.split('-')[0]] || TEXT.en;
    return table[key] || TEXT.en[key];
}

// Espera a que el nucleo haya creado un elemento (lo hace al terminar de cargar).
function whenReady (id, callback, attempts = 100) {
    const element = document.getElementById(id);
    if (element) {
        callback(element);
    } else if (attempts > 0) {
        setTimeout(() => whenReady(id, callback, attempts - 1), 200);
    }
}

// Editor: en la ficha del proyecto, un solo boton que descarga el archivo
// (en lugar de "correo" y "AirDrop", que no existen en un navegador).
function adaptShareButtons (emailButton) {
    emailButton.textContent = text('save');
    emailButton.style.float = 'none';
    emailButton.style.margin = 'auto';
    // Icono de descarga en lugar del sobre de correo
    const style = document.createElement('style');
    style.textContent = 'div#infoboxShareButtonEmail::before{background-image:url(assets/ui/download-shadow.svg)}';
    document.head.appendChild(style);
    const airdrop = document.getElementById('infoboxShareButtonAirdrop');
    if (airdrop) {
        airdrop.remove();
    }
}

window.addEventListener('load', () => {
    if (window.scratchJrPage === 'editor') {
        whenReady('infoboxShareButtonEmail', adaptShareButtons);
    }
});
