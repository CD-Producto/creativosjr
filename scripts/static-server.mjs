// Servidor estatico minimo para dist/. Lo usan `npm run serve` y las pruebas.

import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.map': 'application/json',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4',
    '.wasm': 'application/wasm',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
};

// Arranca el servidor; con port = 0 el sistema elige un puerto libre.
// Devuelve {server, port, url}.
export function startServer (port = 8080) {
    const server = createServer(async (req, res) => {
        try {
            let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
            if (pathname.endsWith('/')) {
                pathname += 'index.html';
            }
            const file = path.join(dist, pathname);
            if (!file.startsWith(dist)) {
                res.writeHead(403).end();
                return;
            }
            const body = await readFile(file);
            res.writeHead(200, {
                'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
                'Content-Length': body.length,
                'Cache-Control': 'no-cache'
            });
            res.end(body);
        } catch (e) {
            res.writeHead(404, {'Content-Type': 'text/plain'}).end('No encontrado');
        }
    });
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, () => {
            const actual = server.address().port;
            resolve({server, port: actual, url: `http://localhost:${actual}`});
        });
    });
}
