// Camara del editor de dibujo: muestra el video dentro de la forma elegida
// y captura una foto para rellenarla.

let overlay = null;
let video = null;
let stream = null;
let facing = 'front';
let feed = null;

export async function check () {
    return (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) ? '1' : '0';
}

function stopStream () {
    if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
    }
}

async function startStream () {
    stopStream();
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {facingMode: facing === 'front' ? 'user' : 'environment'}
        });
    } catch (e) {
        console.warn('Camara no disponible', e); // eslint-disable-line no-console
        return false;
    }
    if (!video) {
        // Se cerro la camara mientras el navegador pedia permiso.
        stopStream();
        return false;
    }
    video.srcObject = stream;
    video.style.transform = 'scale(' + feed.scale + ')' + (facing === 'front' ? ' scaleX(-1)' : '');
    video.play().catch(() => {});
    return true;
}

function place (element, x, y, width, height, scale) {
    element.style.position = 'absolute';
    element.style.left = x + 'px';
    element.style.top = y + 'px';
    element.style.width = width + 'px';
    element.style.height = height + 'px';
    element.style.transformOrigin = 'center center';
    element.style.transform = 'scale(' + scale + ')';
}

// data: rectangulo de la camara (x, y, width, height), escala del lienzo y
// una imagen "mascara" del resto del dibujo con un hueco donde va la foto.
export async function startFeed (json) {
    stopFeed();
    feed = typeof json === 'string' ? JSON.parse(json) : json;
    feed.scale = Number(feed.scale) || 1;
    facing = 'front';

    overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;' +
        'z-index:90000;pointer-events:none;overflow:hidden;';

    video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.style.objectFit = 'cover';
    video.style.background = '#28a5da';
    place(video, feed.x, feed.y, feed.width, feed.height, feed.scale);
    overlay.appendChild(video);

    const mask = document.createElement('img');
    mask.src = feed.image;
    place(mask, feed.mx, feed.my, feed.mw, feed.mh, feed.scale);
    overlay.appendChild(mask);

    document.body.appendChild(overlay);
    return (await startStream()) ? '1' : '-1';
}

export function stopFeed () {
    stopStream();
    if (overlay) {
        overlay.remove();
    }
    overlay = null;
    video = null;
    return '1';
}

export async function chooseCamera (mode) {
    facing = mode === 'back' ? 'back' : 'front';
    if (video) {
        await startStream();
    }
    return '1';
}

// Captura el cuadro actual y se lo entrega al nucleo (Camera.processimage).
export function capture (callbackName) {
    let result = 'error getting a still';
    if (video && video.videoWidth) {
        const quality = 2;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(feed.width * quality);
        canvas.height = Math.round(feed.height * quality);
        const ctx = canvas.getContext('2d');
        // Mismo recorte que object-fit: cover
        const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
        const w = video.videoWidth * scale;
        const h = video.videoHeight * scale;
        if (facing === 'front') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }
        ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        result = canvas.toDataURL('image/png').split(',')[1];
    }
    const callback = String(callbackName || 'Camera.processimage').split('.')
        .reduce((scope, key) => (scope ? scope[key] : undefined), window);
    if (typeof callback === 'function') {
        callback(result);
    }
}
