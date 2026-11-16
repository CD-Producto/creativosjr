// Compartir proyectos como archivos .sjr (el mismo formato de las apps
// nativas): exportar descargando el archivo e importar leyendolo.

import JSZip from 'jszip';
import * as files from './files.js';
import * as database from './database.js';

const EXTENSION = '.sjr';
const VERSION = 'iOSv01';
const LIBRARY_KEY = 'scratchjr-web.libraryAssets';
const zips = {}; // nombre -> Blob, a la espera de que el usuario elija compartir

export function registerLibraryAssets (version, assets) {
    try {
        localStorage.setItem(LIBRARY_KEY, String(assets || ''));
    } catch (e) {
        // sin almacenamiento local: se asume biblioteca vacia al importar
    }
}

function libraryAssets () {
    try {
        return (localStorage.getItem(LIBRARY_KEY) || '').split(',');
    } catch (e) {
        return [];
    }
}

async function assetBytes (name) {
    const bytes = await files.read(name);
    if (bytes) {
        return bytes;
    }
    const response = await fetch('svglibrary/' + name);
    if (!response.ok) {
        throw new Error('Recurso no encontrado: ' + name);
    }
    return new Uint8Array(await response.arrayBuffer());
}

// metadata: {thumbnails: [...], characters: [...], backgrounds: [...], sounds: [...]}
export async function createZip (projectData, metadata, name) {
    if (typeof metadata === 'string') {
        metadata = JSON.parse(metadata);
    }
    const zip = new JSZip();
    const project = zip.folder('project');
    project.file('data.json', projectData);
    for (const folder of Object.keys(metadata)) {
        const target = project.folder(folder);
        for (const file of metadata[folder] || []) {
            if (!file) {
                continue;
            }
            try {
                target.file(file, await assetBytes(file));
            } catch (e) {
                console.warn('No se pudo incluir', file, e); // eslint-disable-line no-console
            }
        }
    }
    const fullName = name + EXTENSION;
    zips[fullName] = await zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
    return fullName;
}

export function shareZip (fileName) {
    const blob = zips[fileName];
    if (!blob) {
        return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function baseName (path) {
    return path.substring(path.lastIndexOf('/') + 1);
}

function parentName (path) {
    const parts = path.split('/');
    return parts.length > 1 ? parts[parts.length - 2] : '';
}

// Importa un archivo .sjr (File o Blob) como un proyecto nuevo.
export async function importProject (file) {
    const zip = await JSZip.loadAsync(file);
    const dataEntry = zip.file('project/data.json');
    if (!dataEntry) {
        throw new Error('El archivo no es un proyecto valido');
    }
    const json = JSON.parse(await dataEntry.async('string'));
    const projectData = typeof json.json === 'string' ? JSON.parse(json.json) : json.json;
    const thumbnail = typeof json.thumbnail === 'string' ? JSON.parse(json.thumbnail) : json.thumbnail;

    await database.insert('projects', {
        isgift: '1',
        deleted: 'NO',
        json: JSON.stringify(projectData),
        thumbnail: JSON.stringify(thumbnail || {}),
        version: VERSION,
        name: json.name || 'Proyecto',
        mtime: String(Date.now())
    });

    const sprites = {};
    for (const pageName of projectData.pages || []) {
        const page = projectData[pageName];
        for (const spriteName of (page && page.sprites) || []) {
            const sprite = page[spriteName];
            if (sprite && sprite.md5) {
                sprites[sprite.md5] = sprite;
            }
        }
    }

    const library = libraryAssets();
    const entries = Object.keys(zip.files).filter((path) => !zip.files[path].dir);
    for (const path of entries) {
        if (!/\.(png|wav|mp3|svg)$/.test(path)) {
            continue;
        }
        const fileName = baseName(path);
        if (!(await files.exists(fileName))) {
            await files.write(fileName, await zip.files[path].async('uint8array'));
        }
        const folder = parentName(path);
        if (folder === 'thumbnails' || folder === 'sounds' || library.indexOf(fileName) > -1) {
            continue;
        }
        const table = folder === 'characters' ? 'usershapes' : 'userbkgs';
        const existing = await database.query(`SELECT id FROM ${table} WHERE md5 = ?`, [fileName]);
        if (existing.length > 0) {
            continue;
        }
        const pngName = fileName.replace('.svg', '.png');
        const asset = {
            version: VERSION,
            md5: fileName,
            altmd5: pngName,
            width: '480',
            height: '360',
            ext: fileName.split('.')[1]
        };
        if (folder === 'characters') {
            const sprite = sprites[fileName];
            if (!sprite) {
                continue;
            }
            asset.width = String(sprite.w);
            asset.height = String(sprite.h);
            asset.scale = String(sprite.scale);
            asset.name = String(sprite.name);
        }
        if (!(await files.exists(pngName)) && window.ScratchJr && window.ScratchJr.makeThumb) {
            window.ScratchJr.makeThumb(fileName, Number(asset.width), Number(asset.height));
        }
        await database.insert(table, asset);
    }

    if (window.Lobby && window.Lobby.refresh) {
        // El lobby ignora los refrescos durante el segundo posterior a dibujarse
        // (proteccion contra dobles toques); aqui el refresco si es necesario.
        window.Lobby.busy = false;
        window.Lobby.refresh();
    }
}

// Abre el selector de archivos del sistema para importar un proyecto.
export function pickAndImport () {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = EXTENSION + ',application/zip';
        input.onchange = () => {
            if (!input.files || !input.files[0]) {
                resolve(false);
                return;
            }
            importProject(input.files[0]).then(() => resolve(true), reject);
        };
        input.click();
    });
}

// Arrastrar un .sjr sobre la ventana tambien lo importa.
window.addEventListener('dragover', (event) => {
    event.preventDefault();
});
window.addEventListener('drop', (event) => {
    event.preventDefault();
    const dropped = event.dataTransfer && event.dataTransfer.files;
    for (const file of dropped || []) {
        if (file.name.toLowerCase().endsWith(EXTENSION)) {
            importProject(file).catch((e) => {
                console.error('No se pudo importar el proyecto', e); // eslint-disable-line no-console
            });
        }
    }
});
