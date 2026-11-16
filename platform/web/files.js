// Archivos del usuario (equivalente a la carpeta Documents de la app nativa).

import md5 from 'blueimp-md5';
import * as store from './store.js';
import * as database from './database.js';

export function base64ToBytes (base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

export function bytesToBase64 (bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

export async function read (name) {
    const value = await store.get('files', name);
    if (!value) {
        return null;
    }
    return value instanceof Uint8Array ? value : new Uint8Array(value);
}

export function write (name, bytes) {
    return store.put('files', name, bytes).then(() => name);
}

export function remove (name) {
    return store.remove('files', name);
}

export async function exists (name) {
    return (await store.get('files', name)) !== undefined;
}

export function list () {
    return store.keys('files');
}

// Guarda contenido con un nombre derivado de su hash (como la app nativa).
export function writeHashed (base64, extension) {
    return write(md5(base64) + '.' + extension, base64ToBytes(base64));
}

export function hash (text) {
    return md5(text);
}

// Copia un recurso incluido en la app (biblioteca o ejemplos) a los archivos
// del usuario, para que el proyecto siga abriendo aunque el recurso cambie.
export async function duplicateFromApp (path, name) {
    if (await exists(name)) {
        return;
    }
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error('No se pudo copiar ' + path);
    }
    await write(name, new Uint8Array(await response.arrayBuffer()));
}

// Borra los archivos de un tipo que ningun proyecto ni biblioteca del usuario usa.
export async function cleanAssets (extension) {
    const suffix = '.' + extension;
    for (const name of await list()) {
        if (typeof name !== 'string' || !name.endsWith(suffix)) {
            continue;
        }
        const inProjects = await database.query('SELECT ID FROM PROJECTS WHERE JSON LIKE ?', ['%' + name + '%']);
        if (inProjects.length > 0) {
            continue;
        }
        const inShapes = await database.query('SELECT ID FROM USERSHAPES WHERE MD5 = ?', [name]);
        if (inShapes.length > 0) {
            continue;
        }
        const inBackgrounds = await database.query('SELECT ID FROM USERBKGS WHERE MD5 = ?', [name]);
        if (inBackgrounds.length > 0) {
            continue;
        }
        await remove(name);
    }
}
