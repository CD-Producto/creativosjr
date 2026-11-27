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

// Abrir o crear un proyecto: dos notas rapidas hacia arriba (sol-do), corto
// para que termine antes de pasar al editor
m = silence(0.2);
note(m, {dur: 0.09, freq: 1568, vol: 0.45, decay: 0.04, harmonics: bell});
note(m, {start: 0.06, dur: 0.14, freq: 2093, vol: 0.45, decay: 0.05, harmonics: bell});
wav('cjr-open.wav', m, 0.45);

// Duplicar: "clic-clac" de copia, dos golpecitos de madera iguales
m = silence(0.18);
note(m, {dur: 0.05, freq: 1200, to: 1000, wave: 'triangle', vol: 0.5, decay: 0.012, harmonics: [[2.7, 0.3]]});
note(m, {start: 0.09, dur: 0.06, freq: 1450, to: 1200, wave: 'triangle', vol: 0.5, decay: 0.014,
    harmonics: [[2.7, 0.3]]});
wav('cjr-duplicate.wav', m, 0.4);

// Descargar: dos notas que bajan (sol-do)
m = silence(0.4);
note(m, {dur: 0.25, freq: 1568, vol: 0.45, decay: 0.08, harmonics: bell});
note(m, {start: 0.1, dur: 0.3, freq: 1047, vol: 0.45, decay: 0.1, harmonics: bell});
wav('cjr-download.wav', m, 0.45);

// Eliminar: soplido suave que se apaga, sin golpe
m = silence(0.3);
noise(m, {dur: 0.28, vol: 0.2, from: 0.12, to: 0.02, attack: 0.03});
note(m, {dur: 0.22, freq: 520, to: 300, vol: 0.25, attack: 0.02, decay: 0.08});
wav('cjr-delete.wav', m, 0.3);
