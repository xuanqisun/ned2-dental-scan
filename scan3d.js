// 3D view of the joined scan. Frame of the STEP file, in mm, z up.
import * as THREE from './vendor/three.min.js?v=6';
import { D, T0, L, V, num, css, tilt, sample, segOf, segNames, createView, createPath } from './view3d.js?v=6';

const $ = id => document.getElementById(id), A = D.anim;
let now = -1;
const view = createView({ box: $('scan3d'), stage: $('stage3d'), play: $('play3d'), bar: $('time3d'), speed: $('speed3d'), views: $('view3d') }, {
  speed: 4, wide: 1.35, onTime: pose, onText: text, onTheme: theme,
  views: { iso: { at: [0, -6, 4], dir: [-.45, -1, 1.05], dist: 160 }, top: { at: [0, -6, -6], dir: [0, -.001, 1], dist: 125 }, side: { at: [0, -6, 4], dir: [0, -1, .06], dist: 125 } }
});

let path, tool, tip, grid, tags, ends;
if (view) {                       // otherwise the flat drawing stays in place
  $('c-path').hidden = true; $('flatcap').hidden = true;
  const { scene } = view;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4b0, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-60, -90, 140); scene.add(sun);
  path = createPath(.6); scene.add(path.group);
  grid = new THREE.GridHelper(100, 10); grid.rotation.x = Math.PI / 2; grid.position.z = -16.1; scene.add(grid);

  tool = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: 0x59646f, roughness: .5 });      // only its last 33 mm are drawn
  const cyl = (r1, r2, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24), steel); m.position.y = y; tool.add(m); };
  cyl(2.6, 2.6, 24, 21); cyl(2.6, .7, 8, 5);
  tip = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial()); tool.add(tip); scene.add(tool);

  const at = [.62, .5, .5, .5, .36], off = [[2, -5, 0], [0, 5, 0], [0, 0, 3.5], [0, 5, 0], [4, 5, 0]];
  tags = path.seg.map((s, j) => view.label('num', s.curve.getPointAt(at[j]).add(V(off[j]))));
  ends = [view.label('end', V(D.path[0][0]).add(V([-3, 5, 0]))), view.label('end', V(D.path[4][59]).add(V([-2, 6, 0])))];
  $('t-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) view.seek(T0[+b.dataset.j]); });
  view.start('iso');
}

function pose(t) {
  const [i, a] = sample(t), U = A['u' + tilt()], j = segOf(t);
  const p = V(A.p[i]).lerp(V(A.p[i + 1]), a), u = V(U[i]).lerp(V(U[i + 1]), a).normalize();
  tool.position.copy(p); tool.quaternion.setFromUnitVectors(V([0, 1, 0]), u); path.set(t);
  $('read3d').textContent = `${num(t)} s   x ${num(p.x)}   y ${num(p.y)}   z ${num(p.z)} mm`;
  if (j !== now) { now = j; mark(); }
}
function mark() {
  tags.forEach((e, k) => { e.textContent = k === now ? `${k + 1} ${segNames()[k]}` : k + 1; e.classList.toggle('on', k === now); });
  document.querySelectorAll('#t-seg button').forEach((b, k) => k === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
}
function text() {
  ends[0].textContent = L('départ', '起点'); ends[1].textContent = L('fin', '终点');
  $('stage3d').setAttribute('aria-label', L('Animation 3D du scanner le long de la trajectoire continue', '扫描头沿连续轨迹运动的 3D 动画')); mark();
}
function theme() {
  path.theme(); tags.forEach((e, k) => e.style.setProperty('--c', css('--s' + (k + 1))));
  tip.material.color.setStyle(css('--ink')); grid.material.vertexColors = false; grid.material.color.setStyle(css('--line')); grid.material.needsUpdate = true;
}
