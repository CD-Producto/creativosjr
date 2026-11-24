// Ajustes de interfaz propios de la edicion web: abrir y guardar proyectos
// como archivos .sjr.
//
// En las apps nativas los proyectos se comparten por correo o AirDrop y se
// reciben con "abrir con". En un navegador eso equivale a descargar un
// archivo y a elegirlo desde el equipo.

import Localization from '../../src/utils/Localization.js';
import * as share from './share.js';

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
    upload: 'Subir imagen', uploadError: 'No se pudo usar esa imagen.', character: 'Personaje'
});
Object.assign(TEXT.en, {
    saveShort: 'Save', play: 'Play', stop: 'Stop', home: 'My projects', full: 'Full screen',
    grid: 'Grid', setbkg: 'Choose background', addtext: 'Add text', resetall: 'Start over',
    sprites: 'Characters', scenes: 'Scenes',
    upload: 'Upload image', uploadError: 'That image could not be used.', character: 'Character'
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

// Lobby: boton "abrir proyecto" en la barra superior, junto al engranaje.
function addOpenButton () {
    const vh = window.css_vh;
    const list = document.createElement('ul');
    list.className = 'reference';
    list.id = 'openproject';
    list.style.right = vh(31);

    const item = document.createElement('li');
    item.id = 'opentab';
    item.title = text('open');
    item.style.cursor = 'pointer';

    const icon = document.createElement('span');
    icon.style.cssText = 'display:block;padding:0;margin:auto;background:url(assets/lobby/openOff.svg);' +
        'background-size:101%;width:' + vh(12.63) + ';height:' + vh(10.03) + ';';

    item.appendChild(icon);
    list.appendChild(item);
    document.getElementById('topbar').appendChild(list);

    item.onclick = () => {
        // Al terminar, el lobby se actualiza solo y muestra el proyecto abierto
        share.pickAndImport().catch((e) => {
            console.error('No se pudo importar el proyecto', e); // eslint-disable-line no-console
            window.alert(text('error'));
        });
    };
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
    if (window.scratchJrPage === 'home') {
        // 'scrollarea' existe cuando el lobby ya cargo idioma y proyectos
        whenReady('scrollarea', addOpenButton);
    } else if (window.scratchJrPage === 'editor') {
        whenReady('infoboxShareButtonEmail', adaptShareButtons);
    }
});
