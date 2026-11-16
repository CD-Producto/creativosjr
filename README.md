# Edición propia basada en ScratchJr

Versión web del editor ScratchJr, construida sobre el código abierto oficial
(licencia BSD-3-Clause). La misma base servirá después para empaquetar las
versiones de Windows, Android e iOS.

## Uso

```bash
npm install
npm run build     # genera dist/
npm run serve     # sirve dist/ en http://localhost:8080
npm run dev       # recompila al guardar y sirve en http://localhost:8080
```

`dist/` es un sitio estático: se puede subir tal cual a cualquier hosting.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/` | Núcleo de ScratchJr, **sin modificar** respecto al repositorio oficial. |
| `static/` | Páginas HTML, estilos, imágenes, sonidos, traducciones y biblioteca de personajes y fondos (`svglibrary/` + `media.json`). |
| `platform/web/` | Capa propia que reemplaza a la app nativa con APIs del navegador. |
| `scripts/` | Compilación (`build.mjs`) y servidor local (`serve.mjs`). |

### Cómo funciona la capa web

El núcleo se comunica con el dispositivo enviando mensajes a `window.tablet`
(en el iPad los atiende la app nativa). `platform/web/tablet.js` instala ese
mismo objeto y responde con tecnología web:

- `database.js`: proyectos en SQLite (sql.js) guardado en IndexedDB.
- `files.js`: dibujos, miniaturas y sonidos del usuario en IndexedDB.
- `audio.js` y `record.js`: sonidos y grabación con micrófono (WAV).
- `camera.js`: cámara del editor de dibujo.
- `share.js`: exportar e importar proyectos `.sjr` (formato de las apps oficiales).

Los proyectos viven en el navegador de cada equipo. Si se borran los datos
del sitio, se pierden: por eso existe exportar/importar.

## Origen del código

- Núcleo y recursos: https://github.com/scratchfoundation/scratchjr
  (rama `develop`, commit `ff15b0f5f0eb404c87a7554e43e18992f50bd32d`).
  `src/` es copia de `src/` y `static/` es copia de `editions/free/src/`.
- La capa web es propia; se consultó como referencia
  https://github.com/jfo8000/ScratchJr-Desktop.

Para comparar con el original: `git diff --no-index ../upstream/scratchjr/src src`.

## Licencia y marcas

El código se distribuye bajo BSD-3-Clause (ver `LICENSE`); hay que conservar
ese aviso en cualquier distribución. El nombre Scratch/ScratchJr, sus logos y
personajes son marcas del MIT (ver `TRADEMARK`) y **no están incluidos** en el
repositorio abierto: los archivos del gato y del logo en `static/assets/start/`
son marcadores en blanco, y la biblioteca solo trae un personaje (Star) y un
fondo (Farm). El arte definitivo debe ser propio.
