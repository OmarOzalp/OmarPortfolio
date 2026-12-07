// In-page checks for the turntable on the desk (plan 2026-12-08-desk-turntable).
// Load the desk at /?desk&nointro, wait for it to reveal, then in the console:
//   eval(await (await fetch('tools/turntable/desk_checks.js', {cache: 'reload'})).text()); await runDeskTurntableChecks();
// Every boolean should be true and errors should be empty.

function _ttWait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function _ttErrors() {
  var errors = [];
  function onErr(e) { errors.push(String(e.message || (e.reason && e.reason.message) || e.reason || e)); }
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onErr);
  return { list: errors, stop: function () { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr); } };
}

async function runDeskTurntableChecks() {
  var R = {}, E = _ttErrors(), D = window.__desk;
  var props = D.props();
  R.registered = !!props.turntable;
  if (!R.registered) { E.stop(); R.errors = E.list; return R; }
  R.onWallShelf = props.turntable.c[0] > 0.5 && props.turntable.c[1] > 1.05;
  R.navButton = [].some.call(document.querySelectorAll('#prop-nav button'), function (b) { return b.textContent === 'Inspect: Turntable'; });

  var card = document.getElementById('card');
  function btn(label) { return [].find.call(card.querySelectorAll('.card-actions .card-btn'), function (b) { return b.textContent === label; }); }
  D.goOverview(); await _ttWait(300);
  D.focusProp('turntable'); await _ttWait(1200);
  R.card = !card.hidden && card.querySelector('.card-title').textContent === 'Bluetooth turntable' &&
           !!btn('Play it') && !!btn('Open it on the PC');

  var play = btn('Play it');
  if (play) play.click();
  R.playLabel = !!btn('Stop the record');
  await _ttWait(3000);   // the arm takes ~1 s to land, then the platter spins up over ~2 s
  var s = D.turntable();
  R.plays = !!s && s.playing && Math.abs(s.arm - (-28.5)) < 3 && s.spinV > 3;

  // Close the card while it plays, reopen: the button still says what a click will do.
  D.goOverview(); await _ttWait(400);
  D.focusProp('turntable'); await _ttWait(1200);
  R.labelPersists = !!btn('Stop the record') && !btn('Play it');

  var stop = btn('Stop the record');
  if (stop) stop.click();
  R.stopLabel = !!btn('Play it');
  await _ttWait(2000);
  s = D.turntable();
  R.stops = !!s && !s.playing && Math.abs(s.arm) < 3;

  D.goOverview(); await _ttWait(300);
  E.stop();
  R.errors = E.list;
  return R;
}

// On /os/index.html (not embedded): the Projects app lists the turntable.
//   eval(await (await fetch('../tools/turntable/desk_checks.js', {cache: 'reload'})).text()); await runProjectChecks();
async function runProjectChecks() {
  var R = {}, E = _ttErrors();
  // Standalone, the OS starts powered off with the desktop hidden: boot it first.
  var desk = document.getElementById('desktop');
  if (getComputedStyle(desk).display === 'none') {
    OS.powerOn();
    for (var t = 0; t < 150 && getComputedStyle(desk).display === 'none'; t++) await _ttWait(100);
    await _ttWait(500);
  }
  R.booted = getComputedStyle(desk).display !== 'none';
  var p = VFS.PROJECTS.find(function (x) { return x.id === 'turntable'; });
  R.inList = !!p;
  R.files = VFS.isDir('/home/omar/projects/turntable') && VFS.isFile('/home/omar/projects/turntable/README.md');
  var w = OS.wm.open('projects');
  await _ttWait(800);
  var cards = [].slice.call(w.body.querySelectorAll('.project-card'));
  var card = cards.find(function (c) { return /Bluetooth Turntable/.test(c.querySelector('h3').textContent); });
  var img = card && card.querySelector('img.project-shot');
  R.card = !!card;
  R.noGithubForTurntable = !!card && !/GitHub/.test(card.textContent);
  R.scubagoKeepsGithub = cards.some(function (c) { return /ScubaGo/.test(c.textContent) && /GitHub/.test(c.textContent); });
  R.scubagoLive = cards.some(function (c) { var b = c.querySelector('[data-url="https://scuba-go.com"]'); return /ScubaGo/.test(c.textContent) && !!b && b.textContent === 'Try it live'; });
  R.noDeskButtonFlat = !!card && !/See it on the desk/.test(card.textContent);
  // Opened for one project (the desk card's "Open it on the PC"), the window scrolls to it.
  w.body.scrollTop = 0;
  OS.wm.open('projects', { project: 'turntable' });
  await _ttWait(400);
  var br = w.body.getBoundingClientRect(), cr = card ? card.getBoundingClientRect() : { top: -1e9 };
  // The card's top sits just under the window body's top edge, and the card above is fully scrolled away.
  var prev = card && card.previousElementSibling;
  R.scrollsToProject = !!card && w.body.scrollTop > 0 && cr.top - br.top >= 0 && cr.top - br.top <= 8 &&
                       (!prev || prev.getBoundingClientRect().bottom <= br.top + 1);
  await _ttWait(800);   // the render is lazy-loaded, so it loads once scrolled into view
  R.image = !!img && img.complete && img.naturalWidth > 0;
  E.stop();
  R.errors = E.list;
  return R;
}

// On /plain.html.
async function runPlainChecks() {
  var sec = document.getElementById('projects');
  return {
    listed: /Bluetooth Turntable/.test(sec.textContent),
    noUndefinedLinks: ![].some.call(sec.querySelectorAll('a'), function (a) { return /undefined$/.test(a.getAttribute('href') || ''); }),
    scubagoLinked: [].some.call(sec.querySelectorAll('a'), function (a) { return /github\.com\/OmarOzalp\/scubago/.test(a.href); }),
    scubagoLive: [].some.call(sec.querySelectorAll('a'), function (a) { return a.href === 'https://scuba-go.com/'; })
  };
}

// On /ozboy/: the CODE cart.
async function runOzboyChecks() {
  // It starts put down: pick it up and let it boot before changing carts.
  if (!__ozboy.view) {
    __ozboy.pickUp();
    for (var t = 0; t < 100 && (!__ozboy.view || __ozboy.booting); t++) await _ttWait(100);
  }
  if (__ozboy.view !== 'code') { __ozboy.go('code'); await _ttWait(1000); }
  var html = document.body.innerHTML;
  return {
    view: window.__ozboy && __ozboy.view,
    listed: /BLUETOOTH TURNTABLE/.test(html),
    image: [].some.call(document.querySelectorAll('img.ph'), function (i) { return /turntable\/hero\.jpg$/.test(i.src) && i.complete && i.naturalWidth > 0; }),
    noUndefinedHref: !/data-href="undefined"/.test(html),
    scubagoLive: /data-href="https:\/\/scuba-go\.com"/.test(html)
  };
}

// On the desk: the PC can ask the desk to fly to a prop.
async function runDeskMessageCheck() {
  __desk.goOverview(); await _ttWait(400);
  window.postMessage({ ozalp: true, type: 'prop', id: 'turntable' }, location.origin);
  await _ttWait(1300);
  var ok = __desk.mode === 'prop' && document.querySelector('#card .card-title').textContent === 'Bluetooth turntable';
  window.postMessage({ ozalp: true, type: 'prop', id: 'nope' }, location.origin);
  await _ttWait(300);
  var r = { flies: ok, ignoresUnknown: __desk.mode === 'prop' };
  __desk.goOverview();
  return r;
}

// On the desk: the paper resume's text fits on the page, even with an extra project.
async function runResumeFitCheck() {
  var TX = await import('/desk/textures.js');
  var P = window.VFS.PROJECTS;
  var extra = P.concat([{ name: 'Extra', tagline: 'A third project to test the fit.', points: ['One more line of detail', 'And another one'] }]);
  var a = TX.resumeTexture(window.VFS.PROFILE, P), b = TX.resumeTexture(window.VFS.PROFILE, extra);
  var H = a.image.height;
  return {
    fits: typeof a.userData.contentBottom === 'number' && a.userData.contentBottom <= H - 90,
    fitsWithAnother: typeof b.userData.contentBottom === 'number' && b.userData.contentBottom <= H - 90,
    bottom: a.userData.contentBottom, H: H
  };
}

// Desk served with model.json held back (slow network): the desk reveals without waiting for it,
// and the turntable appears on its own once the model arrives. Call right after navigating.
async function runSlowModelCheck() {
  var R = {}, t0 = performance.now();
  for (var i = 0; i < 70 && document.getElementById('loader'); i++) await _ttWait(100);
  R.revealsWithoutModel = !document.getElementById('loader');
  R.notYet = !window.__desk || !__desk.props().turntable;
  for (i = 0; i < 200 && !(window.__desk && __desk.props().turntable); i++) await _ttWait(100);
  R.arrivesLater = !!(window.__desk && __desk.props().turntable);
  R.navAdded = [].some.call(document.querySelectorAll('#prop-nav button'), function (b) { return b.textContent === 'Inspect: Turntable'; });
  var order = [].map.call(document.querySelectorAll('#prop-nav button'), function (b) { return b.textContent; });
  R.navOrder = order.indexOf('Inspect: Turntable') === order.indexOf('Inspect: Wrestling headgear') + 1;
  if (R.arrivesLater) { __desk.focusProp('turntable'); await _ttWait(1300); }
  R.works = document.querySelector('#card .card-title').textContent === 'Bluetooth turntable';
  R.seconds = Math.round((performance.now() - t0) / 1000);
  __desk.goOverview();
  return R;
}

// On the desk: after "See it on the desk" on the PC, keyboard focus comes back to the desk (Esc works).
async function runDeskFocusCheck() {
  var iframe = document.querySelector('#css iframe');
  __desk.focusProp('turntable'); await _ttWait(1300);
  [].find.call(document.querySelectorAll('#card .card-btn'), function (x) { return x.textContent === 'Open it on the PC'; }).click();
  var doc, btn;
  for (var i = 0; i < 120; i++) { await _ttWait(100); doc = iframe.contentDocument; btn = doc && doc.querySelector('[data-desk="turntable"]'); if (btn && __desk.mode === 'screen') break; }
  await _ttWait(1500);
  var inScreen = document.activeElement === iframe;
  btn.click();
  await _ttWait(1500);
  var R = { wasInScreen: inScreen, mode: __desk.mode, focusBack: document.activeElement !== iframe };
  __desk.goOverview();
  return R;
}

// On the desk: the record is concentric with the spindle and label, and nothing sits a hair behind
// the label or the little screen (they flickered from across the room).
async function runTurntableGeometryChecks() {
  var R = {}, g = __desk.turntableGroup(), m = await (await fetch('projects/turntable/model.json')).json();
  function find(n) { var r = null; g.traverse(function (o) { if (o.name === n) r = o; }); return r; }
  var platter = find('platter'), label = find('label'), pic = find('screen_picture'), glass = find('screen_glass');
  R.found = !!(platter && label && pic && glass);
  if (!R.found) return R;
  platter.geometry.computeBoundingBox();
  var bb = platter.geometry.boundingBox;
  var cx = (bb.min.x + bb.max.x) / 2 + platter.position.x, cy = (bb.min.y + bb.max.y) / 2 + platter.position.y;
  R.platterCentered = Math.hypot(cx, cy) < 0.05 && Math.hypot(label.position.x, label.position.y) < 0.05;
  R.labelAbovePlatter = label.position.z - (bb.max.z + platter.position.z) >= 0.3;
  var c = m.screen.corners;
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  var u = sub(c[1], c[0]), v = sub(c[3], c[0]);
  var n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  var L = Math.hypot(n[0], n[1], n[2]); n = n.map(function (x) { return x / L; });
  function h(mesh, i) {
    var a = mesh.geometry.attributes.position;
    var p = [a.getX(i) + mesh.position.x, a.getY(i) + mesh.position.y, a.getZ(i) + mesh.position.z];
    var d = sub(p, c[0]); return d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  }
  var glassMax = -1e9;
  for (var i = 0; i < glass.geometry.attributes.position.count; i++) glassMax = Math.max(glassMax, h(glass, i));
  var picH = h(pic, 0);
  R.screenClearOfGlass = picH - glassMax >= 0.4;
  R.screenBehindBezel = picH < 1.4;
  R.mm = { platterOff: +Math.hypot(cx, cy).toFixed(2), labelGap: +(label.position.z - bb.max.z).toFixed(2), screenGap: +(picH - glassMax).toFixed(2) };
  return R;
}

// On the desk: ScubaGo's cards link to the live app.
async function runScubaGoCardChecks() {
  var R = {};
  function liveLink() { return [].find.call(document.querySelectorAll('#card .card-actions a'), function (a) { return a.href === 'https://scuba-go.com/'; }); }
  __desk.focusProp('mask'); await _ttWait(1200);
  var a = liveLink();
  R.maskLive = !!a && a.textContent === 'Try ScubaGo ↗' && a.target === '_blank';
  __desk.focusProp('floppies'); await _ttWait(1200);
  R.floppiesLive = !!liveLink();
  __desk.goOverview();
  return R;
}
