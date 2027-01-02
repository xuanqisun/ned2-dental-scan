// 3D view of the whole robot during the joined scan. Base frame, in mm, z up.
import * as THREE from './vendor/three.min.js?v=6';
import { D, L, num, css, tilt, sample, createView, createPath } from './view3d.js?v=6';
import { createRobot } from './ned2model.js?v=6';

const $ = id => document.getElementById(id), A = D.anim;
const view = createView({ box: $('robot3d'), stage: $('stageR'), play: $('playR'), bar: $('timeR'), speed: $('speedR'), views: $('viewR') }, {
  speed: 2, wide: 1.55, fov: 28, onTime: pose, onText: text, onTheme: theme,
  views: { all: { at: [135, 0, 190], dir: [.42, -1, .42], dist: 1130 }, side: { at: [140, 0, 195], dir: [0, -1, .03], dist: 1060 }, near: { at: [292, 0, 140], dir: [.35, -1, .75], dist: 360 } }
});

let robot, path, floor, tags, pinned = -1;
if (view) {                       // otherwise the video stays in place
  $('film').hidden = true; $('filmcap').hidden = true;
  const { scene, renderer } = view;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pm.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(-160, -420, 720); sun.target.position.set(130, 0, 60); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 1500 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .6; sun.shadow.radius = 5; scene.add(sun, sun.target);

  robot = createRobot(); scene.add(robot.root);
  path = createPath(.9); path.group.rotation.z = Math.PI; path.group.position.set(300, 0, 110); path.arch.castShadow = true; scene.add(path.group);      // fixed pose of the arch
  const stand = new THREE.MeshStandardMaterial({ color: 0xb9c2cb, roughness: .6 });
  [[new THREE.CylinderGeometry(44, 44, 6, 64), 91], [new THREE.CylinderGeometry(13, 13, 82, 32), 47], [new THREE.CylinderGeometry(46, 50, 6, 64), 3]].forEach(([g, z]) => { const m = new THREE.Mesh(g.rotateX(Math.PI / 2), stand); m.position.set(300, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShadowMaterial({ opacity: .2 })); shade.receiveShadow = true; shade.position.z = -.4; scene.add(shade);
  floor = new THREE.GridHelper(1000, 10); floor.rotation.x = Math.PI / 2; floor.position.set(100, 0, -.6); scene.add(floor);

  tags = robot.joints.map(j => view.label('joint', j.anchor)); tags.forEach((e, i) => { e.innerHTML = `q<sub>${i + 1}</sub>`; });
  $('gauges').innerHTML = D.qmin.map((v, i) => `<button type="button" data-i="${i}" aria-pressed="false"><span class="g1"><b>q<sub>${i + 1}</sub></b><output></output></span><span class="trk"><i></i></span><span class="g2"><span>${num(v, 0)}</span><span>${num(D.qmax[i], 0)}</span></span></button>`).join('');
  const gs = [...$('gauges').children];
  const show = k => { robot.highlight(k); tags.forEach((e, i) => e.classList.toggle('on', i === k)); view.redraw(); };
  gs.forEach((b, i) => { b.onpointerenter = () => show(i); b.onpointerleave = () => show(pinned); b.onclick = () => { pinned = pinned === i ? -1 : i; gs.forEach((c, k) => c.setAttribute('aria-pressed', k === pinned)); show(pinned); }; });
  $('modeR').querySelectorAll('button').forEach(b => b.onclick = () => { $('modeR').querySelectorAll('button').forEach(c => c.setAttribute('aria-pressed', c === b)); robot.skeleton(b.dataset.mode === 'joints'); view.redraw(); });
  document.addEventListener('scan:seek', e => view.seek(e.detail));
  view.start('all');
}

function pose(t) {
  const [i, a] = sample(t), Q = A['q' + tilt()], q = Q[i].map((v, k) => v + a * (Q[i + 1][k] - v));
  robot.set(q); path.set(t);
  [...$('gauges').children].forEach((b, k) => { b.querySelector('output').textContent = num(q[k]) + '°'; b.querySelector('i').style.left = (q[k] - D.qmin[k]) / (D.qmax[k] - D.qmin[k]) * 100 + '%'; });
  document.dispatchEvent(new CustomEvent('scan:time', { detail: t }));
}
function text() { $('stageR').setAttribute('aria-label', L('Animation 3D du robot Ned2 pendant le scan', 'Ned2 机器人扫描过程的 3D 动画')); }
function theme() { path.theme(); floor.material.vertexColors = false; floor.material.color.setStyle(css('--line')); floor.material.needsUpdate = true; robot.mat.axis.color.setStyle(css('--ink')); robot.mat.bone.color.setStyle(css('--ink2')); }
