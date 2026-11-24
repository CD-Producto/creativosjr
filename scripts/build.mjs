// Compila la edicion web: copia los recursos estaticos, genera las miniaturas
// PNG de la biblioteca y empaqueta el JavaScript con esbuild.
//
//   node scripts/build.mjs            compilacion de produccion en dist/
//   node scripts/build.mjs --watch    recompila al guardar
//   node scripts/build.mjs --serve    ademas sirve dist/ en http://localhost:8080

import {build, context} from 'esbuild';
import {cp, mkdir, readdir, rm, stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const args = new Set(process.argv.slice(2));
const watch = args.has('--watch');
const serve = args.has('--serve');
const production = !watch && !serve;

// El nucleo original usa la sintaxis de loaders de webpack
// (require('expose-loader?IntlMessageFormat!intl-messageformat')).
// Este plugin la traduce a un modulo que publica el global equivalente.
const exposeLoaderPlugin = {
    name: 'expose-loader',
    setup (b) {
        b.onResolve({filter: /^expose-loader\?/}, (a) => ({
            path: a.path,
            namespace: 'expose-loader',
            pluginData: {resolveDir: a.resolveDir}
        }));
        b.onLoad({filter: /.*/, namespace: 'expose-loader'}, (a) => {
            const match = /^expose-loader\?([^!]+)!(.+)$/.exec(a.path);
            const [, globalName, moduleName] = match;
            return {
                contents: `var m = require(${JSON.stringify(moduleName)});
                    window[${JSON.stringify(globalName)}] = m && m.default ? m.default : m;
                    module.exports = m;`,
                resolveDir: a.pluginData.resolveDir
            };
        });
    }
};

const buildOptions = {
    entryPoints: {'app.bundle': path.join(root, 'platform/web/entry.js')},
    outdir: dist,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome80', 'safari13', 'firefox78'],
    sourcemap: true,
    minify: production,
    logLevel: 'info',
    absWorkingDir: root,
    // Algunas dependencias antiguas (intl) esperan el global de Node.
    define: {global: 'window'},
    // Los estilos propios se importan como texto y se insertan desde JS
    loader: {'.css': 'text'},
    alias: {
        // snapsvg no es compatible con empaquetadores modernos; snapsvg-cjs es
        // la misma biblioteca publicada como CommonJS.
        'snapsvg': 'snapsvg-cjs',
        // El polyfill solo hacia falta para WebViews antiguos.
        '@babel/polyfill': './platform/web/empty.js'
    },
    plugins: [exposeLoaderPlugin]
};

async function copyStatic () {
    await cp(path.join(root, 'static'), dist, {recursive: true});
    await cp(
        path.join(root, 'node_modules/sql.js/dist/sql-wasm-browser.wasm'),
        path.join(dist, 'sql-wasm.wasm')
    );
}

// El nucleo espera una miniatura PNG por cada SVG de la biblioteca, en
// pnglibrary/. El proyecto original las genera con rsvg + ImageMagick.
async function buildPngLibrary () {
    const {default: sharp} = await import('sharp');
    const svgDir = path.join(root, 'static/svglibrary');
    const pngDir = path.join(dist, 'pnglibrary');
    await mkdir(pngDir, {recursive: true});
    const MAX_WIDTH = 180;
    const MAX_HEIGHT = 140;
    let count = 0;
    for (const file of await readdir(svgDir)) {
        if (!file.toLowerCase().endsWith('.svg')) {
            continue;
        }
        const source = path.join(svgDir, file);
        const target = path.join(pngDir, file.replace(/\.svg$/i, '.png'));
        if (existsSync(target) && (await stat(target)).mtimeMs >= (await stat(source)).mtimeMs) {
            continue;
        }
        await sharp(source, {density: 144})
            .resize(MAX_WIDTH, MAX_HEIGHT, {fit: 'inside', withoutEnlargement: false})
            .png()
            .toFile(target);
        count++;
    }
    console.log(`pnglibrary: ${count} miniaturas generadas`);
}

if (production) {
    await rm(dist, {recursive: true, force: true});
}
await mkdir(dist, {recursive: true});
await copyStatic();
await buildPngLibrary();

if (production) {
    await build(buildOptions);
} else {
    const ctx = await context(buildOptions);
    await ctx.watch();
    if (serve) {
        const {host, port} = await ctx.serve({servedir: dist, port: 8080});
        console.log(`Sirviendo en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
    }
}
