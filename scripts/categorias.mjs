// Genera los iconos de las categorias de bloques para la piel de CreativosJr.
//
// Toma los iconos originales (static/assets/categories/*On.svg), que traen
// un cuadro de color con brillo y sombra, y deja solo el dibujo blanco del
// centro. El cuadro de color lo pone el CSS (theme/editor.css), con relieve.
//
//   node scripts/categorias.mjs   ->  static/assets/cjr/cat-*.svg

import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'static/assets/categories');
const out = path.join(root, 'static/assets/cjr');
const NAMES = ['Start', 'Motion', 'Looks', 'Sound', 'Flow', 'Stop'];

// Elementos de primer nivel del svg (path o g con su contenido)
function topLevel (body) {
    const items = [];
    const re = /<g\b[^>]*>[\s\S]*?<\/g>|<path\b[^>]*\/>|<linearGradient\b[\s\S]*?<\/linearGradient>/g;
    let m;
    while ((m = re.exec(body))) {
        items.push(m[0]);
    }
    return items;
}

const isWhite = (s) => /fill="#fff(fff)?"/i.test(s);

await mkdir(out, {recursive: true});
for (const name of NAMES) {
    const svg = await readFile(path.join(src, name + 'On.svg'), 'utf8');
    const [vx, vy] = /viewBox="([-\d.]+) ([-\d.]+)/.exec(svg).slice(1).map(Number);
    // El dibujo es lo blanco: paths blancos y grupos que contienen algo blanco
    // (algunos traen detalles del color de la categoria encima del blanco).
    const keep = topLevel(svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, ''))
        .filter((el) => !el.startsWith('<linearGradient') && isWhite(el) && !/fill="url\(/.test(el));
    // El cuadro de color del original ocupa x 3.5..47.5, y 9.5..53.5
    const viewBox = [vx + 3.5, vy + 9.5, 44, 44].join(' ');
    const result = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${keep.join('')}</svg>\n`;
    const file = 'cat-' + name.toLowerCase() + '.svg';
    await writeFile(path.join(out, file), result);
    console.log(file, keep.length, 'elementos'); // eslint-disable-line no-console
}
