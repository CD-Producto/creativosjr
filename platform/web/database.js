// Base de datos de proyectos: SQLite (sql.js, WebAssembly) en memoria,
// guardada completa en IndexedDB despues de cada escritura.

import initSqlJs from 'sql.js';
import * as store from './store.js';

const SCHEMA = [
    `CREATE TABLE IF NOT EXISTS PROJECTS (
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        CTIME DATETIME DEFAULT CURRENT_TIMESTAMP,
        MTIME DATETIME,
        ALTMD5 TEXT,
        POS INTEGER,
        NAME TEXT,
        JSON TEXT,
        THUMBNAIL TEXT,
        OWNER TEXT,
        GALLERY TEXT,
        DELETED TEXT,
        VERSION TEXT,
        ISGIFT INTEGER DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS USERSHAPES (
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        CTIME DATETIME DEFAULT CURRENT_TIMESTAMP,
        MD5 TEXT,
        ALTMD5 TEXT,
        WIDTH TEXT,
        HEIGHT TEXT,
        EXT TEXT,
        NAME TEXT,
        OWNER TEXT,
        SCALE TEXT,
        VERSION TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS USERBKGS (
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        CTIME DATETIME DEFAULT CURRENT_TIMESTAMP,
        MD5 TEXT,
        ALTMD5 TEXT,
        WIDTH TEXT,
        HEIGHT TEXT,
        EXT TEXT,
        OWNER TEXT,
        VERSION TEXT
    )`
];

let SQL = null;
let db = null;
let loadedVersion = -1;

// Si hay varias pestanas abiertas, cada una tiene su copia en memoria.
// El candado y el numero de version evitan que una pise los cambios de otra.
let localQueue = Promise.resolve();
function exclusive (work) {
    if (navigator.locks && navigator.locks.request) {
        return navigator.locks.request('scratchjr-web-db', work);
    }
    const run = localQueue.then(work, work);
    localQueue = run.catch(() => {});
    return run;
}

async function sync () {
    if (!SQL) {
        SQL = await initSqlJs({locateFile: () => 'sql-wasm.wasm'});
    }
    const version = (await store.get('meta', 'sqliteVersion')) || 0;
    if (db && version === loadedVersion) {
        return;
    }
    const bytes = version ? await store.get('meta', 'sqlite') : null;
    if (db) {
        db.close();
    }
    db = bytes ? new SQL.Database(bytes) : new SQL.Database();
    for (const sql of SCHEMA) {
        db.run(sql);
    }
    loadedVersion = version;
}

async function persist () {
    const bytes = db.export();
    const version = loadedVersion + 1;
    await store.transaction('meta', 'readwrite', (s) => {
        s.meta.put(bytes, 'sqlite');
        s.meta.put(version, 'sqliteVersion');
    });
    loadedVersion = version;
}

function bindable (values) {
    return (values || []).map((value) => {
        if (value === undefined || value === null) {
            return null;
        }
        if (typeof value === 'boolean') {
            return value ? 1 : 0;
        }
        if (typeof value === 'object') {
            return JSON.stringify(value);
        }
        return value;
    });
}

function runQuery (sql, values) {
    const rows = [];
    const statement = db.prepare(sql);
    try {
        statement.bind(bindable(values));
        while (statement.step()) {
            const raw = statement.getAsObject();
            const row = {};
            for (const key in raw) {
                if (raw[key] !== null) {
                    row[key.toLowerCase()] = String(raw[key]);
                }
            }
            rows.push(row);
        }
    } finally {
        statement.free();
    }
    return rows;
}

// Ejecuta una sentencia de escritura y devuelve el id de la ultima fila insertada.
export function stmt (sql, values) {
    return exclusive(async () => {
        await sync();
        db.run(sql, bindable(values));
        const id = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
        await persist();
        return String(id);
    });
}

// Ejecuta una consulta y devuelve las filas (claves en minuscula, valores de texto).
export function query (sql, values) {
    return exclusive(async () => {
        await sync();
        return runQuery(sql, values);
    });
}

export function insert (table, data) {
    const columns = Object.keys(data);
    const sql = `INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`;
    return stmt(sql, columns.map((column) => data[column]));
}
