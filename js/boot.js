'use strict';
initSettings();
initUpdate();
initGuide();
// wait for the mascots, but never hold the page back for long on a slow network
Promise.race([Promise.all([mascotReady, tplPics]), new Promise(r => setTimeout(r, 5000))]).then(() => { drawLogo(); syncTop(); setTab('tpl'); layoutStage(); });
mascotReady.then(() => { drawLogo(); fontTick++; layoutStage(); paint(); });
