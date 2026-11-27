// Genera los sonidos propios de CreativosJr (static/sounds/cjr-*.wav).
// Son sintetizados por codigo: no dependen de grabaciones ni licencias.
// Uso: node scripts/sonidos.mjs

import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RATE = 22050;
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'static', 'sounds');

const silence = (seconds) => new Float32Array(Math.round(seconds * RATE));

// Suma una nota a la mezcla: onda, frecuencia (puede variar en el tiempo),
// volumen, ataque y caida exponencial.
function note (mix, {start = 0, dur, freq, to = freq, wave = 'sine', vol = 0.5, attack = 0.004, decay = dur / 4,
    harmonics = []}) {
    const first = Math.round(start * RATE);
    const n = Math.round(dur * RATE);
    let phase = 0;
    for (let i = 0; i < n && first + i < mix.length; i++) {
        const t = i / RATE;
        const f = freq * Math.pow(to / freq, i / n);
        phase += 2 * Math.PI * f / RATE;
        let v;
        if (wave === 'triangle') {
            v = (2 / Math.PI) * Math.asin(Math.sin(phase));
        } else {
            v = Math.sin(phase);
        }
        for (const [k, amp] of harmonics) {
            v += amp * Math.sin(phase * k);
        }
        const env = Math.min(1, t / attack) * Math.exp(-t / decay) * Math.min(1, (n - i) / (0.01 * RATE));
        mix[first + i] += v * vol * env;
    }
}

// Ruido filtrado (para "whoosh" y "puf")
function noise (mix, {start = 0, dur, vol = 0.3, from = 0.5, to = 0.05, attack = 0.02}) {
    const first = Math.round(start * RATE);
    const n = Math.round(dur * RATE);
    let low = 0;
    let seed = 7;
    for (let i = 0; i < n && first + i < mix.length; i++) {
        seed = (seed * 16807) % 2147483647;
        const white = (seed / 2147483647) * 2 - 1;
        const k = from * Math.pow(to / from, i / n);
        low += k * (white - low);
        const t = i / RATE;
        const env = Math.min(1, t / attack) * Math.pow(1 - i / n, 2);
        mix[first + i] += low * vol * env * 3;
    }
}

function wav (name, mix, peak = 0.55) {
    let max = 0;
    for (const v of mix) {
        max = Math.max(max, Math.abs(v));
    }
    const gain = max ? peak / max : 1;
    const data = Buffer.alloc(mix.length * 2);
    mix.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * gain)) * 32767), i * 2));
    const head = Buffer.alloc(44);
    head.write('RIFF', 0);
    head.writeUInt32LE(36 + data.length, 4);
    head.write('WAVEfmt ', 8);
    head.writeUInt32LE(16, 16);
    head.writeUInt16LE(1, 20);
    head.writeUInt16LE(1, 22);
    head.writeUInt32LE(RATE, 24);
    head.writeUInt32LE(RATE * 2, 28);
    head.writeUInt16LE(2, 32);
    head.writeUInt16LE(16, 34);
    head.write('data', 36);
    head.writeUInt32LE(data.length, 40);
    writeFileSync(path.join(out, name), Buffer.concat([head, data]));
    console.log(name, (mix.length / RATE).toFixed(2) + 's'); // eslint-disable-line no-console
}

const bell = [[2, 0.25], [3, 0.08]];

// Abrir una ventana (idioma, acerca de): burbuja que sube
let m = silence(0.12);
note(m, {dur: 0.12, freq: 520, to: 980, vol: 0.6, decay: 0.05});
wav('cjr-pop.wav', m, 0.45);

// Cerrar una ventana: burbuja que baja, mas suave
m = silence(0.1);
note(m, {dur: 0.1, freq: 900, to: 480, vol: 0.6, decay: 0.04});
wav('cjr-close.wav', m, 0.3);

// Nuevo proyecto: arpegio brillante hacia arriba (do-mi-sol-do)
m = silence(0.6);
[1047, 1319, 1568, 2093].forEach((f, i) => {
    note(m, {start: i * 0.07, dur: 0.4, freq: f, vol: 0.4, decay: 0.12, harmonics: bell});
});
wav('cjr-create.wav', m, 0.5);

// Abrir un proyecto: soplido que sube con una nota al final
m = silence(0.45);
noise(m, {dur: 0.3, vol: 0.25, from: 0.04, to: 0.4});
note(m, {dur: 0.28, freq: 330, to: 880, wave: 'triangle', vol: 0.25, decay: 0.2});
note(m, {start: 0.22, dur: 0.22, freq: 1319, vol: 0.35, decay: 0.07, harmonics: bell});
wav('cjr-open.wav', m, 0.5);

// Duplicar: dos burbujas seguidas
m = silence(0.24);
note(m, {dur: 0.1, freq: 600, to: 1000, vol: 0.6, decay: 0.045});
note(m, {start: 0.1, dur: 0.12, freq: 800, to: 1300, vol: 0.6, decay: 0.05});
wav('cjr-duplicate.wav', m, 0.45);

// Renombrar: "tic" corto de lapiz
m = silence(0.08);
note(m, {dur: 0.08, freq: 1760, to: 1500, vol: 0.5, decay: 0.02, harmonics: [[2, 0.2]]});
wav('cjr-rename.wav', m, 0.35);

// Descargar: dos notas que bajan (sol-do)
m = silence(0.4);
note(m, {dur: 0.25, freq: 1568, vol: 0.45, decay: 0.08, harmonics: bell});
note(m, {start: 0.1, dur: 0.3, freq: 1047, vol: 0.45, decay: 0.1, harmonics: bell});
wav('cjr-download.wav', m, 0.45);

// Eliminar: "puf" de ruido con un tono que cae
m = silence(0.35);
noise(m, {dur: 0.32, vol: 0.35, from: 0.5, to: 0.03, attack: 0.005});
note(m, {dur: 0.25, freq: 420, to: 140, wave: 'triangle', vol: 0.35, decay: 0.09});
wav('cjr-delete.wav', m, 0.5);
