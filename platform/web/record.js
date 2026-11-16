// Grabacion de sonidos con el microfono. Se guarda como WAV para que los
// proyectos sigan siendo compatibles con las apps nativas de ScratchJr.

import * as files from './files.js';
import {audioContext, registerBuffer} from './audio.js';

let stream = null;
let sourceNode = null;
let processor = null;
let chunks = [];
let level = 0;
let fileName = null;
let wavBytes = null;
let playback = null;

function newName () {
    const stamp = Date.now().toString(16);
    const random = Math.floor(Math.random() * 0xffffff).toString(16);
    return 'rec' + stamp + random + '.wav';
}

function releaseMicrophone () {
    if (processor) {
        processor.onaudioprocess = null;
        processor.disconnect();
        processor = null;
    }
    if (sourceNode) {
        sourceNode.disconnect();
        sourceNode = null;
    }
    if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
    }
    level = 0;
}

function encodeWav (samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeText = (offset, text) => {
        for (let i = 0; i < text.length; i++) {
            view.setUint8(offset + i, text.charCodeAt(i));
        }
    };
    writeText(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeText(8, 'WAVE');
    writeText(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, 'data');
    view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Uint8Array(buffer);
}

// Devuelve el nombre del archivo que tendra la grabacion, o '-1' si no hay microfono.
export async function start () {
    stopPlay();
    releaseMicrophone();
    chunks = [];
    wavBytes = null;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return '-1';
    }
    try {
        stream = await navigator.mediaDevices.getUserMedia({audio: true});
    } catch (e) {
        console.warn('Microfono no disponible', e); // eslint-disable-line no-console
        return '-1';
    }
    const ctx = audioContext();
    if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
    }
    sourceNode = ctx.createMediaStreamSource(stream);
    processor = ctx.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(input));
        let sum = 0;
        for (let i = 0; i < input.length; i++) {
            sum += input[i] * input[i];
        }
        level = Math.min(1, Math.sqrt(sum / input.length) * 4);
    };
    sourceNode.connect(processor);
    // El nodo solo procesa audio si esta conectado a la salida; no escribe
    // nada en ella, asi que no se oye el microfono por los parlantes.
    processor.connect(ctx.destination);
    fileName = newName();
    return fileName;
}

export function volume () {
    return level;
}

export function stop () {
    if (!stream) {
        return '1';
    }
    const sampleRate = audioContext().sampleRate;
    releaseMicrophone();
    let length = 0;
    chunks.forEach((chunk) => {
        length += chunk.length;
    });
    const samples = new Float32Array(length);
    let offset = 0;
    chunks.forEach((chunk) => {
        samples.set(chunk, offset);
        offset += chunk.length;
    });
    chunks = [];
    wavBytes = encodeWav(samples, sampleRate);
    const buffer = audioContext().createBuffer(1, Math.max(1, samples.length), sampleRate);
    buffer.getChannelData(0).set(samples);
    playback = {buffer: buffer, source: null};
    return '1';
}

// Reproduce la grabacion y devuelve su duracion en segundos.
export function startPlay () {
    if (!playback) {
        return '-1';
    }
    stopPlay();
    const ctx = audioContext();
    const source = ctx.createBufferSource();
    source.buffer = playback.buffer;
    source.connect(ctx.destination);
    source.start();
    playback.source = source;
    return playback.buffer.duration;
}

export function stopPlay () {
    if (playback && playback.source) {
        try {
            playback.source.stop();
        } catch (e) {
            // ya habia terminado
        }
        playback.source = null;
    }
    return '1';
}

// Cierra el grabador; con keep = 'YES' guarda la grabacion en los archivos del usuario.
export async function close (keep) {
    const save = String(keep).toLowerCase() !== 'no';
    stopPlay();
    if (stream) {
        stop();
    }
    if (save && wavBytes && fileName) {
        await files.write(fileName, wavBytes);
        registerBuffer(fileName, playback.buffer);
    }
    wavBytes = null;
    playback = null;
    return save ? '1' : '-1';
}
