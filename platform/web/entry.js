// Punto de entrada de la edicion web.
//
// El nucleo de ScratchJr habla con el dispositivo a traves de `window.tablet`
// (el puente que en iOS provee la app nativa). Aqui instalamos una version
// hecha con APIs del navegador y luego arrancamos el nucleo sin modificarlo.
import './tablet.js';
import './resize.js';
import './ui.js';
import './theme.js';
import './paint.js';
import './upload.js';
import './lobby.js';
import {css_vh, css_vw, scaleMultiplier} from '../../src/utils/lib.js';
import '../../src/entry/app.js';

// Las hojas de estilo contienen expresiones ${...} que el nucleo evalua con
// eval(). Al empaquetar, esos nombres dejan de ser visibles para eval, asi
// que los publicamos como globales.
window.css_vh = css_vh;
window.css_vw = css_vw;
window.scaleMultiplier = scaleMultiplier;
