// Genera los iconos planos de CreativosJr en static/assets/cjr/.
// Trazo grueso y redondeado (ver docs/diseno/propuestas.html).
// Uso: node scripts/iconos.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'static', 'assets', 'cjr');

const P = {
    home: 'M4 11.5 12 4l8 7.5M6.5 10v9.5h4v-5h3v5h4V10',
    flag: 'M6 21V4m0 1h11l-2.5 4 2.5 4H6',
    stop: 'M7 7h10v10H7z',
    save: 'M12 4v10m0 0-4-4m4 4 4-4M5 15v4h14v-4',
    folder: 'M3.5 7.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 19 8h-7l-2-2.5H5A1.5 1.5 0 0 0 3.5 7z',
    plus: 'M12 5v14M5 12h14',
    pencil: 'M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18l-4 1z',
    copy: 'M8 8h11v11H8zM5 16V5h11',
    trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7',
    x: 'M6 6l12 12M18 6 6 18',
    full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    grid: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16',
    bg: 'M3.5 5h17v14h-17zM3.5 15l5-5 5 5 3-3 4 4',
    text: 'M5 18 9.5 6h1L15 18M6.6 14h7.2M16.5 11h3.5M18.25 9.25v3.5',
    reset: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9',
    undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
    redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    brush: 'M14.5 4.5l5 5-7 7-5-5zM7.5 11.5 4 20l8.5-3.5',
    info: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 11v5.5M12 7.7v.1',
    link: 'M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14M13.5 4.5H19.5V10.5M19.5 4.5 11 13',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    globe: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM3.5 12h17M12 3.5c-2.5 2.6-3.6 5.5-3.6 8.5s1.1 5.9 3.6 8.5M12 3.5c2.5 2.6 3.6 5.5 3.6 8.5s-1.1 5.9-3.6 8.5',
    // Editor de pintura (docs/diseno/pintura.html?v=e)
    line: 'M4 17c2-7 5-10 7.5-7s1 7 4 6.5S19 11 20 7',
    ellipse: 'M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6z',
    rect: 'M4.5 6.5h15v11h-15z',
    tri: 'M12 5l8 14H4z',
    select: 'M6.5 4.5l11.5 7-5 1.3-2.4 5.2z',
    rotate: 'M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5',
    scissors: 'M6.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.6 8.4 19 17M8.6 15.6 19 7',
    camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    back: 'M19 12H5M11 6l-6 6 6 6',
    // Mano de "mover": icono hand-stop de Tabler Icons (MIT, tabler.io/icons)
    hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 5.5v-2a1.5 1.5 0 0 1 3 0V12M14 5.5a1.5 1.5 0 0 1 3 0V12' +
        'M17 7.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2 .208a6 6 0 0 1-5.012-2.7L7 19c-.312-.479-1.407-2.388' +
        '-3.286-5.728a1.5 1.5 0 0 1 .536-2.022 1.867 1.867 0 0 1 2.28.28L8 13',
    // Balde inclinado: cuerpo, borde grueso arriba, manija y la gota a la derecha (la punta que pinta)
    bucket: 'M7.6 5.65 3.1 13.45 11.9 18.5 16.4 10.7M6.5 5 7.15 3.87 18.15 10.22 17.5 11.35zM9.75 12.05 3.25 8.3' +
        'M20.5 13.5c0 1.5 1.5 2.4 1.5 3.7a1.5 1.5 0 0 1-3 0c0-1.3 1.5-2.2 1.5-3.7z',
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8'
};

// Iconos rellenos (bandera y detener se leen mejor con relleno)
const FILLED = ['flag', 'stop'];

const COLORS = {white: '#FFFFFF', blue: '#006BA2', gray: '#7D8C97', orange: '#C46F00', red: '#D9443E'};

fs.mkdirSync(out, {recursive: true});
for (const [name, d] of Object.entries(P)) {
    for (const [colorName, color] of Object.entries(COLORS)) {
        const fill = FILLED.includes(name) ? color : 'none';
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
            `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" ` +
            'stroke-linejoin="round"/></svg>\n';
        fs.writeFileSync(path.join(out, `${name}-${colorName}.svg`), svg);
    }
}
// Cursores del editor de pintura (cursor-<nombre>.svg, 40x40): el icono en
// azul con un contorno blanco fino y algo transparente, para que se vea
// sobre cualquier color sin parecer una calcomania. El punto activo de cada
// uno esta en theme/paint.css.
const CURSORS = {
    pencil: P.pencil, bucket: P.bucket, rotate: P.rotate, scissors: P.scissors, camera: P.camera, hand: P.hand,
    // Duplicar: las dos hojas con un "+" en la de adelante
    copy: P.copy + 'M13.5 11v5M11 13.5h5'
};
// Interior blanco de cada cursor (por defecto, el mismo dibujo relleno)
const CURSOR_FILL = {
    rotate: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
    copy: 'M5 5h11v11H5zM8 8h11v11H8z'
};
for (const [name, d] of Object.entries(CURSORS)) {
    const line = (color, width) => `<path d="${d}" fill="none" stroke="${color}" ` +
        `stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Contorno e interior en blanco opaco: Windows oscurece las partes
    // semitransparentes de un cursor (un blanco al 80 % se ve gris)
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="-1 -1 26 26">' +
        `<g><path d="${CURSOR_FILL[name] || d}" fill="#FFFFFF"/>${line('#FFFFFF', 4.4)}</g>` +
        line('#006BA2', 2.4) + '</svg>\n';
    fs.writeFileSync(path.join(out, `cursor-${name}.svg`), svg);
}
console.log('iconos generados en', out);
