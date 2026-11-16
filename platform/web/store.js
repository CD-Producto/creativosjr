// Almacenamiento persistente en IndexedDB.
//   files: archivos del usuario (dibujos, miniaturas, sonidos) por nombre
//   meta:  la base de datos SQLite serializada y su numero de version

const DB_NAME = 'scratchjr-web';
const DB_VERSION = 1;
let opening = null;

function open () {
    if (!opening) {
        opening = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains('files')) {
                    db.createObjectStore('files');
                }
                if (!db.objectStoreNames.contains('meta')) {
                    db.createObjectStore('meta');
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    return opening;
}

// Ejecuta `work(stores)` dentro de una transaccion y resuelve cuando los
// datos ya estan confirmados en disco. `work` debe lanzar sus peticiones de
// forma sincrona (IndexedDB cierra la transaccion si queda inactiva).
export async function transaction (storeNames, mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeNames, mode);
        const stores = {};
        for (const name of [].concat(storeNames)) {
            stores[name] = tx.objectStore(name);
        }
        let result;
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaccion cancelada'));
        Promise.resolve(work(stores)).then((value) => {
            result = value;
        }, (err) => {
            try {
                tx.abort();
            } catch (e) {
                // ya estaba cerrada
            }
            reject(err);
        });
    });
}

export function request (req) {
    return new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

export function get (store, key) {
    return transaction(store, 'readonly', (s) => request(s[store].get(key)));
}

export function put (store, key, value) {
    return transaction(store, 'readwrite', (s) => {
        s[store].put(value, key);
    });
}

export function remove (store, key) {
    return transaction(store, 'readwrite', (s) => {
        s[store].delete(key);
    });
}

export function keys (store) {
    return transaction(store, 'readonly', (s) => request(s[store].getAllKeys()));
}
