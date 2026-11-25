// Convierte un SVG cualquiera (Canva, Illustrator, vectorizadores) en las
// figuras simples que entiende el editor de dibujo de ScratchJr.
//
// El editor solo trabaja con <path> sueltos, con el color en atributos
// (fill, stroke) y coordenadas absolutas. Los SVG de otras herramientas traen
// grupos con transformaciones, colores en CSS, degradados, circulos, arcos,
// etc. Aqui cada forma visible se pasa a un <path> con solo comandos M, L, C
// y Z, ya transformado y escalado al lugar donde va en el editor. Asi cada
// zona de color queda como una figura propia y el balde pinta solo esa zona.

const PARAMS = {M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0};
const SKIP_INSIDE = 'defs, clipPath, mask, pattern, symbol, marker, linearGradient, radialGradient';

// Lee el atributo d y devuelve comandos absolutos M, L, C, Z
export function parsePath (d) {
    const n = d.length;
    let i = 0;
    const skip = () => {
        while (i < n && /[\s,]/.test(d[i])) {
            i++;
        }
    };
    const num = () => {
        skip();
        const m = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(d.slice(i, i + 40));
        if (!m) {
            return null;
        }
        i += m[0].length;
        return parseFloat(m[0]);
    };
    const flag = () => {
        skip();
        if (d[i] === '0' || d[i] === '1') {
            return Number(d[i++]);
        }
        return null;
    };
    const out = [];
    let cmd = null;
    let x = 0, y = 0, sx = 0, sy = 0;
    let lastC = null; // ultimo punto de control cubico (para S)
    let lastQ = null; // ultimo punto de control cuadratico (para T)
    while (i < n) {
        skip();
        if (i >= n) {
            break;
        }
        if (/[A-Za-z]/.test(d[i])) {
            cmd = d[i++];
        } else if (!cmd) {
            break;
        }
        const up = cmd.toUpperCase();
        if (!(up in PARAMS)) {
            break;
        }
        const rel = cmd !== up;
        if (up === 'Z') {
            out.push(['Z']);
            x = sx;
            y = sy;
            lastC = lastQ = null;
            cmd = null;
            continue;
        }
        const a = [];
        for (let k = 0; k < PARAMS[up]; k++) {
            const v = (up === 'A' && (k === 3 || k === 4)) ? flag() : num();
            if (v === null) {
                return out;
            }
            a.push(v);
        }
        const ox = rel ? x : 0;
        const oy = rel ? y : 0;
        let c = null, q = null;
        switch (up) {
        case 'M':
            x = a[0] + ox; y = a[1] + oy; sx = x; sy = y;
            out.push(['M', x, y]);
            cmd = rel ? 'l' : 'L'; // pares siguientes son lineas
            break;
        case 'L':
            x = a[0] + ox; y = a[1] + oy;
            out.push(['L', x, y]);
            break;
        case 'H':
            x = a[0] + (rel ? x : 0);
            out.push(['L', x, y]);
            break;
        case 'V':
            y = a[0] + (rel ? y : 0);
            out.push(['L', x, y]);
            break;
        case 'C':
            out.push(['C', a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy, a[4] + ox, a[5] + oy]);
            c = [a[2] + ox, a[3] + oy];
            x = a[4] + ox; y = a[5] + oy;
            break;
        case 'S': {
            const c1 = lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
            out.push(['C', c1[0], c1[1], a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy]);
            c = [a[0] + ox, a[1] + oy];
            x = a[2] + ox; y = a[3] + oy;
            break;
        }
        case 'Q':
            q = [a[0] + ox, a[1] + oy];
            out.push(quadToCubic(x, y, q[0], q[1], a[2] + ox, a[3] + oy));
            x = a[2] + ox; y = a[3] + oy;
            break;
        case 'T':
            q = lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y];
            out.push(quadToCubic(x, y, q[0], q[1], a[0] + ox, a[1] + oy));
            x = a[0] + ox; y = a[1] + oy;
            break;
        case 'A': {
            const ex = a[5] + ox;
            const ey = a[6] + oy;
            for (const seg of arcToCubics(x, y, a[0], a[1], a[2], a[3], a[4], ex, ey)) {
                out.push(seg);
            }
            x = ex; y = ey;
            break;
        }
        }
        lastC = c;
        lastQ = q;
    }
    return out;
}

function quadToCubic (x0, y0, qx, qy, x, y) {
    return ['C', x0 + 2 / 3 * (qx - x0), y0 + 2 / 3 * (qy - y0), x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), x, y];
}

// Arco eliptico a curvas cubicas (SVG 1.1, apendice F.6)
function arcToCubics (x1, y1, rx, ry, angle, large, sweep, x2, y2) {
    if (x1 === x2 && y1 === y2) {
        return [];
    }
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    if (!rx || !ry) {
        return [['L', x2, y2]];
    }
    const phi = angle * Math.PI / 180;
    const cos = Math.cos(phi);
    const sin = Math.sin(phi);
    const dx = (x1 - x2) / 2;
    const dy = (y1 - y2) / 2;
    const x1p = cos * dx + sin * dy;
    const y1p = -sin * dx + cos * dy;
    const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lambda > 1) {
        rx *= Math.sqrt(lambda);
        ry *= Math.sqrt(lambda);
    }
    const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let k = Math.sqrt(Math.max(0, num / den));
    if (large === sweep) {
        k = -k;
    }
    const cxp = k * rx * y1p / ry;
    const cyp = -k * ry * x1p / rx;
    const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
    const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
    const ang = (ux, uy, vx, vy) => {
        const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
        return a;
    };
    const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && dt > 0) {
        dt -= 2 * Math.PI;
    } else if (sweep && dt < 0) {
        dt += 2 * Math.PI;
    }
    const parts = Math.ceil(Math.abs(dt) / (Math.PI / 2));
    const step = dt / parts;
    const kappa = 4 / 3 * Math.tan(step / 4);
    const point = (t) => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin,
        cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
    const deriv = (t) => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin,
        -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
    const segs = [];
    let t = t1;
    for (let p = 0; p < parts; p++) {
        const a = point(t);
        const da = deriv(t);
        const b = point(t + step);
        const db = deriv(t + step);
        segs.push(['C', a[0] + kappa * da[0], a[1] + kappa * da[1], b[0] - kappa * db[0], b[1] - kappa * db[1],
            p === parts - 1 ? x2 : b[0], p === parts - 1 ? y2 : b[1]]);
        t += step;
    }
    return segs;
}

const attr = (el, name) => parseFloat(el.getAttribute(name)) || 0;

// Cada forma basica como texto de path
function shapeToPath (el) {
    switch (el.tagName.toLowerCase()) {
    case 'path':
        return el.getAttribute('d') || '';
    case 'rect': {
        const x = attr(el, 'x');
        const y = attr(el, 'y');
        const w = attr(el, 'width');
        const h = attr(el, 'height');
        let rx = el.hasAttribute('rx') ? attr(el, 'rx') : attr(el, 'ry');
        let ry = el.hasAttribute('ry') ? attr(el, 'ry') : rx;
        rx = Math.min(rx, w / 2);
        ry = Math.min(ry, h / 2);
        if (!rx || !ry) {
            return `M${x},${y}H${x + w}V${y + h}H${x}Z`;
        }
        return `M${x + rx},${y}H${x + w - rx}A${rx},${ry} 0 0 1 ${x + w},${y + ry}V${y + h - ry}` +
            `A${rx},${ry} 0 0 1 ${x + w - rx},${y + h}H${x + rx}A${rx},${ry} 0 0 1 ${x},${y + h - ry}` +
            `V${y + ry}A${rx},${ry} 0 0 1 ${x + rx},${y}Z`;
    }
    case 'circle':
    case 'ellipse': {
        const cx = attr(el, 'cx');
        const cy = attr(el, 'cy');
        const rx = el.tagName === 'circle' ? attr(el, 'r') : attr(el, 'rx');
        const ry = el.tagName === 'circle' ? attr(el, 'r') : attr(el, 'ry');
        return `M${cx - rx},${cy}A${rx},${ry} 0 1 0 ${cx + rx},${cy}A${rx},${ry} 0 1 0 ${cx - rx},${cy}Z`;
    }
    case 'line':
        return `M${attr(el, 'x1')},${attr(el, 'y1')}L${attr(el, 'x2')},${attr(el, 'y2')}`;
    case 'polygon':
    case 'polyline': {
        const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        if (pts.length < 4) {
            return '';
        }
        let d = `M${pts[0]},${pts[1]}`;
        for (let k = 2; k + 1 < pts.length; k += 2) {
            d += `L${pts[k]},${pts[k + 1]}`;
        }
        return el.tagName === 'polygon' ? d + 'Z' : d;
    }
    }
    return '';
}

// Color final (con transparencia) de fill o stroke; los degradados se
// reemplazan por su color del medio.
function paintOf (value, opacity, root) {
    if (!value || value === 'none') {
        return null;
    }
    let color = value;
    const url = /url\(["']?#([^"')]+)["']?\)/.exec(value);
    if (url) {
        const grad = root.querySelector('#' + CSS.escape(url[1]));
        const stops = grad ? grad.querySelectorAll('stop') : [];
        if (!stops.length) {
            return null;
        }
        const stop = stops[Math.floor(stops.length / 2)];
        const cs = getComputedStyle(stop);
        color = cs.stopColor;
        opacity *= Number(cs.stopOpacity);
    }
    const m = /rgba?\(([^)]+)\)/.exec(color);
    if (!m) {
        return color;
    }
    const parts = m[1].split(',').map((s) => parseFloat(s));
    const alpha = (parts.length > 3 ? parts[3] : 1) * opacity;
    if (alpha <= 0.01) {
        return null;
    }
    const rgb = parts.slice(0, 3).map(Math.round).join(',');
    return alpha >= 0.99 ? `rgb(${rgb})` : `rgba(${rgb},${alpha.toFixed(2)})`;
}

function groupOpacity (el, root) {
    let o = 1;
    for (let e = el; e && e !== root; e = e.parentElement) {
        o *= Number(getComputedStyle(e).opacity);
    }
    return o;
}

const fmt = (v) => Math.round(v * 100) / 100;

// Devuelve las figuras del SVG listas para el editor, ubicadas dentro del
// recuadro box ({x, y, width, height}). fit: 'contain' (personaje, entra
// entero) o 'cover' (fondo, cubre todo).
export function svgToShapes (text, box, fit) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') {
        return [];
    }
    // Hace falta que este en la pagina para leer estilos y transformaciones
    const holder = document.createElement('div');
    holder.style.cssText = 'position:absolute;left:-10000px;top:0;width:1000px;height:1000px;opacity:0;pointer-events:none';
    const root = document.importNode(svg, true);
    root.querySelectorAll('script, foreignObject').forEach((e) => e.remove());
    holder.appendChild(root);
    document.body.appendChild(holder);
    try {
        const raw = [];
        let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
        for (const el of root.querySelectorAll('path, rect, circle, ellipse, line, polygon, polyline')) {
            if (el.closest(SKIP_INSIDE)) {
                continue;
            }
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') {
                continue;
            }
            const opacity = groupOpacity(el, root);
            const fill = paintOf(cs.fill, opacity * Number(cs.fillOpacity), root);
            const stroke = paintOf(cs.stroke, opacity * Number(cs.strokeOpacity), root);
            const width = parseFloat(cs.strokeWidth) || 0;
            if (!fill && (!stroke || !width)) {
                continue;
            }
            const ctm = el.getCTM();
            const m = ctm ? new DOMMatrix([ctm.a, ctm.b, ctm.c, ctm.d, ctm.e, ctm.f]) : new DOMMatrix();
            const segs = parsePath(shapeToPath(el));
            if (segs.length < 2) {
                continue;
            }
            for (const s of segs) {
                for (let k = 1; k + 1 < s.length; k += 2) {
                    const p = m.transformPoint(new DOMPoint(s[k], s[k + 1]));
                    s[k] = p.x;
                    s[k + 1] = p.y;
                    minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x);
                    miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y);
                }
            }
            raw.push({segs, fill, stroke: width ? stroke : null, width: width * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)),
                evenodd: cs.fillRule === 'evenodd', cap: cs.strokeLinecap, join: cs.strokeLinejoin});
        }
        if (!raw.length) {
            return [];
        }
        const w = maxx - minx || 1;
        const h = maxy - miny || 1;
        const scale = (fit === 'cover' ? Math.max : Math.min)(box.width / w, box.height / h);
        const ox = box.x + (box.width - w * scale) / 2 - minx * scale;
        const oy = box.y + (box.height - h * scale) / 2 - miny * scale;
        return raw.map((r) => {
            const d = r.segs.map((s) => s[0] + s.slice(1).map((v, k) => fmt(v * scale + (k % 2 ? oy : ox))).join(','))
                .join('');
            const shape = {d, fill: r.fill || 'none'};
            if (r.stroke) {
                shape.stroke = r.stroke;
                shape['stroke-width'] = fmt(r.width * scale);
                shape['stroke-linecap'] = r.cap;
                shape['stroke-linejoin'] = r.join;
            }
            if (r.evenodd) {
                shape['fill-rule'] = 'evenodd';
            }
            return shape;
        });
    } finally {
        holder.remove();
    }
}
