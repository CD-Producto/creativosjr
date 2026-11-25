// Vectoriza una imagen (PNG/JPG) en el navegador, sin internet ni servicios
// externos, para que lo que suben los alumnos se pueda pintar por zonas.
//
// Pensado para dibujos de colores planos con contorno (estilo de la
// biblioteca de CreativosJr). Pasos:
//   1. Se reduce la imagen (el detalle extra solo agrega ruido) y la
//      transparencia se vuelve "todo o nada".
//   2. Paleta propia: k-means sobre los colores, uniendo los parecidos pero
//      conservando colores distintos aunque ocupen poco (boca, brillos).
//   3. Limpieza: las manchitas de pocos pixeles pasan al color vecino mas
//      comun. Asi no quedan puntitos ni agujeros.
//   4. ImageTracer (dominio publico) traza el contorno de cada zona de color
//      y los contornos se suavizan con curvas continuas.
//   5. Las zonas van de la mas clara a la mas oscura (el contorno del dibujo
//      queda arriba), cada una con un trazo fino de su color que tapa las
//      rendijas entre zonas vecinas.
//
// Devuelve {svg, meanError}: el SVG entra despues por svgimport.js como
// cualquier SVG; svg es null si la imagen parece una foto (no conviene).

import ImageTracer from 'imagetracerjs';

const DEFAULTS = {
    size: 640, // lado mayor de la imagen que se traza
    colors: 16, // colores iniciales del k-means
    merge: 26, // distancia (RGB) bajo la cual dos colores se unen
    minShare: 0.0004, // un color debe cubrir al menos esta fraccion
    minIsland: 14, // manchas menores (en pixeles) pasan al color vecino
    ltres: 1, // tolerancia de lineas y curvas del trazado
    qtres: 1,
    maxError: 12 // error medio de color (0-441) por encima del cual es una foto
};

const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function nearest (palette, c) {
    let best = 0;
    let bd = Infinity;
    for (let k = 0; k < palette.length; k++) {
        const d = dist2(palette[k], c);
        if (d < bd) {
            bd = d;
            best = k;
        }
    }
    return best;
}

// k-means sobre una muestra de los pixeles opacos
function buildPalette (pixels, opts) {
    const step = Math.max(1, Math.floor(pixels.length / 40000));
    const sample = [];
    for (let i = 0; i < pixels.length; i += step) {
        sample.push(pixels[i]);
    }
    // Semillas k-means++ deterministas (siempre el mas lejano)
    const centers = [sample[0]];
    const dmin = sample.map((p) => dist2(p, centers[0]));
    while (centers.length < opts.colors) {
        let far = 0;
        for (let i = 1; i < sample.length; i++) {
            if (dmin[i] > dmin[far]) {
                far = i;
            }
        }
        if (dmin[far] < 16) {
            break;
        }
        centers.push(sample[far]);
        for (let i = 0; i < sample.length; i++) {
            dmin[i] = Math.min(dmin[i], dist2(sample[i], sample[far]));
        }
    }
    let palette = centers.map((c) => c.slice());
    for (let iter = 0; iter < 8; iter++) {
        const acc = palette.map(() => [0, 0, 0, 0]);
        for (const p of sample) {
            const a = acc[nearest(palette, p)];
            a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++;
        }
        palette = acc.filter((a) => a[3]).map((a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3], a[3]]);
    }
    // Unir colores parecidos (el mas frecuente se queda)
    palette.sort((a, b) => b[3] - a[3]);
    const merged = [];
    for (const c of palette) {
        const twin = merged.find((m) => dist2(m, c) < opts.merge * opts.merge);
        if (twin) {
            twin[3] += c[3];
        } else {
            merged.push(c.slice());
        }
    }
    const total = sample.length;
    return merged.filter((c) => c[3] / total >= opts.minShare).map((c) => c.slice(0, 3).map(Math.round));
}

// Manchas chicas al color vecino mas comun (relleno por inundacion)
function removeIslands (idx, w, h, minIsland) {
    const seen = new Uint8Array(w * h);
    const stack = [];
    const region = [];
    for (let start = 0; start < w * h; start++) {
        if (seen[start]) {
            continue;
        }
        const color = idx[start];
        region.length = 0;
        stack.push(start);
        seen[start] = 1;
        const around = new Map();
        while (stack.length) {
            const p = stack.pop();
            region.push(p);
            const x = p % w;
            const y = (p - x) / w;
            const ns = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
            for (const q of ns) {
                if (q < 0) {
                    continue;
                }
                if (idx[q] === color) {
                    if (!seen[q]) {
                        seen[q] = 1;
                        stack.push(q);
                    }
                } else {
                    around.set(idx[q], (around.get(idx[q]) || 0) + 1);
                }
            }
        }
        if (region.length < minIsland && around.size) {
            let to = color;
            let most = 0;
            for (const [c, n] of around) {
                if (n > most) {
                    most = n;
                    to = c;
                }
            }
            for (const p of region) {
                idx[p] = to;
            }
        }
    }
}

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

export function vectorize (img, options = {}) {
    const opts = Object.assign({}, DEFAULTS, options);
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const s = Math.min(1, opts.size / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * s));
    const h = Math.max(1, Math.round(ih * s));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const pixels = [];
    for (let i = 0; i < w * h; i++) {
        if (data[i * 4 + 3] >= 128) {
            pixels.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
        }
    }
    if (!pixels.length) {
        return {svg: null, meanError: 0};
    }
    const palette = buildPalette(pixels, opts);
    const T = palette.length; // indice de "transparente"
    const idx = new Int32Array(w * h);
    let error = 0;
    for (let i = 0; i < w * h; i++) {
        if (data[i * 4 + 3] < 128) {
            idx[i] = T;
        } else {
            const c = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
            idx[i] = nearest(palette, c);
            error += Math.sqrt(dist2(c, palette[idx[i]]));
        }
    }
    // Una foto no se parece a su version con pocos colores: mejor como imagen
    const meanError = error / pixels.length;
    if (meanError > opts.maxError) {
        return {svg: null, meanError};
    }
    removeIslands(idx, w, h, opts.minIsland);

    // Formato de ImageTracer: matriz con un borde de -1
    const array = [];
    for (let y = -1; y <= h; y++) {
        const row = new Array(w + 2).fill(-1);
        if (y >= 0 && y < h) {
            for (let x = 0; x < w; x++) {
                row[x + 1] = idx[y * w + x];
            }
        }
        array.push(row);
    }
    const tracer = ImageTracer;
    const traceOpts = tracer.checkoptions({ltres: opts.ltres, qtres: opts.qtres, pathomit: 0, rightangleenhance: false});
    const layers = tracer.batchtracelayers(
        tracer.batchinternodes(tracer.batchpathscan(tracer.layering({array, palette: new Array(T + 1).fill(null)}), 0), traceOpts),
        traceOpts.ltres, traceOpts.qtres);

    // Capas: de la mas clara a la mas oscura (el contorno queda arriba)
    const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    const order = palette.map((c, k) => k).sort((a, b) => lum(palette[b]) - lum(palette[a]));
    const darkest = order[order.length - 1];
    let body = '';
    for (const k of order) {
        const color = hex(palette[k]);
        // Trazo fino del mismo color: tapa las rendijas entre zonas vecinas.
        // (Con relleno y trazo iguales, el balde del editor cambia los dos.)
        const stroke = ` stroke="${color}" stroke-width="${k === darkest ? 1.2 : 0.8}" stroke-linejoin="round"`;
        for (let p = 0; p < layers[k].length; p++) {
            const path = layers[k][p];
            if (path.isholepath) {
                continue;
            }
            const d = pathData(path, layers[k]);
            if (d) {
                body += `<path fill="${color}"${stroke} d="${d}"/>`;
            }
        }
    }
    return {svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`, meanError};
}

// Vertices de un contorno de ImageTracer: extremos de cada tramo y, en los
// tramos curvos, tambien su punto medio (para no perder la curvatura)
function contourPoints (segs) {
    const pts = [];
    for (const s of segs) {
        pts.push([s.x1, s.y1]);
        if (s.type === 'Q') {
            pts.push([(s.x1 + 2 * s.x2 + s.x3) / 4, (s.y1 + 2 * s.y2 + s.y3) / 4]);
        }
    }
    return pts;
}

// ImageTracer une tramos rectos y curvos con quiebres entre ellos (se ve
// facetado al agrandar). Aqui el contorno se rehace con curvas continuas
// (Catmull-Rom) que pasan por esos vertices; donde el giro es brusco se deja
// una esquina (puntas de cuernos, alas, sombreros).
const CORNER = Math.cos(70 * Math.PI / 180);

function smoothClosed (pts) {
    const n = pts.length;
    if (n < 3) {
        return '';
    }
    const r = (v) => Math.round(v * 100) / 100;
    const corner = pts.map((p, i) => {
        const a = pts[(i - 1 + n) % n];
        const b = pts[(i + 1) % n];
        const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
        const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
        return !lu || !lv || (ux * vx + uy * vy) / (lu * lv) < CORNER;
    });
    // tangente en cada vertice (cero en las esquinas)
    const tan = pts.map((p, i) => {
        if (corner[i]) {
            return [0, 0];
        }
        const a = pts[(i - 1 + n) % n];
        const b = pts[(i + 1) % n];
        return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
    });
    let d = `M${r(pts[0][0])},${r(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
        const p = pts[i];
        const q = pts[(i + 1) % n];
        const t1 = tan[i];
        const t2 = tan[(i + 1) % n];
        d += `C${r(p[0] + t1[0])},${r(p[1] + t1[1])} ${r(q[0] - t2[0])},${r(q[1] - t2[1])} ${r(q[0])},${r(q[1])}`;
    }
    return d + 'Z';
}

// Contorno con sus huecos. ImageTracer guarda los huecos con el mismo
// sentido que el contorno: se invierten para que la regla de relleno
// "nonzero" los deje vacios.
function pathData (path, layer) {
    let d = smoothClosed(contourPoints(path.segments));
    if (!d) {
        return '';
    }
    for (const hole of path.holechildren || []) {
        d += smoothClosed(contourPoints(layer[hole].segments).reverse());
    }
    return d;
}
