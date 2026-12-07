// turntable.js — interactive 3D model of the turntable, mounted inside an OzalpOS window.
// Ported from the project's guide page viewer. three.js loads only when the first window opens.

var TurntableViewer = (function() {
  var ASSETS = 'projects/turntable/';
  var FAIL_MSG = 'The 3D model couldn’t load here, so this is a render of it.';
  var _threePromise = null;
  var _active = 0;

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (_threePromise) return _threePromise;
    _threePromise = new Promise(function(resolve, reject) {
      var s = document.createElement('script');
      s.src = api.threeUrl;
      s.onload = function() { window.THREE ? resolve() : reject(new Error('three missing')); };
      s.onerror = function() { _threePromise = null; s.parentNode.removeChild(s); reject(new Error('three failed')); };
      document.head.appendChild(s);
    });
    return _threePromise;
  }

  function b64(s, T) {
    var bin = atob(s), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new T(buf);
  }

  function mount(win) {
    var stage    = win.querySelector('.tt-stage');
    var canvas   = win.querySelector('.tt-canvas');
    var fallback = win.querySelector('.tt-fallback');
    var msg      = win.querySelector('.tt-msg');
    var playBtn  = win.querySelector('[data-tt="play"]');
    var slider   = win.querySelector('[data-tt="explode"]');
    var resetBtn = win.querySelector('[data-tt="reset"]');
    msg.textContent = 'Loading 3D model…';
    msg.hidden = false;

    function fail() {
      if (!win.isConnected) return;
      canvas.style.display = 'none';
      fallback.hidden = false;
      msg.textContent = FAIL_MSG;
      msg.hidden = false;
      playBtn.disabled = true; slider.disabled = true; resetBtn.disabled = true;
    }

    var modelUrl = api.modelUrl;
    var modelPromise = fetch(modelUrl).then(function(r) {
      if (!r.ok) throw new Error('model ' + r.status);
      return r.json();
    });
    Promise.all([loadThree(), modelPromise]).then(function(res) {
      if (!win.isConnected) return;
      start(win, res[1], stage, canvas, msg, playBtn, slider, resetBtn, fail);
    }).catch(fail);
  }

  function start(win, m, stage, canvas, msg, playBtn, slider, resetBtn, fail) {
    var THREE = window.THREE;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { fail(); return; }
    _active++;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(32, 1.6, 0.01, 20);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c4da, 0.95));
    var key = new THREE.DirectionalLight(0xffffff, 1.05); key.position.set(-0.6, 1.0, 0.8); scene.add(key);
    var rim = new THREE.DirectionalLight(0xdfe8ff, 0.55); rim.position.set(0.7, 0.6, -0.9); scene.add(rim);
    var fill = new THREE.DirectionalLight(0xffffff, 0.3); fill.position.set(0.8, 0.2, 0.6); scene.add(fill);

    // CAD is millimetres with Z up; three is metres with Y up
    var root = new THREE.Group(); root.rotation.x = -Math.PI / 2; root.scale.setScalar(0.001); scene.add(root);

    var disposables = [];
    function keep(x) { disposables.push(x); return x; }

    // soft contact shadow
    (function() {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grd.addColorStop(0, 'rgba(20,30,60,0.32)'); grd.addColorStop(1, 'rgba(20,30,60,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      var tex = keep(new THREE.CanvasTexture(c));
      var sh = new THREE.Mesh(keep(new THREE.PlaneGeometry(420, 380)), keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })));
      sh.position.set(0, 40, -0.5); root.add(sh);
    })();

    var loader = new THREE.TextureLoader();
    function tex(name) { var t = keep(loader.load(ASSETS + name)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }

    var MAT = {};
    function material(col) {
      if (MAT[col]) return MAT[col];
      var metal = { '#c3c7ce': 0.55, '#b8bcc4': 0.8, '#c9a24a': 0.85, '#9aa0a8': 0.6 }[col] || 0.0;
      var rough = { '#101114': 0.32, '#07080c': 0.12, '#c3c7ce': 0.35 }[col] || 0.55;
      return (MAT[col] = keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(col).convertSRGBToLinear(), metalness: metal, roughness: rough, flatShading: true })));
    }

    var parts = [], spinG = new THREE.Group(), armG = new THREE.Group();
    root.add(spinG); root.add(armG);
    spinG.position.set(m.spindle[0], m.spindle[1], 0);
    armG.position.set(m.pivot[0], m.pivot[1], 0);
    m.parts.forEach(function(p) {
      var q = b64(p.pos, Int16Array), pos = new Float32Array(q.length);
      for (var i = 0; i < q.length; i += 3) {
        pos[i]     = (q[i]     + 32767) * p.sc[0] + p.lo[0];
        pos[i + 1] = (q[i + 1] + 32767) * p.sc[1] + p.lo[1];
        pos[i + 2] = (q[i + 2] + 32767) * p.sc[2] + p.lo[2];
      }
      var g = keep(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(new THREE.BufferAttribute(b64(p.idx, p.idx32 ? Uint32Array : Uint16Array), 1));
      g.computeVertexNormals();
      var mesh = new THREE.Mesh(g, material(p.color));
      var parent = p.group === 'spin' ? spinG : p.group === 'arm' ? armG : root;
      var base = parent === spinG ? new THREE.Vector3(-m.spindle[0], -m.spindle[1], 0)
               : parent === armG ? new THREE.Vector3(-m.pivot[0], -m.pivot[1], 0) : new THREE.Vector3();
      mesh.position.copy(base);
      parent.add(mesh);
      parts.push({ mesh: mesh, base: base, ex: new THREE.Vector3().fromArray(p.explode) });
    });

    // screen picture: idle cover, or now playing once the arm is on the record
    var coverTex = tex('cover.jpg'), playingTex = tex('playing.jpg');
    var c = m.screen.corners, sg = keep(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([].concat(c[0], c[1], c[2], c[3])), 3));
    sg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    sg.setIndex([0, 1, 2, 0, 2, 3]);
    var screenMat = keep(new THREE.MeshBasicMaterial({ map: coverTex, side: THREE.DoubleSide, toneMapped: false }));
    var screenMesh = new THREE.Mesh(sg, screenMat);
    root.add(screenMesh);
    parts.push({ mesh: screenMesh, base: new THREE.Vector3(), ex: new THREE.Vector3().fromArray(m.screen.explode) });

    // record label
    var L = m.label;
    var labelMesh = new THREE.Mesh(keep(new THREE.CircleGeometry(L.r, 64)), keep(new THREE.MeshStandardMaterial({ map: tex('label.jpg'), roughness: 0.5 })));
    var lb = new THREE.Vector3(L.centre[0] - m.spindle[0], L.centre[1] - m.spindle[1], L.centre[2]);
    labelMesh.position.copy(lb); spinG.add(labelMesh);
    parts.push({ mesh: labelMesh, base: lb, ex: new THREE.Vector3().fromArray(L.explode) });

    // camera orbit (drag / wheel / pinch, double-tap to reset)
    var target = new THREE.Vector3(0, 0.075, -0.035), az0 = -0.5, el0 = 0.36, r0 = 0.6;
    var az = az0, el = el0, r = r0, touched = false, ptrs = {}, pinch0 = 0, lastTap = 0;
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function reset() { az = az0; el = el0; r = r0; }
    canvas.addEventListener('pointerdown', function(e) {
      canvas.setPointerCapture(e.pointerId); ptrs[e.pointerId] = [e.clientX, e.clientY]; touched = true;
      var now = Date.now(); if (now - lastTap < 300) reset(); lastTap = now;
    });
    canvas.addEventListener('pointermove', function(e) {
      if (!ptrs[e.pointerId]) return;
      var ids = Object.keys(ptrs);
      if (ids.length === 1) {
        var p = ptrs[e.pointerId];
        az -= (e.clientX - p[0]) * 0.008;
        if (e.pointerType === 'mouse') el = clamp(el + (e.clientY - p[1]) * 0.006, 0.05, 1.45);
      }
      ptrs[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch0) r = clamp(r * pinch0 / dist, 0.32, 2.2);
        pinch0 = dist;
      }
    });
    function up(e) { delete ptrs[e.pointerId]; pinch0 = 0; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function(e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); touched = true; r = clamp(r * (1 + e.deltaY * 0.0012), 0.32, 2.2); }, { passive: false });
    resetBtn.addEventListener('click', function() { reset(); touched = false; });

    // play + explode
    var playing = false, armA = 0, spin = 0, spinV = 0, explode = 0, exTarget = 0, onRecord = false;
    playBtn.addEventListener('click', function() {
      playing = !playing;
      playBtn.textContent = playing ? '■ Put the arm back' : '▶ Lift the arm';
    });
    slider.addEventListener('input', function(e) { exTarget = e.target.value / 100; });

    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    resize();
    msg.hidden = true;

    var last = performance.now(), stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      disposables.forEach(function(d) { d.dispose(); });
      renderer.dispose();
      _active--;
    }
    function loop(now) {
      if (!win.isConnected) { stop(); return; }
      requestAnimationFrame(loop);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!touched) az += dt * 0.12;
      // arm swings on, platter spins at 33 1/3 rpm
      armA += ((playing ? m.play_deg : 0) - armA) * Math.min(1, dt * 3);
      armG.rotation.z = armA * Math.PI / 180;
      var nowOn = playing && Math.abs(armA - m.play_deg) < 3;
      if (nowOn !== onRecord) { onRecord = nowOn; screenMat.map = onRecord ? playingTex : coverTex; screenMat.needsUpdate = true; }
      spinV += ((onRecord ? 3.49 : 0) - spinV) * Math.min(1, dt * 1.5);
      spin -= spinV * dt; spinG.rotation.z = spin;
      explode += (exTarget - explode) * Math.min(1, dt * 6);
      parts.forEach(function(p) { p.mesh.position.copy(p.base).addScaledVector(p.ex, explode); });
      var rr = r * (1 + 0.55 * explode), ty = target.y + 0.11 * explode;
      cam.position.set(target.x + rr * Math.sin(az) * Math.cos(el), ty + rr * Math.sin(el), target.z + rr * Math.cos(az) * Math.cos(el));
      cam.lookAt(target.x, ty, target.z);
      renderer.render(scene, cam);
    }
    requestAnimationFrame(loop);
  }

  var api = {
    modelUrl: ASSETS + 'model.json',
    threeUrl: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    mount: mount,
    active: function() { return _active; }
  };
  return api;
})();
