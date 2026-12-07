// turntable.js — Omar's 3D-printed Bluetooth turntable, on a little shelf on the wall above the desk.
//
// The model comes from the project's CAD (projects/turntable/model.json): every part is a mesh in
// millimetres with Z up, positions packed as int16 + per-axis scale/offset, indices as base64.
// Parts tagged 'spin' turn with the platter, parts tagged 'arm' swing with the tonearm.
// "Play it" swings the arm onto the record, spins the platter up to 33 1/3 rpm and switches the
// little screen to Now Playing; stopping reverses it.

import * as THREE from 'three';
import * as TX from './textures.js';

const ASSETS = 'projects/turntable/';
const RPM_33 = 3.49;            // rad/s
const SHELF = { x: 0.77, y: 1.16, yaw: -0.2 };

export async function loadTurntableModel(url = ASSETS + 'model.json') {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const m = await r.json();
    return m && Array.isArray(m.parts) && m.parts.length ? m : null;
  } catch (e) {
    return null;
  }
}

function b64(s, T) {
  const bin = atob(s), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new T(u8.buffer);
}

function texture(loader, name) {
  const t = loader.load(ASSETS + name);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const METAL = { '#c3c7ce': 0.55, '#b8bcc4': 0.8, '#c9a24a': 0.85, '#9aa0a8': 0.6 };
const ROUGH = { '#101114': 0.32, '#07080c': 0.12, '#c3c7ce': 0.35 };

// Builds the shelf and the turntable and adds them to the scene. Sets parts.turntable.
// Everything is assembled off-scene first, so a bad model throws before anything is added.
export function buildTurntable(scene, parts, m, { wallZ }) {
  const mats = {};
  const material = (col) => mats[col] || (mats[col] = new THREE.MeshStandardMaterial({
    color: col, metalness: METAL[col] || 0, roughness: ROUGH[col] || 0.55, flatShading: true
  }));

  // CAD is millimetres with Z up; the scene is metres with Y up.
  const root = new THREE.Group();
  root.rotation.x = -Math.PI / 2;
  root.scale.setScalar(0.001);
  const spinG = new THREE.Group(), armG = new THREE.Group();
  spinG.position.set(m.spindle[0], m.spindle[1], 0);
  armG.position.set(m.pivot[0], m.pivot[1], 0);
  root.add(spinG, armG);

  m.parts.forEach((p) => {
    const q = b64(p.pos, Int16Array), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) {
      pos[i] = (q[i] + 32767) * p.sc[0] + p.lo[0];
      pos[i + 1] = (q[i + 1] + 32767) * p.sc[1] + p.lo[1];
      pos[i + 2] = (q[i + 2] + 32767) * p.sc[2] + p.lo[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(b64(p.idx, p.idx32 ? Uint32Array : Uint16Array), 1));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material(p.color));
    mesh.name = p.name;
    mesh.castShadow = mesh.receiveShadow = true;
    if (p.group === 'spin') {
      // Centre each spinning part on the spindle. In the CAD the platter sits 3 mm off the spindle,
      // which made the record wobble and sit off-centre under its label.
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        x0 = Math.min(x0, pos[i]); x1 = Math.max(x1, pos[i]);
        y0 = Math.min(y0, pos[i + 1]); y1 = Math.max(y1, pos[i + 1]);
      }
      mesh.position.set(-(x0 + x1) / 2, -(y0 + y1) / 2, 0);
      spinG.add(mesh);
    }
    else if (p.group === 'arm') { mesh.position.set(-m.pivot[0], -m.pivot[1], 0); armG.add(mesh); }
    else root.add(mesh);
  });

  const loader = new THREE.TextureLoader();

  // The little screen in the album sleeve: the idle cover, or Now Playing once the arm is on the record.
  const coverTex = texture(loader, 'cover.jpg'), playingTex = texture(loader, 'playing.jpg');
  // In the CAD the picture sits 0.05 mm in front of the glossy glass, which flickered through it from
  // across the room. Lift it 0.6 mm off the glass (still behind the sleeve's 1.45 mm bezel).
  const c = m.screen.corners.map((v) => new THREE.Vector3(...v));
  const normal = new THREE.Vector3().subVectors(c[1], c[0]).cross(new THREE.Vector3().subVectors(c[3], c[0])).normalize();
  c.forEach((v) => v.addScaledVector(normal, 0.6));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.flatMap((v) => v.toArray())), 3));
  sg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  sg.setIndex([0, 1, 2, 0, 2, 3]);
  const screenMat = new THREE.MeshBasicMaterial({ map: coverTex, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const picture = new THREE.Mesh(sg, screenMat);
  picture.name = 'screen_picture';
  root.add(picture);

  // Record label.
  const L = m.label;
  // Centred on the spindle and lifted 0.4 mm off the record (the CAD has it 0.06 mm above, which flickers).
  const label = new THREE.Mesh(new THREE.CircleGeometry(L.r, 64), new THREE.MeshStandardMaterial({
    map: texture(loader, 'label.jpg'), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4
  }));
  label.name = 'label';
  label.position.set(L.centre[0] - m.spindle[0], L.centre[1] - m.spindle[1], L.centre[2] + 0.4);
  spinG.add(label);

  // The prop: turned a little toward the room, then pushed back against the wall on top of the shelf.
  const tt = new THREE.Group();
  tt.add(root);
  tt.rotation.y = SHELF.yaw;
  tt.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tt);
  const size = box.getSize(new THREE.Vector3());
  const gap = 0.012;
  tt.position.set(SHELF.x - (box.min.x + box.max.x) / 2, SHELF.y - box.min.y, wallZ + gap - box.min.z);
  tt.userData.prop = 'turntable';
  tt.name = 'turntable';

  // Floating shelf with two brackets, sized to the turntable's footprint.
  const shelf = new THREE.Group();
  const W = size.x + 0.08, D = size.z + gap + 0.02, T = 0.024;
  const wood = new THREE.MeshPhysicalMaterial({ map: TX.woodTexture(), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), wood);
  board.position.set(SHELF.x, SHELF.y - T / 2, wallZ + D / 2);
  shelf.add(board);
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2b2f, metalness: 0.7, roughness: 0.4 });
  [-1, 1].forEach((s) => {
    const x = SHELF.x + s * (W / 2 - 0.05);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, D * 0.8), steel);
    arm.position.set(x, SHELF.y - T - 0.003, wallZ + D * 0.4);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.006), steel);
    post.position.set(x, SHELF.y - T - 0.055, wallZ + 0.003);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, Math.hypot(0.1, D * 0.6)), steel);
    brace.position.set(x, SHELF.y - T - 0.055, wallZ + D * 0.3);
    brace.rotation.x = -Math.atan2(0.1, D * 0.6);   // low at the wall, up to the front of the arm
    shelf.add(arm, post, brace);
  });
  shelf.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // Arm and platter state.
  let playing = false, armA = 0, spin = 0, spinV = 0, onRecord = false;
  function update(dt) {
    const goal = playing ? m.play_deg : 0;
    const prevArm = armA;
    armA += (goal - armA) * Math.min(1, dt * 3);
    if (Math.abs(goal - armA) < 1e-3) armA = goal;
    armG.rotation.z = THREE.MathUtils.degToRad(armA);
    const nowOn = playing && Math.abs(armA - m.play_deg) < 3;
    if (nowOn !== onRecord) {
      onRecord = nowOn;
      screenMat.map = onRecord ? playingTex : coverTex;
      screenMat.needsUpdate = true;
    }
    spinV += ((onRecord ? RPM_33 : 0) - spinV) * Math.min(1, dt * 1.5);
    if (!onRecord && spinV < 1e-3) spinV = 0;
    spin -= spinV * dt;
    spinG.rotation.z = spin;
    return armA !== prevArm || spinV > 0;
  }

  scene.add(shelf, tt);
  parts.turntable = {
    group: tt,
    get playing() { return playing; },
    toggle() { playing = !playing; return playing; },
    update,
    state: () => ({ playing, arm: armA, spinV })
  };
}
