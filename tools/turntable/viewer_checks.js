// In-page checks for the Turntable window (plan Task 3, Steps 5-9).
// Run on a fresh load of the site, past the login screen, before opening any Turntable window:
//   eval(await (await fetch('tools/turntable/viewer_checks.js')).text()); await runTurntableChecks();
// Returns an object of named booleans plus any page errors; every boolean should be true.
async function runTurntableChecks() {
  var R = {}, errors = [];
  function onErr(e) { errors.push(String(e.message || (e.reason && e.reason.message) || e.reason || e)); }
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onErr);
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function waitFor(fn, ms) { var t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await wait(100); } return false; }
  function last() { var w = document.querySelectorAll('.os-window'); return w[w.length - 1]; }
  function threeTags() { return document.querySelectorAll('script[src*="three.min.js"]').length; }
  function closeWin(w) { w.querySelector('.window-btn.close').click(); }

  // Step 5: three.js is not loaded until a Turntable window opens
  R.lazyThree = threeTags() === 0 && typeof THREE === 'undefined';
  R.api = typeof TurntableViewer === 'object' && typeof APPS === 'object' && typeof APPS.turntable === 'object';
  if (!R.api) { R.errors = errors; return R; }

  // Finder > Projects has a Turntable item that opens the window
  WindowManager.open('finder');
  var fw = last();
  fw.querySelector('[data-view="projects"]').click();
  var item = fw.querySelector('[data-app="turntable"]');
  R.finderItem = !!item && /Turntable/.test(item.textContent);
  var before = document.querySelectorAll('.os-window').length;
  if (item) item.click();
  R.finderOpens = document.querySelectorAll('.os-window').length === before + 1;
  if (R.finderOpens) closeWin(last());
  closeWin(fw);

  // Step 6: closing while loading leaves nothing running
  WindowManager.open('turntable');
  closeWin(last());
  await wait(3000);
  R.closeDuringLoad = TurntableViewer.active() === 0;

  // Step 7: two windows work independently, three.js added once
  WindowManager.open('turntable'); var a = last();
  WindowManager.open('turntable'); var b = last();
  await waitFor(function () { return TurntableViewer.active() === 2; }, 15000);
  R.twoActive = TurntableViewer.active() === 2;
  R.oneThreeTag = threeTags() === 1;
  a.querySelector('[data-tt="play"]').click();
  await wait(200);
  R.playIndependent = /Put the arm back/.test(a.querySelector('[data-tt="play"]').textContent) &&
                      /Lift the arm/.test(b.querySelector('[data-tt="play"]').textContent);

  // Step 9: resizing the window resizes the drawing buffer
  a.style.width = '1000px';
  await wait(600);
  var st = a.querySelector('.tt-stage'), cv = a.querySelector('.tt-canvas');
  var pr = Math.min(window.devicePixelRatio || 1, 2);
  R.resizeFollows = Math.abs(cv.clientWidth - st.clientWidth) <= 2 && Math.abs(cv.width / pr - st.clientWidth) <= 2;
  closeWin(a); closeWin(b);
  await wait(500);
  R.closedBoth = TurntableViewer.active() === 0;

  // Step 8: a failed load shows the render instead
  var oldUrl = TurntableViewer.modelUrl;
  TurntableViewer.modelUrl = 'projects/turntable/missing.json';
  WindowManager.open('turntable'); var c = last();
  await waitFor(function () { return !c.querySelector('.tt-fallback').hidden; }, 15000);
  R.fallbackShown = !c.querySelector('.tt-fallback').hidden &&
                    getComputedStyle(c.querySelector('.tt-canvas')).display === 'none' &&
                    /couldn.t load/.test(c.querySelector('.tt-msg').textContent);
  R.fallbackNotActive = TurntableViewer.active() === 0;
  closeWin(c);
  TurntableViewer.modelUrl = oldUrl;

  window.removeEventListener('error', onErr);
  window.removeEventListener('unhandledrejection', onErr);
  R.errors = errors;
  return R;
}

// Fixes from the final review. Run the same way:
//   eval(await (await fetch('tools/turntable/viewer_checks.js')).text()); await runTurntableFixChecks();
async function runTurntableFixChecks() {
  var R = {};
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function wins() { return document.querySelectorAll('.os-window'); }
  function closeAll() { wins().forEach(function (w) { w.querySelector('.window-btn.close').click(); }); }
  closeAll();

  // I-1: on a short screen every window opens fully inside the desktop, below the menu bar
  var desk = document.getElementById('desktop'), oldH = desk.style.height;
  desk.style.height = '600px';
  var menuH = document.getElementById('menubar').offsetHeight, ok = true;
  for (var i = 0; i < 20; i++) {
    WindowManager.open('turntable');
    var w = wins()[wins().length - 1];
    if (w.offsetTop < menuH || w.offsetTop + w.offsetHeight > desk.offsetHeight || w.offsetLeft < 0) ok = false;
    w.querySelector('.window-btn.close').click();
  }
  desk.style.height = oldH;
  R.windowsFitShortScreen = ok;

  // I-2: a double-click on the Finder item opens one window, not two
  WindowManager.open('finder');
  var fw = wins()[wins().length - 1];
  fw.querySelector('[data-view="projects"]').click();
  var item = fw.querySelector('[data-app="turntable"]'), before = wins().length;
  item.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  item.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
  R.doubleClickOpensOne = wins().length === before + 1;
  closeAll();

  // I-3: plain wheel over the model scrolls the window; Ctrl/Cmd + wheel (or pinch) zooms
  await wait(500);
  R.noViewersLeft = TurntableViewer.active() === 0;
  WindowManager.open('turntable');
  var tw = wins()[wins().length - 1];
  await new Promise(function (r) { var t = Date.now(); (function poll() { if (TurntableViewer.active() === 1 || Date.now() - t > 15000) r(); else setTimeout(poll, 100); })(); });
  R.viewerStarted = TurntableViewer.active() === 1;
  var cv = tw.querySelector('.tt-canvas');
  var plainKept = cv.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));
  var ctrlKept = cv.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, bubbles: true, cancelable: true }));
  R.plainWheelScrolls = plainKept === true;
  R.ctrlWheelZooms = ctrlKept === false;
  closeAll();
  await wait(300);
  return R;
}
