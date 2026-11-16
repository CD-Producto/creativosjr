// Puente "nativo" para navegadores.
//
// El nucleo de ScratchJr envia mensajes {id, method, params} a
// `window.tablet.postMessage` y espera la respuesta en `iOS.resolve(id, valor)`.
// En el iPad los atiende la app nativa; aqui los atendemos con APIs web:
// IndexedDB + SQLite (WebAssembly), Web Audio y getUserMedia.

import * as database from './database.js';
import * as files from './files.js';
import * as audio from './audio.js';
import * as record from './record.js';
import * as camera from './camera.js';
import * as share from './share.js';

// Cache de lecturas en curso: el nucleo pide el largo y luego el contenido por partes.
const mediaStrings = {};

const methods = {
    // --- Base de datos ---
    async database_stmt (json) {
        const request = JSON.parse(json);
        return database.stmt(request.stmt, request.values);
    },
    async database_query (json) {
        const request = JSON.parse(json);
        return JSON.stringify(await database.query(request.stmt, request.values));
    },

    // --- Archivos ---
    io_getsettings () {
        // carpeta de documentos, modo depuracion, permiso de microfono, permiso de camara.
        // En la web el permiso se pide en el momento de usar cada dispositivo.
        return ',,YES,YES';
    },
    async io_cleanassets (fileType) {
        await files.cleanAssets(fileType);
        return '1';
    },
    async io_getmedialen (file, key) {
        const bytes = await files.read(file);
        mediaStrings[key] = bytes ? files.bytesToBase64(bytes) : '';
        return mediaStrings[key].length;
    },
    io_getmediadata (key, offset, length) {
        return (mediaStrings[key] || '').substring(offset, offset + length);
    },
    io_getmediadone (key) {
        delete mediaStrings[key];
        return '1';
    },
    io_setmedia (base64, extension) {
        return files.writeHashed(base64, extension);
    },
    io_setmedianame (base64, name, extension) {
        return files.write(name + '.' + extension, files.base64ToBytes(base64));
    },
    io_getmd5 (text) {
        return files.hash(text);
    },
    async io_remove (name) {
        await files.remove(name);
        return '1';
    },
    async io_getfile (name) {
        const bytes = await files.read(name);
        // La app nativa responde con este texto cuando el archivo no existe.
        return bytes ? files.bytesToBase64(bytes) : btoa('archnemesis');
    },
    io_setfile (name, base64) {
        return files.write(name, files.base64ToBytes(base64));
    },
    registerLibraryAssets (version, assets) {
        share.registerLibraryAssets(version, assets);
        return '1';
    },
    async duplicateAsset (path, name) {
        await files.duplicateFromApp(path, name);
        return '1';
    },

    // --- Sonidos ---
    io_registersound: (dir, name) => audio.register(dir, name),
    io_playsound: (name) => audio.play(name),
    io_stopsound: (name) => audio.stop(name),

    // --- Grabacion ---
    askForPermission: () => '1',
    recordsound_recordstart: () => record.start(),
    recordsound_recordstop: () => record.stop(),
    recordsound_volume: () => record.volume(),
    recordsound_startplay: () => record.startPlay(),
    recordsound_stopplay: () => record.stopPlay(),
    recordsound_recordclose: (keep) => record.close(keep),

    // --- Camara ---
    scratchjr_cameracheck: () => camera.check(),
    scratchjr_startfeed: (json) => camera.startFeed(json),
    scratchjr_stopfeed: () => camera.stopFeed(),
    scratchjr_choosecamera: (mode) => camera.chooseCamera(mode),
    scratchjr_captureimage: (callbackName) => camera.capture(callbackName),

    // --- Compartir ---
    createZipForProject: (projectData, metadata, name) => share.createZip(projectData, metadata, name),
    sendSjrUsingShareDialog: (fileName) => share.shareZip(fileName),
    deviceName: () => 'Web',

    // --- Sin equivalente en la web ---
    hideSplash: () => '1',
    analyticsEvent: () => '1',
    setAnalyticsPlacePref: () => '1',
    setAnalyticsPref: () => '1'
};

// Las operaciones de almacenamiento se atienden una por una y en orden, igual
// que en la app nativa. Asi, cuando el nucleo recibe la respuesta de un
// guardado, todo lo anterior ya esta confirmado en disco y puede cambiar de pagina.
const SERIAL = /^(database_|io_(?!registersound|playsound|stopsound)|duplicateAsset|registerLibraryAssets|createZipForProject)/;
let queue = Promise.resolve();

function respond (id, value) {
    if (id && window.iOS && window.iOS.resolve) {
        window.iOS.resolve(id, value);
    }
}

function run (message) {
    const method = methods[message.method];
    if (!method) {
        console.warn('Metodo no implementado en la web:', message.method); // eslint-disable-line no-console
        return Promise.resolve(undefined);
    }
    return Promise.resolve()
        .then(() => method.apply(null, message.params || []))
        .catch((e) => {
            console.error('Error en ' + message.method, e); // eslint-disable-line no-console
            return 'error';
        });
}

window.tablet = {
    postMessage (message) {
        if (SERIAL.test(message.method)) {
            queue = queue.then(() => run(message)).then((value) => respond(message.id, value));
        } else {
            run(message).then((value) => respond(message.id, value));
        }
    }
};

// Utilidades propias de la edicion web (para botones de la interfaz y pruebas).
window.ScratchJrWeb = {
    importProject: share.pickAndImport,
    importProjectFile: share.importProject
};
