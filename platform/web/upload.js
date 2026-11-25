// Subir una imagen (SVG, PNG, JPG, WebP o GIF) como personaje o como fondo.
//
// En la biblioteca de personajes y de fondos hay un boton "Subir imagen".
// Al elegir el archivo se abre el editor de dibujo con la imagen ya puesta;
// el nino la acomoda, puede dibujar encima y la guarda con el visto bueno,
// igual que un dibujo propio (queda en "mis personajes" / "mis fondos").
//
// - SVG: entra como dibujo vectorial (svgimport.js). Cada zona de color es
//   una figura y el balde pinta solo esa zona.
// - Personajes PNG/JPG de colores planos: se vectorizan en el navegador
//   (vectorize.js) y entran igual que un SVG. Los fondos no se vectorizan.
// - Fotos (o lo que no queda bien con pocos colores): entran como imagen, con
//   el formato que usa el nucleo para las fotos de la camara (un <image>
//   recortado por una figura). Como en el ScratchJr original, el balde sobre
//   una imagen la reemplaza entera por el color.

import Library from '../../src/editor/ui/Library.js';
import Paint from '../../src/painteditor/Paint.js';
import SVGTools from '../../src/painteditor/SVGTools.js';
import PaintUndo from '../../src/painteditor/PaintUndo.js';
import Ghost from '../../src/painteditor/Ghost.js';
import SVGImage from '../../src/painteditor/SVGImage.js';
import SVG2Canvas from '../../src/utils/SVG2Canvas.js';
import {gn, getIdFor, getIdForCamera} from '../../src/utils/lib.js';
import {svgToShapes} from './svgimport.js';
import {vectorize} from './vectorize.js';
import {text} from './ui.js';

// Personajes: la imagen entra en este recuadro del editor de dibujo
// (unidades del editor; en el escenario se ve a la mitad, como los demas).
const SPRITE_BOX = {width: 360, height: 320};
// Resolucion de la imagen guardada: el doble del tamano en el editor, para
// que se vea nitida en pantallas grandes sin pesar demasiado.
const DETAIL = 2;
const BKG = {width: 480, height: 360};

let libraryType = 'costumes';

function readImage (file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('imagen no valida'));
        img.src = url;
    });
}

// Recorta los bordes transparentes de un PNG (Canva suele dejar margen).
function trimmedBounds (img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const {data, width, height} = ctx.getImageData(0, 0, c.width, c.height);
    let top = height, left = width, right = -1, bottom = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > 8) {
                if (x < left) left = x;
                if (x > right) right = x;
                if (y < top) top = y;
                if (y > bottom) bottom = y;
            }
        }
    }
    if (right < 0) {
        return {x: 0, y: 0, width, height};
    }
    return {x: left, y: top, width: right - left + 1, height: bottom - top + 1};
}

// Dibuja la imagen del tamano pedido (recortando src) en un canvas.
function toCanvas (img, src, width, height) {
    const c = document.createElement('canvas');
    c.width = Math.round(width);
    c.height = Math.round(height);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, src.x, src.y, src.width, src.height, 0, 0, c.width, c.height);
    return c;
}

const toBase64 = (canvas) => canvas.toDataURL('image/png').split(',')[1];

// Silueta de la imagen (zonas no transparentes) como contorno SVG.
//
// El nucleo usa la figura que recorta la imagen para el contorno blanco del
// personaje, la zona donde se le puede hacer clic y su silueta gris en el
// area de codigo. Con un rectangulo todo eso seria un recuadro; con la
// silueta queda como un personaje dibujado.
//
// Se recorren los bordes de los pixeles opacos dejando siempre el interior
// del mismo lado: los contornos exteriores y los huecos quedan en sentidos
// opuestos y la regla de relleno "nonzero" respeta los huecos. Luego se
// simplifican los escalones (Douglas-Peucker).
function silhouette (canvas, scale, ox, oy) {
    const w = canvas.width;
    const h = canvas.height;
    const alpha = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    // Mascara con un pixel de margen para no cortar el borde suavizado
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
        solid[i] = alpha[i * 4 + 3] > 16 ? 1 : 0;
    }
    const inside = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let on = 0;
            for (let dy = -1; dy <= 1 && !on; dy++) {
                for (let dx = -1; dx <= 1 && !on; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    on = nx >= 0 && ny >= 0 && nx < w && ny < h && solid[ny * w + nx];
                }
            }
            inside[y * w + x] = on;
        }
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside[y * w + x] === 1;
    // Aristas dirigidas entre vertices de la grilla (w+1 x (h+1))
    const W = w + 1;
    const next = new Map(); // vertice -> lista de vertices siguientes
    const add = (x1, y1, x2, y2) => {
        const k = y1 * W + x1;
        if (!next.has(k)) {
            next.set(k, []);
        }
        next.get(k).push(y2 * W + x2);
    };
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (!at(x, y)) {
                continue;
            }
            if (!at(x, y - 1)) add(x, y, x + 1, y);
            if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1);
            if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1);
            if (!at(x - 1, y)) add(x, y + 1, x, y);
        }
    }
    const loops = [];
    for (const start of next.keys()) {
        while (next.get(start) && next.get(start).length) {
            const loop = [];
            let v = start;
            do {
                loop.push(v);
                const list = next.get(v);
                v = list.pop();
            } while (v !== start && next.get(v) && next.get(v).length);
            if (loop.length >= 8) {
                loops.push(loop.map((k) => [k % W, Math.floor(k / W)]));
            }
        }
    }
    const d = [];
    for (const loop of loops) {
        const pts = simplify(loop.concat([loop[0]]), 0.8);
        if (pts.length < 4) {
            continue;
        }
        const f = (p) => (ox + p[0] * scale).toFixed(1) + ',' + (oy + p[1] * scale).toFixed(1);
        d.push('M' + f(pts[0]) + pts.slice(1, -1).map((p) => 'L' + f(p)).join('') + 'Z');
    }
    return d.join('');
}

// Douglas-Peucker: quita los puntos que se apartan menos de tol de la recta
function simplify (pts, tol) {
    if (pts.length < 3) {
        return pts;
    }
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
        const [a, b] = stack.pop();
        const [ax, ay] = pts[a];
        const [bx, by] = pts[b];
        const len = Math.hypot(bx - ax, by - ay);
        let far = -1;
        let max = tol;
        for (let i = a + 1; i < b; i++) {
            // Con a y b en el mismo punto (contorno cerrado) se mide la distancia a ese punto
            const dist = len === 0 ?
                Math.hypot(pts[i][0] - ax, pts[i][1] - ay) :
                Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
            if (dist > max) {
                max = dist;
                far = i;
            }
        }
        if (far > 0) {
            keep[far] = 1;
            stack.push([a, far], [far, b]);
        }
    }
    return pts.filter((p, i) => keep[i]);
}

function nameFrom (file) {
    // Los nombres de personajes no llevan numeros ni espacios en el nucleo
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[0-9_\-\s]+/g, ' ').trim();
    return (base.charAt(0).toUpperCase() + base.slice(1)).slice(0, 20) || text('character');
}

// Espera a que el editor de dibujo termine de prepararse
function whenPaintReady (isBkg, callback, attempts = 100) {
    const layer = gn('layer1');
    const ready = layer && (!isBkg || gn('staticbkg')) && PaintUndo.index >= 0 &&
        gn('paintframe') && gn('paintframe').className.indexOf('appear') > -1;
    if (ready) {
        setTimeout(callback, 50);
    } else if (attempts > 0) {
        setTimeout(() => whenPaintReady(isBkg, callback, attempts - 1), 50);
    }
}

function rectPath (x, y, w, h) {
    return SVG2Canvas.arrayToString([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['L', x, y]]);
}

// Personaje: imagen centrada, recortada por su propia silueta
function insertSpriteImage (canvas, w, h) {
    const layer = gn('layer1');
    const x = Math.round((Paint.workspaceWidth - w) / 2);
    const y = Math.round((Paint.workspaceHeight - h) / 2);
    const d = silhouette(canvas, w / canvas.width, x, y) || rectPath(x, y, w, h);
    const base64 = toBase64(canvas);
    const id = getIdForCamera('image');
    const group = SVGTools.createGroup(layer, 'group_' + id);
    const clip = SVGTools.addChild(group, 'clipPath', {id: 'clip_' + id, clipPathUnits: 'userSpaceOnUse'});
    SVGTools.addChild(clip, 'path', {id: 'pathmask_' + id, d});
    const img = SVGTools.addChild(group, 'image', {id, x, y, width: w, height: h, 'clip-path': 'url(#clip_' + id + ')'});
    img.setAttributeNS(Paint.xmlnslink, 'xlink:href', 'data:image/png;base64,' + base64);
    SVGTools.addChild(layer, 'path', {id: 'pathborder_' + id, d, fill: 'none', stroke: 'none'});
}

const isSvg = (file) => file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);

function openPaint (isBkg, file) {
    Library.close({preventDefault () {}, stopPropagation () {}});
    if (isBkg) {
        Paint.open(true);
    } else {
        Paint.open(false, undefined, undefined, nameFrom(file), 0.5);
    }
}

function finishInsert () {
    Paint.selectButton('select');
    PaintUndo.record();
    Ghost.drawOffscreen();
}

// SVG: sus formas pasan a ser figuras del editor (vector, se pueden pintar
// por zonas). Devuelve false si el SVG no trae formas (por ejemplo, si solo
// envuelve una imagen PNG): entonces se usa como imagen.
function uploadSvg (svgText, file, isBkg) {
    const box = isBkg ? {x: 0, y: 0, width: BKG.width, height: BKG.height} :
        {x: 0, y: 0, width: SPRITE_BOX.width, height: SPRITE_BOX.height};
    if (!svgToShapes(svgText, box, isBkg ? 'cover' : 'contain').length) {
        return false;
    }
    openPaint(isBkg, file);
    whenPaintReady(isBkg, () => {
        if (!isBkg) {
            box.x = (Paint.workspaceWidth - box.width) / 2;
            box.y = (Paint.workspaceHeight - box.height) / 2;
        }
        const layer = gn('layer1');
        for (const shape of svgToShapes(svgText, box, isBkg ? 'cover' : 'contain')) {
            SVGTools.addChild(layer, 'path', Object.assign({id: getIdFor('path')}, shape));
        }
        finishInsert();
    });
    return true;
}

async function upload (file) {
    const isBkg = libraryType !== 'costumes';
    if (isSvg(file) && uploadSvg(await file.text(), file, isBkg)) {
        return;
    }
    const img = await readImage(file);
    // Personajes con colores planos: se vectorizan para poder pintarlos por
    // zonas. Las fotos (lo que no queda bien con pocos colores) y los fondos
    // entran tal como son, como imagen.
    const traced = isBkg ? {svg: null} : vectorize(img);
    if (traced.svg && uploadSvg(traced.svg, file, isBkg)) {
        URL.revokeObjectURL(img.src);
        return;
    }
    let base64, canvas, w, h;
    if (isBkg) {
        // Fondo: cubre todo el escenario (4:3), recortando lo que sobra
        const scale = Math.max(BKG.width / img.naturalWidth, BKG.height / img.naturalHeight);
        const sw = BKG.width / scale;
        const sh = BKG.height / scale;
        const src = {x: (img.naturalWidth - sw) / 2, y: (img.naturalHeight - sh) / 2, width: sw, height: sh};
        base64 = toBase64(toCanvas(img, src, BKG.width * DETAIL, BKG.height * DETAIL));
    } else {
        const src = trimmedBounds(img);
        const scale = Math.min(SPRITE_BOX.width / src.width, SPRITE_BOX.height / src.height);
        w = Math.round(src.width * scale);
        h = Math.round(src.height * scale);
        // Sin agrandar de mas una imagen chica: se guarda con su resolucion
        const detail = Math.min(DETAIL, Math.max(1, src.width / w));
        canvas = toCanvas(img, src, w * detail, h * detail);
    }
    URL.revokeObjectURL(img.src);

    openPaint(isBkg, file);
    whenPaintReady(isBkg, () => {
        if (isBkg) {
            SVGImage.addCameraFill(gn('staticbkg'), base64);
        } else {
            insertSpriteImage(canvas, w, h);
        }
        finishInsert();
    });
}

function pickFile () {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg';
    input.onchange = () => {
        const file = input.files && input.files[0];
        if (file) {
            upload(file).catch((e) => {
                console.error('No se pudo subir la imagen', e); // eslint-disable-line no-console
                window.alert(text('uploadError'));
            });
        }
    };
    input.click();
}

function addButton () {
    const actions = gn('libactions');
    if (!actions || gn('cjr-upload')) {
        return;
    }
    const button = document.createElement('div');
    button.id = 'cjr-upload';
    button.textContent = text('upload');
    button.onclick = (e) => {
        e.preventDefault();
        pickFile();
    };
    actions.insertBefore(button, actions.firstChild);
}

// Balde de pintura sobre una imagen: el nucleo quita la imagen y deja su
// figura sin relleno (con nuestras imagenes, invisible). Aqui la figura queda
// pintada con el color elegido: la silueta del personaje en ese color.
const paintImage = SVGImage.paint;
SVGImage.paint = function (img) {
    const border = img && gn('pathborder_' + img.getAttribute('id'));
    paintImage.apply(SVGImage, arguments);
    if (border && (!border.getAttribute('fill') || border.getAttribute('fill') === 'none')) {
        border.setAttribute('fill', Paint.fillcolor);
    }
};

const open = Library.open;
Library.open = function (type) {
    libraryType = type;
    addButton();
    return open.apply(Library, arguments);
};
