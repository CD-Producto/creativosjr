// Reproduccion de sonidos con Web Audio.

import * as files from './files.js';

let context = null;
const buffers = {}; // nombre -> AudioBuffer
const playing = {}; // nombre -> AudioBufferSourceNode

export function audioContext () {
    if (!context) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        context = new AudioContextClass();
    }
    return context;
}

// Los navegadores solo permiten sonar despues de un gesto del usuario.
function unlock () {
    if (context && context.state === 'suspended') {
        context.resume().catch(() => {});
    }
}
['pointerdown', 'touchend', 'mousedown', 'keydown'].forEach((type) => {
    window.addEventListener(type, unlock, true);
});

export function decode (arrayBuffer) {
    const ctx = audioContext();
    return new Promise((resolve, reject) => {
        // La forma con callbacks funciona tambien en Safari antiguo.
        const result = ctx.decodeAudioData(arrayBuffer, resolve, reject);
        if (result && result.catch) {
            result.catch(reject);
        }
    });
}

async function load (dir, name) {
    if (dir === 'Documents') {
        const bytes = await files.read(name);
        if (bytes) {
            return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        }
    }
    // 'HTML5/' es la carpeta de recursos dentro de la app nativa; en la web
    // esos recursos estan junto a la pagina.
    const base = dir === 'Documents' ? '' : dir.replace(/^HTML5\//, '');
    const response = await fetch(base + name);
    if (!response.ok) {
        throw new Error('Sonido no encontrado: ' + base + name);
    }
    return response.arrayBuffer();
}

export async function register (dir, name) {
    try {
        if (!buffers[name]) {
            buffers[name] = await decode(await load(dir, name));
        }
        return name + ',' + buffers[name].duration;
    } catch (e) {
        console.warn('No se pudo cargar el sonido', name, e); // eslint-disable-line no-console
        return 'error';
    }
}

export function registerBuffer (name, buffer) {
    buffers[name] = buffer;
}

function soundDone (name) {
    if (window.OS && window.OS.soundDone) {
        window.OS.soundDone(name);
    }
}

export function play (name) {
    stop(name);
    const buffer = buffers[name];
    if (!buffer) {
        // Avisar igualmente para que el programa del nino siga avanzando.
        setTimeout(() => soundDone(name), 1);
        return name + ' not found';
    }
    const ctx = audioContext();
    unlock();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
        if (playing[name] === source) {
            delete playing[name];
            soundDone(name);
        }
    };
    playing[name] = source;
    source.start();
    return name + ' played';
}

export function stop (name) {
    const source = playing[name];
    if (source) {
        delete playing[name];
        try {
            source.stop();
        } catch (e) {
            // ya habia terminado
        }
    }
    return name + ' stopped';
}
