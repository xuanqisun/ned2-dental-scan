// 3D model of the Ned2, built on the same modified DH table (Khalil) as the MATLAB code.
// Axis positions and lengths are the real ones (mm). The covers are simplified shapes, not Niryo's CAD.
import * as THREE from './vendor/three.min.js?v=4';

const RAD = Math.PI / 180;
export const DH = { alpha: [0, 90, 0, 90, -90, 90], d: [0, 0, 221.3, 32.5, 0, 9.25], off: [0, 86.9, 3.1, 0, 0, 0], r: [166.3, 0, 0, 235, 0, 48.2], tool: 100 };
/* exact link geometry of the URDF behind the rounded values above */
DH.d[2] = Math.hypot(12, 221); DH.off[1] = Math.atan2(221, 12) / RAD; DH.off[2] = 90 - DH.off[1];

export function createRobot() {
  const mat = {
    body: new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: .45, metalness: .05 }),
    base: new THREE.MeshStandardMaterial({ color: 0xcfd6dd, roughness: .55, metalness: .05 }),
    tool: new THREE.MeshStandardMaterial({ color: 0x39424c, roughness: .4, metalness: .25 }),
    bone: new THREE.MeshStandardMaterial({ color: 0x6d7985, roughness: .5 }),
    axis: new THREE.MeshBasicMaterial({ color: 0x17212b })
  };
  const joints = [], bones = [], covers = [mat.body, mat.base];
  const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const cyl = (g, r1, r2, z0, z1, m) => { const o = add(g, new THREE.CylinderGeometry(r2, r1, z1 - z0, 48).rotateX(Math.PI / 2), m, 0, 0, (z0 + z1) / 2); return o; };      // along z, r1 at z0
  const bar = (g, a, b, r1, r2, w, m) => {      // rounded arm between two axes, in the xy plane, thickness w along z
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.acos((r1 - r2) / len), s = new THREE.Shape(), bev = 4;
    s.absarc(0, 0, r1 - bev, k, 2 * Math.PI - k); s.absarc(len, 0, r2 - bev, -k, k);
    const o = add(g, new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 32 }).translate(0, 0, bev - w / 2), m, a[0], a[1], 0);
    o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return o;
  };
  const bone = (g, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), o = add(g, new THREE.CylinderGeometry(4, 4, v.length(), 16), mat.bone); o.position.copy(A).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); o.visible = false; bones.push(o); };

  /* chain of frames: fix[i] is before the rotation of joint i, rot[i] after it */
  const root = new THREE.Group(), fix = [], rot = []; let parent = root;
  for (let i = 0; i < 6; i++) {
    const S = new THREE.Group(), Q = new THREE.Group(), R = new THREE.Group();
    S.rotation.x = DH.alpha[i] * RAD; S.position.x = DH.d[i]; R.position.z = DH.r[i] + (i === 5 ? DH.tool : 0);
    parent.add(S); S.add(Q); Q.add(R); fix.push(S); rot.push(Q); parent = R;
  }
  const tip = parent;

  /* covers */
  add(root, new THREE.RoundedBoxGeometry(190, 182, 62, 6, 16), mat.base, 0, 0, 31); cyl(root, 62, 56, 60, 84, mat.base);
  cyl(rot[0], 54, 50, 108, 128, mat.body); add(rot[0], new THREE.RoundedBoxGeometry(76, 62, 66, 6, 20), mat.body, 0, 0, 152);
  bar(rot[1], [0, 0], [DH.d[2], 0], 37, 31, 50, mat.body);
  bar(rot[2], [0, 0], [32.5, 0], 31, 30, 46, mat.body); cyl(fix[3], 29, 29, 0, 46, mat.body);
  cyl(rot[3], 28, 21, 70, 196, mat.body);
  [-1, 1].forEach(s => add(rot[3], new THREE.RoundedBoxGeometry(34, 9, 66, 4, 4), mat.body, 0, s * 19, 218));      // fork of the wrist
  cyl(fix[5], 15, 15, 0, 20, mat.body); cyl(rot[5], 14, 20, 36, 48.2, mat.body);
  /* scanner: straight rod, 100 mm, in line with axis 6 */
  const z = DH.r[5]; cyl(rot[5], 11, 11, z, z + 52, mat.tool); cyl(rot[5], 11, 6, z + 52, z + 66, mat.tool); cyl(rot[5], 6, 5, z + 66, z + 94, mat.tool); cyl(rot[5], 5, 1, z + 94, z + 100, mat.tool);

  /* revolute joints: drum on the axis, [frame, radius, from, to, half length of the axis line, label position] */
  [[0, 57, 84, 108, [-5, 255], [0, -78, 96]], [1, 29, -46, 46, [-85, 85], [22, 0, 62]], [2, 24, -42, 42, [-80, 80], [20, 0, 58]], [3, 31, 46, 70, [-60, 100], [50, 0, 58]], [4, 15, -30, 30, [-62, 62], [0, 0, 46]], [5, 18, 20, 36, [-60, 50], [36, 0, 28]]].forEach(([i, r, a, b, ax, lab]) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x2a62b5, roughness: .35, metalness: .15 }), drum = cyl(rot[i], r, r, a, b, m), dark = new THREE.MeshStandardMaterial({ color: 0x1b2f4d, roughness: .5 });
    /* mark on the end faces, so that the rotation can be seen */
    [a, b].forEach((zz, k) => { add(rot[i], new THREE.TorusGeometry(r * .99, 1.3, 10, 64), dark, 0, 0, zz); if (i === 1 || i === 2 || i === 4) add(rot[i], new THREE.BoxGeometry(r * 1.1, r * .16, 1.2), dark, r * .25, 0, zz + (k ? .4 : -.4)); });
    const line = new THREE.Group(); line.visible = false; fix[i].add(line);      // axis z of joint i, arrow towards +z
    [cyl(line, 1.3, 1.3, ax[0], ax[1], mat.axis), cyl(line, [6, 6, 6, 10, 6, 16][i], .1, ax[1], ax[1] + 18, mat.axis)].forEach(o => { o.castShadow = o.receiveShadow = false; });
    const anchor = new THREE.Group(); anchor.position.set(...lab); fix[i].add(anchor);
    joints.push({ drum, mat: m, line, anchor });
  });

  /* skeleton, shown when the covers are transparent */
  bone(rot[0], [0, 0, 0], [0, 0, 166.3]); bone(rot[1], [0, 0, 0], [DH.d[2], 0, 0]); bone(rot[2], [0, 0, 0], [32.5, 0, 0]);
  bone(fix[3], [0, 0, 0], [0, 0, 235]); bone(rot[4], [0, 0, 0], [9.25, 0, 0]); bone(fix[5], [0, 0, 0], [0, 0, 48.2]);

  return {
    root, tip, joints, mat,
    set(q) { rot.forEach((g, i) => { g.rotation.z = (q[i] + DH.off[i]) * RAD; }); },      // degrees
    skeleton(on) { bones.forEach(b => { b.visible = on; }); joints.forEach(j => { j.line.visible = on; }); covers.forEach(m => { m.transparent = on; m.opacity = on ? .16 : 1; m.depthWrite = !on; m.needsUpdate = true; }); root.traverse(o => { if (o.isMesh && covers.includes(o.material)) { o.castShadow = !on; o.receiveShadow = !on; } }); },
    highlight(k) { joints.forEach((j, i) => j.mat.color.set(i === k ? 0xf47230 : 0x2a62b5)); }
  };
}
