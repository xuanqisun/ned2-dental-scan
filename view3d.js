// Shared parts of the two 3D views: player, camera, labels, scanned path.
import * as THREE from './vendor/three.min.js?v=4';      // three.js 0.188, only the parts used here

const root = document.documentElement;
export const D = window.SCAN ?? globalThis.SCAN, T0 = [0, 15, 18, 33, 36, 51], END = 51, DT = 0.1;
export const fr = () => root.lang === 'fr', L = (f, z) => fr() ? f : z;
export const segNames = () => L(['Extérieur', 'Montée', 'Dessus', 'Descente', 'Intérieur'], ['外圈', '上升', '正上方', '下降', '内圈']);
export const css = n => getComputedStyle(root).getPropertyValue(n).trim();
export const V = a => new THREE.Vector3(...a);
export const tilt = () => root.dataset.tilt === '15' ? 15 : 0;
export const num = (v, d = 1) => v.toLocaleString(fr() ? 'fr-FR' : 'zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
export const segOf = t => Math.min(4, T0.findIndex((v, i) => t >= v && t < (T0[i + 1] ?? 1e9)));
export const sample = t => { const f = Math.min(t / DT, D.anim.p.length - 1), i = Math.min(Math.floor(f), D.anim.p.length - 2); return [i, f - i]; };

/* Player. ui: { box, stage, play, bar, speed, views } ; opt: { views, fov, speed, wide, onTime, onText, onTheme } */
export function createView(ui, opt) {
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  ui.box.hidden = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); ui.stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(opt.fov ?? 32, 2, 1, 4000); camera.up.set(0, 0, 1);
  const ctl = new THREE.OrbitControls(camera, renderer.domElement);
  ctl.enableZoom = false; ctl.enablePan = false; ctl.maxPolarAngle = Math.PI * .49;
  renderer.domElement.style.touchAction = 'pan-y';      // vertical swipes still scroll the page
  const labels = []; let t = 0, playing = false, speed = opt.speed, dirty = true, visible = false, last = 0;
  const btns = [...ui.views.querySelectorAll('button')], press = n => btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === n));

  const time = () => { ui.bar.value = t; ui.bar.setAttribute('aria-valuetext', `${num(t)} s, ${segNames()[segOf(t)]}`); opt.onTime(t); dirty = true; };
  const text = () => { ui.play.textContent = playing ? L('Pause', '暂停') : L('Lecture', '播放'); ui.bar.setAttribute('aria-label', L('Temps', '时间')); opt.onText(); time(); };
  const play = on => { playing = on; if (on && t >= END) t = 0; last = 0; text(); };
  const seek = v => { t = Math.max(0, Math.min(END, v)); time(); };
  const setView = n => { const v = opt.views[n]; ctl.target.set(...v.at); camera.position.copy(ctl.target).add(V(v.dir).normalize().multiplyScalar(v.dist)); ctl.update(); press(n); dirty = true; };
  const size = () => { const w = ui.stage.clientWidth, h = ui.stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.zoom = Math.min(1, w / h / opt.wide); camera.updateProjectionMatrix(); dirty = true; };
  const label = (cls, at) => { const e = document.createElement('span'); e.className = 'l3 ' + cls; ui.stage.append(e); labels.push({ e, at }); return e; };
  const q = new THREE.Vector3();
  const draw = () => {
    renderer.render(scene, camera); const w = ui.stage.clientWidth, h = ui.stage.clientHeight;
    labels.forEach(g => { g.at.isObject3D ? g.at.getWorldPosition(q) : q.copy(g.at); q.project(camera); g.e.style.transform = `translate(-50%,-50%) translate(${((q.x + 1) / 2 * w).toFixed(1)}px,${((1 - q.y) / 2 * h).toFixed(1)}px)`; });
  };
  const loop = ms => {
    if (!visible) return;
    if (playing) { if (last) { t += Math.min(.1, (ms - last) / 1000) * speed; if (t >= END) { t = END; play(false); } time(); } last = ms; }
    if (dirty) { dirty = false; draw(); }
    requestAnimationFrame(loop);
  };
  ui.play.onclick = () => play(!playing);
  ui.bar.oninput = () => { const v = +ui.bar.value; if (playing) play(false); seek(v); };
  ui.speed.onchange = e => { speed = +e.target.value; };
  btns.forEach(b => b.onclick = () => setView(b.dataset.view));
  ctl.addEventListener('change', () => { dirty = true; }); ctl.addEventListener('start', () => press(''));
  document.addEventListener('scan:change', text);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { opt.onTheme(); dirty = true; });

  const start = first => {      // called once the scene is ready
    opt.onTheme(); size(); setView(first); text(); new ResizeObserver(size).observe(ui.stage);
    let auto = !matchMedia('(prefers-reduced-motion:reduce)').matches;
    new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; last = 0; if (visible && auto) { auto = false; play(true); } if (visible && !was) { dirty = true; requestAnimationFrame(loop); } }, { threshold: .15 }).observe(ui.stage);
  };
  return { scene, camera, renderer, label, seek, start, redraw: () => { dirty = true; } };
}

/* Schematic arch and the five segments: thin line = whole path, tube = part already scanned. STEP frame, mm. */
export function createPath(radius) {
  const group = new THREE.Group(), RAD = 8, N = D.anim.p.length;
  const ring = [...D.path[0], ...[...D.path[4]].reverse()].map(p => new THREE.Vector2(p[0], p[1]));
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(ring), { depth: 13, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xf1dfc8, roughness: .85, transparent: true, opacity: .74, depthWrite: false }));
  arch.position.z = -16; group.add(arch);
  const seg = D.path.map((pts, j) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(V)), n = j % 2 ? 30 : 240;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n, radius, RAD), new THREE.MeshBasicMaterial());
    const thin = new THREE.Mesh(new THREE.TubeGeometry(curve, n, radius / 3, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55 }));
    thin.renderOrder = -1; group.add(tube, thin);      // drawn before the see-through arch
    return { tube, thin, n, curve };
  });
  const done = new Float32Array(N);                    // share of its segment travelled at each sample
  for (let j = 0; j < 5; j++) {
    const a = Math.round(T0[j] / DT), b = Math.round(T0[j + 1] / DT), c = [0]; let s = 0;
    for (let i = a + 1; i <= b; i++) c.push(s += V(D.anim.p[i]).distanceTo(V(D.anim.p[i - 1])));
    c.forEach((v, k) => { if (a + k < b || j === 4) done[a + k] = v / s; });
  }
  return {
    group, arch, seg,
    set(t) { const [i, a] = sample(t), j = segOf(t), q = t >= END ? 1 : done[i] + a * ((done[i + 1] >= done[i] ? done[i + 1] : 1) - done[i]); seg.forEach((s, k) => s.tube.geometry.setDrawRange(0, k < j ? Infinity : k > j ? 0 : Math.round(q * s.n) * RAD * 6)); },
    theme() { seg.forEach((s, k) => { const c = css('--s' + (k + 1)); s.tube.material.color.setStyle(c); s.thin.material.color.setStyle(c); }); }
  };
}
