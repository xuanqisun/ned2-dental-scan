(function () {
'use strict';
const D = window.SCAN, root = document.documentElement, $ = id => document.getElementById(id);
const C = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
let tilt = 0;
const fr = () => root.lang === 'fr';
const L = (f, z) => fr() ? f : z;
const n = (v, d = 1) => v.toLocaleString(fr() ? 'fr-FR' : 'zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const cur = () => D['t' + tilt];
const T0 = [0, 15, 18, 33, 36, 51];
const SEG = () => L(['Extérieur', 'Montée', 'Dessus', 'Descente', 'Intérieur'], ['外圈', '上升', '正上方', '下降', '内圈']);
const fixed = {
  len: [119.1, null, 101.9, null, 84.9], why: () => L(['Courbe 1', '6 mm en hauteur, 7,2 mm à l’horizontale', 'Courbe 2, sens inverse', '6 mm en hauteur, 6,4 mm à l’horizontale', 'Courbe 3'], ['曲线 1', '升高 6 mm，水平 7.2 mm', '曲线 2，反方向', '降低 6 mm，水平 6.4 mm', '曲线 3'])
};

/* ---------- small helpers ---------- */
const tip = $('tip');
function showTip(e, text) {
  tip.textContent = text; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY - r.height - 12;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  tip.style.left = Math.max(8, x) + 'px'; tip.style.top = (y < 8 ? e.clientY + 18 : y) + 'px';
}
const hideTip = () => { tip.hidden = true; };
const table = (id, head, rows) => {
  $(id).innerHTML = (head ? '<thead><tr>' + head.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead>' : '') +
    '<tbody>' + rows.map(r => '<tr>' + r.map((c, i) => i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>').join('') + '</tr>').join('') + '</tbody>';
};
const line = (xs, ys, X, Y) => xs.map((x, i) => (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(ys[i]).toFixed(1)).join('');
const txt = (x, y, s, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
const ln = (x1, y1, x2, y2, s = 'var(--grid)', w = 1, d = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const star = (x, y, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return p + 'Z'; };

/* ---------- path ---------- */
function drawPath() {
  const W = 480, H = 400, k = 5.6, X = x => 245 + k * x, Y = y => 150 - k * y;
  let s = '';
  for (let v = -40; v <= 40; v += 20) s += ln(X(v), 30, X(v), 340) + txt(X(v), 360, n(v, 0));
  for (let v = -30; v <= 20; v += 10) s += ln(20, Y(v), 470, Y(v)) + txt(16, Y(v) + 4, n(v, 0), 'end');
  const names = SEG(), at = [[0, -31.5], [33, 19.5], [0, -20.6], [-22.5, 20.5], [0, -14.8]];
  D.path.forEach((p, j) => {
    const d = line(p.map(a => a[0]), p.map(a => a[1]), X, Y);
    s += `<path d="${d}" fill="none" stroke="${C[j]}" stroke-width="3" stroke-linecap="round"/><path d="${d}" fill="none" stroke="transparent" stroke-width="18" data-seg="${j}"/>`;
    if (j % 2 === 0) { const m = p[30], q = p[32], a = Math.atan2(Y(q[1]) - Y(m[1]), X(q[0]) - X(m[0])) * 180 / Math.PI; s += `<path d="M-6 -6L7 0L-6 6Z" fill="${C[j]}" transform="translate(${X(m[0])} ${Y(m[1])}) rotate(${a})"/>`; }
    s += txt(X(at[j][0]), Y(at[j][1]) + 4, (j + 1) + ' ' + names[j], 'middle', 'k');
  });
  const a = D.path[0][0], b = D.path[4][59];
  s += `<circle cx="${X(a[0])}" cy="${Y(a[1])}" r="6" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>` + txt(X(a[0]), Y(a[1]) - 14, L('départ', '起点'), 'middle', 'k');
  s += `<rect x="${X(b[0]) - 5}" y="${Y(b[1]) - 5}" width="10" height="10" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>` + txt(X(b[0]) - 12, Y(b[1]) - 14, L('fin', '终点'), 'middle', 'k');
  $('c-path').innerHTML = svg(W, H, s + txt(245, 385, 'x (mm)'), L('Trajectoire continue vue de dessus', '连续轨迹俯视图'));
  $('c-path').querySelectorAll('[data-seg]').forEach(e => { const j = +e.dataset.seg; e.onpointermove = v => showTip(v, (j + 1) + ' ' + names[j] + '\n' + fixed.why()[j]); e.onpointerleave = hideTip; });
}

/* ---------- placement ---------- */
function drawPlace() {
  let s = ''; const k = .86, X = x => 110 + k * x, Z = z => 375 - k * z, P = D.pose;
  s += ln(0, Z(0), 480, Z(0), 'var(--ink)', 2);
  s += `<rect x="${X(-95)}" y="${Z(100)}" width="${190 * k}" height="${100 * k}" fill="var(--panel)" stroke="var(--line)"/>` + txt(X(48), Z(42), L('base', '底座'));
  s += `<rect x="${X(266)}" y="${Z(80)}" width="${68 * k}" height="${80 * k}" fill="var(--panel)" stroke="var(--line)"/><rect x="${X(266)}" y="${Z(108)}" width="${68 * k}" height="${28 * k}" fill="var(--s2)" opacity=".35"/>`;
  s += `<path d="${line(P.slice(0, 4).map(p => p[0]), P.slice(0, 4).map(p => p[1]), X, Z)}" fill="none" stroke="var(--s1)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += ln(X(P[3][0]), Z(P[3][1]), X(P[4][0]), Z(P[4][1]), 'var(--ink2)', 6);
  P.slice(1, 4).forEach(p => s += `<circle cx="${X(p[0])}" cy="${Z(p[1])}" r="5" fill="var(--bg)" stroke="var(--s1)" stroke-width="2"/>`);
  s += txt(X(312), Z(180), L('scanner', '扫描头'), 'start', 'k') + txt(X(258), Z(90), L('prothèse', '牙模'), 'end', 'k');
  s += ln(X(0), Z(0) + 20, X(300), Z(0) + 20, 'var(--ink)') + ln(X(0), Z(0) + 14, X(0), Z(0) + 26, 'var(--ink)') + ln(X(300), Z(0) + 14, X(300), Z(0) + 26, 'var(--ink)') + txt(X(150), Z(0) + 40, '300 mm', 'middle', 'k');
  s += ln(X(355), Z(0), X(355), Z(110), 'var(--ink)') + ln(X(338), Z(110), X(362), Z(110), 'var(--ink)') + txt(X(363), Z(50), '110 mm', 'start', 'k');
  const side = svg(480, 430, txt(0, 16, L('Vue de côté', '侧视图'), 'start', 'k') + s, L('Vue de côté du robot et de la prothèse', '机器人和牙模侧视图'));
  s = ''; const U = x => 110 + k * x, V = y => 220 - k * y;
  s += `<rect x="${U(-95)}" y="${V(91)}" width="${190 * k}" height="${182 * k}" fill="var(--panel)" stroke="var(--line)"/>` + txt(U(0), V(14), L('base', '底座'));
  s += `<path d="M${U(0)} ${V(150)}A${150 * k} ${150 * k} 0 0 1 ${U(0)} ${V(-150)}" fill="none" stroke="var(--ink2)" stroke-dasharray="5 5"/>` + txt(U(112), V(-142), L('150 mm au minimum', '至少 150 mm'), 'start');
  s += ln(U(0), V(0), U(300), V(0), 'var(--ink2)', 1, '2 4');
  D.path.forEach((p, j) => { s += `<path d="${line(p.map(a => 300 - a[0]), p.map(a => -a[1]), U, V)}" fill="none" stroke="${C[j]}" stroke-width="2.5"/>`; });
  s += ln(U(300), V(38), U(300), V(78), 'var(--ink)', 1.5) + `<path d="M-5 0L0 -10L5 0Z" fill="var(--ink)" transform="translate(${U(300)} ${V(76)})"/>` + txt(U(300), V(98), L('incisives', '门牙'), 'middle', 'k') + txt(U(300), V(-42), L('ouverture', '开口'), 'middle');
  s += ln(U(-100), V(-195), U(-55), V(-195), 'var(--ink)') + ln(U(-100), V(-195), U(-100), V(-150), 'var(--ink)') + txt(U(-48), V(-199), L('x, avant', 'x 正前方'), 'start') + txt(U(-94), V(-142), L('y, gauche', 'y 左侧'), 'start');
  const top = svg(480, 430, txt(0, 16, L('Vue de dessus', '俯视图'), 'start', 'k') + s, L('Vue de dessus du robot et de la prothèse', '机器人和牙模俯视图'));
  $('c-place').innerHTML = side + top;
}

/* ---------- tolerance heat map ---------- */
const mix = v => { const t = Math.max(0, Math.min(1, v / 50)), a = 'rgb('; const s = getComputedStyle(root), h0 = s.getPropertyValue('--h0').split(',').map(Number), h1 = s.getPropertyValue('--h1').split(',').map(Number); return { bg: a + h0.map((c, i) => Math.round(c + (h1[i] - c) * t)).join(',') + ')', t }; };
const inkOn = t => { const dark = matchMedia('(prefers-color-scheme:dark)').matches; return (dark ? t > .5 : t < .5) ? '#111' : '#fff'; };
function drawTol() {
  const M = cur().tol, w = 31, h = 27, x0 = 46, y0 = 8, nx = M.x.length, nz = M.z.length; let s = '';
  M.z.forEach((z, a) => {
    const y = y0 + (nz - 1 - a) * h; s += txt(x0 - 8, y + h / 2 + 4, z, 'end');
    M.x.forEach((x, b) => {
      const v = M.s[a][b], ok = v !== null && !isNaN(v), c = ok ? mix(v) : null;
      s += `<rect x="${x0 + b * w + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="2" fill="${ok ? c.bg : 'transparent'}" stroke="${ok ? 'none' : 'var(--grid)'}" data-v="${ok ? v : ''}" data-x="${x}" data-z="${z}"/>`;
      if (ok && !(x === 300 && z === 110)) s += `<text x="${x0 + b * w + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" style="font-size:11px;fill:${inkOn(c.t)};pointer-events:none">${Math.round(v)}</text>`;
      if (x === 300 && z === 110) s += `<path d="${star(x0 + b * w + w / 2, y + h / 2, 11)}" fill="#fff" stroke="#111" pointer-events="none"/>`;
    });
  });
  M.x.forEach((x, b) => { if (b % 2 === 0) s += txt(x0 + b * w + w / 2, y0 + nz * h + 18, x); });
  s += txt(x0 + nx * w / 2, y0 + nz * h + 40, L('distance x devant le robot (mm)', '正前方距离 x (mm)')) + `<text transform="translate(11 ${y0 + nz * h / 2}) rotate(-90)" text-anchor="middle">${L('hauteur z (mm)', '高度 z (mm)')}</text>`;
  $('c-tol').innerHTML = svg(x0 + nx * w + 6, y0 + nz * h + 48, s, L('Marge angulaire selon la position de la prothèse', '不同牙模位置的安全角'));
  $('c-tol').querySelectorAll('rect').forEach(r => { r.onpointermove = e => showTip(e, `x = ${r.dataset.x} mm, z = ${r.dataset.z} mm\n` + (r.dataset.v ? L('Marge ', '安全角 ') + n(+r.dataset.v) + '°' : L('Impossible ou trop près de la base', '走不完或离底座太近'))); r.onpointerleave = hideTip; });
}

/* ---------- line charts ---------- */
function lines(el, o) {
  const W = o.w, H = o.h, m = o.m, X = t => m[3] + (W - m[1] - m[3]) * t / 51, Y = v => m[0] + (H - m[0] - m[2]) * (o.hi - v) / (o.hi - o.lo); let s = '';
  o.yt.forEach(v => { s += ln(m[3], Y(v), W - m[1], Y(v), v === 0 && o.lo < 0 ? 'var(--line)' : 'var(--grid)') + txt(m[3] - 7, Y(v) + 4, n(v, 0), 'end'); });
  T0.slice(1, 5).forEach(t => s += ln(X(t), m[0], X(t), H - m[2], 'var(--line)', 1, '3 4'));
  o.xt.forEach(t => s += txt(X(t), H - m[2] + 18, t));
  o.s.forEach(a => s += `<path d="${line(D.t, a.v, X, Y)}" fill="none" stroke="${a.c}" stroke-width="2" stroke-linejoin="round"/>`);
  if (o.labels) SEG().forEach((g, j) => { if (j % 2 === 0) s += txt(X((T0[j] + T0[j + 1]) / 2), m[0] - 8, g); });
  if (o.xl) s += txt(X(25.5), H - 2, L('temps (s)', '时间 (s)'));
  s += `<g class="cx" visibility="hidden">${ln(0, m[0], 0, H - m[2], 'var(--ink2)')}${o.s.map(a => `<circle r="4.5" fill="${a.c}" stroke="var(--bg)" stroke-width="2"/>`).join('')}</g><rect x="${m[3]}" y="${m[0]}" width="${W - m[1] - m[3]}" height="${H - m[0] - m[2]}" fill="transparent"/>`;
  el.innerHTML += (o.key ? '<div class="key">' + o.s.map(a => `<span><i style="--c:${a.c}"></i>${a.n}</span>`).join('') + '</div>' : '') + svg(W, H, s, o.label);
  const g = el.lastElementChild, hit = g.querySelector(':scope > rect'), cx = g.querySelector('.cx');
  hit.onpointermove = e => {
    const r = g.getBoundingClientRect(), t = ((e.clientX - r.left) * W / r.width - m[3]) / (W - m[1] - m[3]) * 51, i = Math.max(0, Math.min(D.t.length - 1, Math.round(t * 3)));
    cx.setAttribute('visibility', 'visible'); const l = cx.querySelector('line'); l.setAttribute('x1', X(D.t[i])); l.setAttribute('x2', X(D.t[i]));
    cx.querySelectorAll('circle').forEach((c, k) => { c.setAttribute('cx', X(D.t[i])); c.setAttribute('cy', Y(o.s[k].v[i])); });
    showTip(e, n(D.t[i]) + ' s\n' + o.s.map(a => a.n + (fr() ? ' : ' : '：') + n(a.v[i]) + '°').join('\n'));
  };
  hit.onpointerleave = () => { cx.setAttribute('visibility', 'hidden'); hideTip(); };
}
function drawMotion() {
  const d = cur(), el = $('c-marg'), small = innerWidth < 600; el.innerHTML = '';
  lines(el, { w: small ? 440 : 960, h: small ? 330 : 340, m: [26, 10, 46, 40], lo: 0, hi: 120, yt: [0, 20, 40, 60, 80, 100, 120], xt: [0, 10, 20, 30, 40, 50], labels: 1, xl: 1, key: 1, label: L('Distance aux limites et singularités au cours du temps', '离限位和奇异位形的角度随时间变化'),
    s: [{ n: L('limite articulaire', '关节限位'), v: d.marg, c: C[0] }, { n: L('singularité du coude', '肘部奇异'), v: d.elb, c: C[1] }, { n: L('singularité du poignet', '腕部奇异'), v: d.wri, c: C[2] }] });
  const J = $('c-joints'); J.innerHTML = '';
  for (let j = 0; j < 6; j++) {
    const b = document.createElement('div'), lo = D.qmin[j], hi = D.qmax[j]; b.innerHTML = `<h4>q<sub>${j + 1}</sub> (°)</h4>`; J.append(b);
    lines(b, { w: 300, h: 190, m: [6, 6, 26, 44], lo, hi, yt: [lo, 0, hi], xt: [0, 20, 40], label: 'q' + (j + 1), s: [{ n: 'q' + (j + 1), v: d.q[j], c: C[0] }] });
  }
  const S = tilt ? ['30,9°', '30.9°', 'singularité du poignet, côté extérieur', '腕部奇异，外圈'] : ['47,0°', '47.0°', 'limite de q2, début de la montée', 'q2 限位，上升段开始处'];
  const E = tilt ? ['0,60 mm', '0.60 mm', '31 %', '31%'] : ['0,35 mm', '0.35 mm', '71 %', '71%'];
  $('stat').innerHTML = [[L(S[0], S[1]), L('marge angulaire minimale', '最小安全角') + (fr() ? ' : ' : '：') + L(S[2], S[3])], [L(E[2], E[3]), L('|det J| minimal par rapport à son maximum', '|det J| 最小值与最大值之比')], [L(E[0], E[1]), L('écart maximal en interpolation articulaire, avec 16 points par courbe', '关节空间插值的最大偏离，每条曲线 16 个途经点')]].map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
  table('t-vel', ['', L('Vitesse max. (°/s)', '最大角速度 (°/s)'), L('Limite Niryo (°/s)', '官网上限 (°/s)'), L('Part de la limite', '占上限的比例')], d.qd.map((v, j) => { const m = Math.max(...v.map(Math.abs)), p = m / D.vmax[j] * 100; return [`q<sub>${j + 1}</sub>`, n(m), n(D.vmax[j], 0), `<span class="meter"><i style="width:${p}%"></i></span><span class="pct">${n(p, 0)}${fr() ? ' ' : ''}%</span>`]; }));
}

/* ---------- tables ---------- */
function tables() {
  const N = SEG(), W = fixed.why();
  table('t-seg', ['', L('Durée', '时间'), L('Détail', '说明')], N.map((s, j) => [`<button type="button" data-j="${j}"><span class="dot" style="--c:${C[j]}"></span>${j + 1} ${s}</button>`, (T0[j + 1] - T0[j]) + ' s', `<span style="display:block;text-align:left;white-space:normal">${W[j]}${fixed.len[j] ? L(', ', '，') + n(fixed.len[j]) + ' mm' : ''}</span>`]));
  table('t-bref', ['', L('Vertical', '竖直'), L('Incliné à 15°', '倾斜 15°'), L('Ce que cela veut dire', '含义')], [
    [L('Points atteints', '到达的点'), '154 / 154', '154 / 154', L('Le robot atteint toute la trajectoire.', '整条轨迹都能走到。')],
    [`<a href="#marge">${L('Marge angulaire minimale', '最小安全角')}</a>`, n(47) + '°', n(30.9) + '°', L('Distance à la limite ou à la singularité la plus proche. Plus grand est mieux.', '离最近的限位或奇异位形还有多少度，越大越好。')],
    [L('|det J|, minimum / maximum', '|det J| 最小值 / 最大值'), L('71 %', '71%'), L('31 %', '31%'), L('Près de 0 %, le robot serait proche d’une singularité.', '接近 0% 就说明靠近奇异位形。')],
    [L('Vitesse, part de la limite', '角速度占上限的比例'), ...[D.t0, D.t15].map(d => n(Math.max(...d.qd.map((v, j) => Math.max(...v.map(Math.abs)) / D.vmax[j])) * 100, 0) + L(' %', '%')), L('Articulation la plus sollicitée (q6).', '负担最重的关节（q6）。')]]);
  const deg = [[2.52, .58, .26, .22, .13, .03], [3.52, 1.02, .39, .14, .13, .06], [3.95, 1.37, .55, .26, .12, .06]];
  table('t-deg', [L('Erreur maximale (mm) selon le degré', '不同次数的最大误差 (mm)'), 3, 5, 7, 9, 11, 15], deg.map((r, i) => [L('Courbe ', '曲线 ') + (i + 1) + L(' : ', '：') + N[2 * i].toLowerCase(), ...r.map((v, k) => k === 3 ? '<b>' + n(v, 2) + '</b>' : n(v, 2))]));
  table('t-tol', [L('Zone avec au moins 20° de marge', '安全角不低于 20° 的范围'), L('Vertical', '竖直'), L('Incliné 15°', '倾斜 15°')], [
    [L('Distance x', '前后距离 x'), L('200 à 400 mm', '200–400 mm'), L('240 à 360 mm', '240–360 mm')], [L('Hauteur z', '高度 z'), L('30 à 210 mm', '30–210 mm'), L('70 à 170 mm', '70–170 mm')],
    [L('Rotation à plat', '水平转角'), L('−40° à +30°', '−40° 到 +30°'), L('−30° à +20°', '−30° 到 +20°')], [L('Inclinaison avant-arrière', '前后倾斜'), '±20°', '±5°'], [L('Inclinaison latérale', '左右倾斜'), '±20°', '±20°']]);
  const A = [[47.0, 40.7, 27.1, 13.0, null], [37.3, 37.3, 27.1, 13.0, null], [24.4, 24.4, 24.4, 13.0, null], [11.3, 11.3, 11.3, 11.3, null], [null, null, null, null, null]], a = [0, 10, 20, 30, 40];
  $('t-tilt').innerHTML = `<thead><tr><th class="l" rowspan="2">${L('Côté extérieur', '外圈倾斜')}</th><th colspan="5">${L('Côté intérieur', '内圈倾斜')}</th></tr><tr>${a.map(v => `<th scope="col">${v}°</th>`).join('')}</tr></thead><tbody>` + A.map((r, i) => `<tr><th scope="row" class="l">${a[i]}°</th>` + r.map(v => { if (v === null) return `<td style="color:var(--ink2);background:var(--panel)">${L('impossible', '不可行')}</td>`; const c = mix(v); return `<td style="background:${c.bg};color:${inkOn(c.t)}">${n(v)}°</td>`; }).join('') + '</tr>').join('') + '</tbody>';
  const dh = [['0°', '0', 'q<sub>1</sub>', 166.3], ['90°', '0', `q<sub>2</sub> + ${n(86.9)}°`, 0], ['0°', n(221.3), `q<sub>3</sub> + ${n(3.1)}°`, 0], ['90°', n(32.5), 'q<sub>4</sub>', 235], ['−90°', '0', 'q<sub>5</sub>', 0], ['90°', n(9.25, 2), 'q<sub>6</sub>', null]];
  table('t-dh', ['i', 'α<sub>i</sub>', 'd<sub>i</sub> (mm)', 'θ<sub>i</sub>', 'r<sub>i</sub> (mm)'], dh.map((r, i) => [i + 1, r[0], r[1], r[2], r[3] === null ? n(48.2) + ' + ' + L('100 (scanner)', '100（扫描头）') : n(r[3], r[3] % 1 ? 1 : 0)]));
  const q = [1, 2, 3, 4, 5, 6].map(i => `q<sub>${i}</sub>`);
  table('t-lim', ['', ...q], [[L('Minimum (°)', '下限 (°)'), ...D.qmin.map(v => n(v))], [L('Maximum (°)', '上限 (°)'), ...D.qmax.map(v => n(v))], [L('Vitesse max. (°/s)', '速度上限 (°/s)'), ...D.vmax.map(v => n(v, 0))]]);
}

/* ---------- video ---------- */
const film = $('film');
function steps() {
  $('steps').innerHTML = SEG().map((s, j) => `<li><button type="button" style="--c:${C[j]}" data-j="${j}">${j + 1} ${s}</button></li>`).join('');
  $('steps').querySelectorAll('button').forEach(b => b.onclick = () => { const t = T0[+b.dataset.j]; if (film.hidden) document.dispatchEvent(new CustomEvent('scan:seek', { detail: t })); else { film.currentTime = t / 2 + .02; mark(); } });
  mark();
}
let t3 = 0;      // time of the 3D robot, when it replaces the video
document.addEventListener('scan:time', e => { t3 = e.detail; mark(); });
function mark() { const t = film.hidden ? t3 : film.currentTime * 2, j = Math.max(0, T0.findIndex((v, i) => t >= v && t < (T0[i + 1] ?? 1e9))); $('steps').querySelectorAll('button').forEach((b, i) => i === Math.min(j, 4) ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
film.addEventListener('timeupdate', mark);

/* ---------- state ---------- */
function all() {
  document.title = L('Scan dentaire avec le Niryo Ned2', '用 Niryo Ned2 做牙科扫描');
  document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === root.lang));
  steps(); drawPath(); drawPlace(); drawTol(); drawMotion(); tables();
  document.dispatchEvent(new Event('scan:change'));
}
document.querySelectorAll('#lang button').forEach(b => b.onclick = () => { root.lang = b.dataset.lang; try { localStorage.setItem('lang', root.lang); } catch (e) { } all(); });
document.querySelectorAll('#tilt button').forEach(b => b.onclick = () => {
  tilt = +b.dataset.tilt; root.dataset.tilt = tilt;
  document.querySelectorAll('#tilt button').forEach(c => c.setAttribute('aria-pressed', c === b));
  if (!film.hidden) { const t = film.currentTime, play = !film.paused; film.poster = `assets/scan_${tilt}.jpg`; film.src = `assets/scan_${tilt}.mp4`;
  film.addEventListener('loadedmetadata', () => { film.currentTime = t; if (play) film.play(); }, { once: true }); film.load(); }
  drawTol(); drawMotion();
  document.dispatchEvent(new Event('scan:change'));
});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', all);
let w0 = innerWidth < 600; addEventListener('resize', () => { if ((innerWidth < 600) !== w0) { w0 = !w0; drawMotion(); } });
all();

/* ---------- table of contents ---------- */
const toc = $('toc'), tocb = $('tocb'), bar = document.querySelector('.bar'), links = [...toc.querySelectorAll('a')], parts = links.map(a => document.querySelector(a.getAttribute('href')));
const openToc = on => { toc.classList.toggle('open', on); tocb.setAttribute('aria-expanded', on); };
tocb.onclick = () => openToc(!toc.classList.contains('open'));
toc.addEventListener('click', e => { if (e.target.closest('a')) openToc(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && toc.classList.contains('open')) { openToc(false); tocb.focus(); } });
document.addEventListener('click', e => { if (!toc.contains(e.target) && !tocb.contains(e.target)) openToc(false); });
const barSize = () => root.style.setProperty('--bar', bar.offsetHeight + 'px');
barSize(); new ResizeObserver(barSize).observe(bar);
function spy() {
  const y = bar.offsetHeight + innerHeight * .25, end = innerHeight + scrollY >= root.scrollHeight - 4;
  let k = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) k = i; }); if (end) k = parts.length - 1;
  links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', spy, { passive: true });
addEventListener('load', () => { const p = location.hash && document.querySelector(location.hash); if (p) p.scrollIntoView({ behavior: 'instant' }); spy(); });
})();
