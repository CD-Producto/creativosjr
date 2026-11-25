import OS from '../tablet/OS';
import Lobby from '../lobby/Lobby';

export function homeMain () {
    OS.getsettings(doNext);
    function doNext (str) {
        var list = str.split(',');
        OS.path = list[1] == '0' ? list[0] + '/' : undefined;
        Lobby.appinit(window.Settings.scratchJrVersion);
    }
}
