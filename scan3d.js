// 3D view of the joined scan (three.js). Frame of the STEP file, in mm, z up.
import * as THREE from './vendor/three.min.js';      // three.js 0.188, only the parts used here
const { OrbitControls } = THREE;

const D = window.SCAN, A = D.anim, root = document.documentElement, $ = id => document.getElementById(id);
const T0 = [0, 15, 18, 33, 36, 51], END = 51, DT = 0.1, N = A.p.length;
const NAMES = { fr: ['Extérieur', 'Montée', 'Dessus', 'Descente', 'Intérieur'], zh: ['外圈', '上升', '正上方', '下降', '内圈'] };
const box = $('scan3d'), stage = $('stage3d'), bar = $('time3d'), playB = $('play3d');
const fr = () => root.lang === 'fr', L = (f, z) => fr() ? f : z;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
const V = a => new THREE.Vector3(...a);

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { renderer = null; }
if (renderer) start();          // otherwise the flat drawing stays in place

function start() {
  $('c-path').hidden = true; box.hidden = false; $('flatcap').hidden = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 2, 1, 1000);
  camera.up.set(0, 0, 1);
  const ctl = new OrbitControls(camera, renderer.domElement);
  ctl.enableZoom = false; ctl.enablePan = false; ctl.maxPolarAngle = Math.PI * .49;
  renderer.domElement.style.touchAction = 'pan-y';      // vertical swipes still scroll the page
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4b0, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-60, -90, 140); scene.add(sun);

  /* schematic arch between the outer and the inner path */
  const ring = [...D.path[0], ...[...D.path[4]].reverse()].map(p => new THREE.Vector2(p[0], p[1]));
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(ring), { depth: 13, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xf1dfc8, roughness: .85, transparent: true, opacity: .74, depthWrite: false }));
  arch.position.z = -16; scene.add(arch);
  const grid = new THREE.GridHelper(100, 10); grid.rotation.x = Math.PI / 2; grid.position.z = -16.1; scene.add(grid);

  /* path: thin line for the whole segment, tube for the part already scanned */
  const RAD = 8, seg = D.path.map((pts, j) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(V)), n = j % 2 ? 30 : 240;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n, .6, RAD), new THREE.MeshBasicMaterial());
    const thin = new THREE.Mesh(new THREE.TubeGeometry(curve, n, .2, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55 }));
    thin.renderOrder = -1; scene.add(tube, thin);      // drawn before the see-through arch
    return { tube, thin, n, mid: curve.getPointAt([.62, .5, .5, .5, .36][j]) };
  });
  /* share of its segment already travelled at each time sample */
  const segOf = t => Math.min(4, T0.findIndex((v, i) => t >= v && t < (T0[i + 1] ?? 1e9)));
  const done = new Float32Array(N);
  for (let j = 0; j < 5; j++) {
    const a = Math.round(T0[j] / DT), b = Math.round(T0[j + 1] / DT); let s = 0; const c = [0];
    for (let i = a + 1; i <= b; i++) c.push(s += V(A.p[i]).distanceTo(V(A.p[i - 1])));
    c.forEach((v, k) => { if (a + k < b || j === 4) done[a + k] = v / s; });
  }

  /* scanner: only its last 33 mm are drawn */
  const tool = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x59646f, roughness: .5 });
  const cyl = (r1, r2, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24), steel); m.position.y = y; tool.add(m); };
  cyl(2.6, 2.6, 24, 21); cyl(2.6, .7, 8, 5);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial());
  tool.add(tip); scene.add(tool);

  /* labels (HTML, so they stay sharp) */
  const label = (cls) => { const e = document.createElement('span'); e.className = 'l3 ' + cls; stage.append(e); return e; };
  const tags = seg.map((s, j) => ({ e: label('num'), p: s.mid.clone().add(new THREE.Vector3(0, 0, j === 2 ? 3.5 : 0)).add(j === 0 ? new THREE.Vector3(2, -5, 0) : j === 4 ? new THREE.Vector3(4, 5, 0) : new THREE.Vector3(0, j % 2 ? 5 : 0, 0)) }));
  const ends = [{ e: label('end'), p: V(D.path[0][0]).add(new THREE.Vector3(-3, 5, 0)) }, { e: label('end'), p: V(D.path[4][59]).add(new THREE.Vector3(-2, 6, 0)) }];

  let t = 0, playing = false, speed = 4, dirty = true, visible = false, last = 0, now = -1;
  const Y = new THREE.Vector3(0, 1, 0), tilt = () => root.dataset.tilt === '15' ? 15 : 0;

  function pose() {
    const f = Math.min(t / DT, N - 1), i = Math.min(Math.floor(f), N - 2), a = f - i, U = A['u' + tilt()];
    const p = V(A.p[i]).lerp(V(A.p[i + 1]), a), u = V(U[i]).lerp(V(U[i + 1]), a).normalize(), j = segOf(t);
    tool.position.copy(p); tool.quaternion.setFromUnitVectors(Y, u);
    const q = t >= END ? 1 : done[i] + a * Math.max(0, (done[i + 1] >= done[i] ? done[i + 1] : 1) - done[i]);
    seg.forEach((s, k) => s.tube.geometry.setDrawRange(0, k < j ? Infinity : k > j ? 0 : Math.round(q * s.n) * RAD * 6));
    bar.value = t; $('read3d').textContent = `${num(t)} s   x ${num(p.x)}   y ${num(p.y)}   z ${num(p.z)} mm`;
    bar.setAttribute('aria-valuetext', `${num(t)} s, ${NAMES[fr() ? 'fr' : 'zh'][j]}`);
    if (j !== now) { now = j; mark(); }
  }
  const num = v => v.toLocaleString(fr() ? 'fr-FR' : 'zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace('-', '−');
  function mark() {
    tags.forEach((g, k) => { g.e.textContent = k === now ? `${k + 1} ${NAMES[fr() ? 'fr' : 'zh'][k]}` : k + 1; g.e.classList.toggle('on', k === now); });
    document.querySelectorAll('#t-seg button').forEach((b, k) => k === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  }
  function colors() {
    seg.forEach((s, k) => { const c = css('--s' + (k + 1)); s.tube.material.color.setStyle(c); s.thin.material.color.setStyle(c); tags[k].e.style.setProperty('--c', c); });
    tip.material.color.setStyle(css('--ink')); grid.material.vertexColors = false; grid.material.color.setStyle(css('--line')); grid.material.needsUpdate = true;
  }
  function text() {
    ends[0].e.textContent = L('départ', '起点'); ends[1].e.textContent = L('fin', '终点');
    playB.textContent = playing ? L('Pause', '暂停') : L('Lecture', '播放');
    stage.setAttribute('aria-label', L('Animation 3D du scanner le long de la trajectoire continue', '扫描头沿连续轨迹运动的 3D 动画'));
    bar.setAttribute('aria-label', L('Temps', '时间')); mark(); pose(); dirty = true;
  }
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.zoom = Math.min(1, w / h / 1.35); camera.updateProjectionMatrix(); dirty = true;
  }
  function view(name) {
    const c = new THREE.Vector3(0, -6, name === 'top' ? -6 : 4);
    const d = { iso: [-.45, -1, 1.05], top: [0, -.001, 1], side: [0, -1, .06] }[name];
    camera.position.copy(c).add(V(d).normalize().multiplyScalar({ top: 125, side: 125 }[name] ?? 160)); ctl.target.copy(c); ctl.update(); dirty = true;
    document.querySelectorAll('#view3d button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name));
  }
  function draw() {
    renderer.render(scene, camera); const w = stage.clientWidth, h = stage.clientHeight;
    [...tags, ...ends].forEach(g => { const q = g.p.clone().project(camera); g.e.style.transform = `translate(-50%,-50%) translate(${((q.x + 1) / 2 * w).toFixed(1)}px,${((1 - q.y) / 2 * h).toFixed(1)}px)`; });
  }
  function play(on) { playing = on; if (on && t >= END) t = 0; last = 0; text(); }
  function loop(ms) {
    if (!visible) return;
    if (playing) { if (last) { t += Math.min(.1, (ms - last) / 1000) * speed; if (t >= END) { t = END; play(false); } pose(); dirty = true; } last = ms; }
    if (dirty) { dirty = false; draw(); }
    requestAnimationFrame(loop);
  }
  const seek = v => { t = Math.max(0, Math.min(END, v)); pose(); dirty = true; };

  playB.onclick = () => play(!playing);
  bar.oninput = () => { const v = +bar.value; if (playing) play(false); seek(v); };
  $('speed3d').onchange = e => { speed = +e.target.value; };
  document.querySelectorAll('#view3d button').forEach(b => b.onclick = () => view(b.dataset.view));
  $('t-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) seek(T0[+b.dataset.j]); });
  ctl.addEventListener('change', () => { dirty = true; });
  ctl.addEventListener('start', () => document.querySelectorAll('#view3d button').forEach(b => b.setAttribute('aria-pressed', false)));
  document.addEventListener('scan:change', text);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { colors(); dirty = true; });
  new ResizeObserver(size).observe(stage);

  let first = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting; last = 0;
    if (visible && first) { first = false; play(true); }
    if (visible && !was) { dirty = true; requestAnimationFrame(loop); }
  }, { threshold: .15 }).observe(stage);

  colors(); size(); view('iso'); text();
}
