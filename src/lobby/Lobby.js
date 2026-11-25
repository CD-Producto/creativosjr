//////////////////////////////////////////////////
// Home Screen
//////////////////////////////////////////////////
//
// CreativosJr: el lobby tiene una sola pagina, "Mis proyectos". Se quitaron
// las pestanas de proyectos de ejemplo (ayuda), las guias y la pagina de
// ajustes del original; el idioma se elige en una ventana emergente de la
// capa web (platform/web/lobby.js).

import {libInit, getUrlVars, gn, isAndroid, newHTML} from '../utils/lib';
import ScratchAudio from '../utils/ScratchAudio';
import OS from '../tablet/OS';
import Localization from '../utils/Localization';

import Home from './Home';

let version = undefined;
let busy = false;
let currentPage = null;

export default class Lobby {
    // Getters/setters for properties used in other classes
    static get version () {
        return version;
    }

    static set busy (newBusy) {
        busy = newBusy;
    }

    static appinit (v) {
        libInit();
        version = v;
        getUrlVars();
        ScratchAudio.addSound('sounds/', 'tap.wav', ScratchAudio.uiSounds);
        ScratchAudio.addSound('sounds/', 'cut.wav', ScratchAudio.uiSounds);
        ScratchAudio.init();
        Lobby.setPage('home');
        if (isAndroid) {
            AndroidInterface.notifyDoneLoading();
        }
    }

    static setPage (page) {
        if (busy) {
            return;
        }
        if (currentPage === 'home') {
            OS.setfile('homescroll.sjr', gn('wrapc').scrollTop, function () {
                Lobby.changePage(page);
            });
        } else {
            Lobby.changePage(page);
        }
    }

    static changePage (page) {
        document.documentElement.scrollTop = 0;
        var div = gn('wrapc');
        while (div.childElementCount > 0) {
            div.removeChild(div.childNodes[0]);
        }
        if (page === 'home') {
            busy = true;
            ScratchAudio.sndFX('tap.wav');
            Lobby.loadProjects(div);
        }
        currentPage = page;
    }

    static loadProjects (p) {
        document.ontouchmove = undefined;
        document.onmousemove = undefined;
        gn('topsection').className = 'topsection home';
        gn('tabheader').textContent = Localization.localize('MY_PROJECTS');
        gn('wrapc').scrollTop = 0;
        gn('wrapc').className = 'contentwrap scroll';
        var div = newHTML('div', 'htmlcontents home', p);
        div.setAttribute('id', 'htmlcontents');
        Home.init();
    }

    static goHome () {
        window.location.href = 'index.html?back=true';
    }

    static refresh () {
        if (gn('wrapc') !== null) { // Check if we're on the lobby page
            Lobby.setPage('home');
        }
    }
}

window.Lobby = Lobby;
