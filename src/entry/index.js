import OS from '../tablet/OS';

// CreativosJr: la app abre directo en "Mis proyectos". Esta pagina solo
// prepara lo que el resto necesita (app.js registra los recursos de la
// biblioteca antes de llamar aqui) y pasa al lobby. Se quitaron la pantalla
// de bienvenida del original, sus preguntas iniciales y el video de ayuda.
export function indexMain () {
    OS.setfile('homescroll.sjr', 0, function () {
        window.location.replace('home.html');
    });
}
