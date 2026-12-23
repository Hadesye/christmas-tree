/* 星河圣诞树 · 3D 粒子引擎 */
(function () {
  const X = window.XMAS = {
    hooks: {}, cloud: [], W: 0, H: 0, DPR: 1, cx: 0, lakeY: 0, unit: 1, f: 7, camZ: 7.6,
    state: {
      time: 0, yaw: 0, yawVel: 0, pitch: 0.06, pitchTarget: 0.06, zoom: 1, zoomTarget: 1,
      paletteIdx: 0, formIdx: 0, formFrom: 0, formTo: 0, morphStart: -9, morphDur: 1.25,
      introStart: 0, dragging: false, beat: 0, reduced: false
    }
  };

  X.palettes = [
    { name: '翡翠极光', sw: 'linear-gradient(135deg,#17e0a0,#6be3ff)',
      sky: ['#071a2e', '#05101f', '#02050c'], lake: ['#0a2a3f', '#02060d'],
      leaf: ['#0bd28a', '#17e0a0', '#3ef0b5', '#0aa87a', '#7fffe0', '#21c7d8'],
      gold: ['#ffd86b', '#ffb347', '#fff0b8'], lights: ['#ff5f6d', '#ffd86b', '#6be3ff', '#ff9de2', '#ffffff'],
      star: '#ffe680', aurora: ['#22e6a8', '#3aa0ff', '#8a6bff'] },
    { name: '粉金浪漫', sw: 'linear-gradient(135deg,#ff8fc7,#ffd86b)',
      sky: ['#2a0f2e', '#170a22', '#07040f'], lake: ['#331431', '#0a0410'],
      leaf: ['#ff7eb6', '#ff9de2', '#ffb8d9', '#e86bb0', '#fff0f6', '#ffd0e8'],
      gold: ['#ffd86b', '#ffe9a8', '#ffb6c1'], lights: ['#ff6b9d', '#ffd86b', '#ffffff', '#c78bff', '#ffb347'],
      star: '#fff0c2', aurora: ['#ff5fa2', '#ffb86b', '#a56bff'] },
    { name: '鎏金星夜', sw: 'linear-gradient(135deg,#ffcf5c,#a8641a)',
      sky: ['#1e1608', '#100b05', '#050302'], lake: ['#2a1d0a', '#080502'],
      leaf: ['#c9962e', '#ffcf5c', '#ffe6a3', '#9c6b1f', '#fff3d0', '#e0a83c'],
      gold: ['#ffe9a8', '#ffd86b', '#ffffff'], lights: ['#ffb347', '#fff3d0', '#ff6b6b', '#ffd86b', '#ffffff'],
      star: '#fff3c4', aurora: ['#ffb347', '#ff7a59', '#ffe680'] },
    { name: '冰川蓝紫', sw: 'linear-gradient(135deg,#6be3ff,#8a6bff)',
      sky: ['#101a3f', '#0a1029', '#03050f'], lake: ['#13254f', '#030610'],
      leaf: ['#6be3ff', '#8ad0ff', '#b7e6ff', '#5b8cff', '#e6f6ff', '#8a6bff'],
      gold: ['#cfe4ff', '#ffffff', '#9db8ff'], lights: ['#6be3ff', '#ffffff', '#8a6bff', '#ff9de2', '#ffd86b'],
      star: '#dfefff', aurora: ['#4f8bff', '#6be3ff', '#8a6bff'] },
    { name: '红绿糖果', sw: 'linear-gradient(135deg,#ff4d4d,#22c55e)',
      sky: ['#1f0a0e', '#12060a', '#050203'], lake: ['#2a0d12', '#080305'],
      leaf: ['#12b76a', '#22c55e', '#4ade80', '#0e9f5a', '#a7f3d0', '#16a34a'],
      gold: ['#ffd86b', '#ffe9a8', '#ffb347'], lights: ['#ff4d4d', '#ffd86b', '#ffffff', '#22c55e', '#ff7a59'],
      star: '#ffe680', aurora: ['#ff4d4d', '#22c55e', '#ffd86b'] }
  ];
  X.forms = ['tree', 'heart', 'text'];
  X.formLabels = { tree: '圣诞树', heart: '爱心', text: '祝福' };

  const cvs = document.getElementById('stage');
  const ctx = cvs.getContext('2d');
  const scene = document.createElement('canvas');
  const sctx = scene.getContext('2d');
  const sprites = new Map();
  let isSmall = false;

  function sprite(color) {
    let s = sprites.get(color);
    if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.14, color);
    grd.addColorStop(0.34, color + '88'); grd.addColorStop(0.62, color + '22'); grd.addColorStop(1, color + '00');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    sprites.set(color, s); return s;
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  X.hexA = hexA;

  // ---- 尺寸与投影 ----
  function resize() {
    const vv = window.visualViewport;
    X.W = Math.round(vv ? vv.width : innerWidth);
    X.H = Math.round(vv ? vv.height : innerHeight);
    isSmall = Math.min(X.W, X.H) < 640;
    let dpr = Math.min(devicePixelRatio || 1, isSmall ? 1.75 : 2);
    const cap = isSmall ? 2.6e6 : 4.6e6;
    if (X.W * X.H * dpr * dpr > cap) dpr = Math.sqrt(cap / (X.W * X.H));
    X.DPR = Math.max(1, dpr);
    cvs.width = scene.width = Math.round(X.W * X.DPR);
    cvs.height = scene.height = Math.round(X.H * X.DPR);
    ctx.setTransform(X.DPR, 0, 0, X.DPR, 0, 0);
    sctx.setTransform(X.DPR, 0, 0, X.DPR, 0, 0);
    X.cx = X.W / 2;
    X.lakeY = X.H * 0.765;
    X.unit = Math.min(X.H * 0.185, X.W * 0.4);
    if (X.hooks.onResize) X.hooks.onResize();
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(resize, 80));

  const R_Y = 2.52, RB = 0.98;
  function coneR(y) { const t = Math.max(0, Math.min(1, y / R_Y)); return RB * Math.pow(1 - t, 1.06) + 0.015; }

  // 投影：y 向上，y=0 在湖面
  X.project = function (x, y, z) {
    const st = X.state;
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const s = X.f / (X.camZ / st.zoom - z2);
    return [X.cx + x1 * s * X.unit, X.lakeY - y2 * s * X.unit, s, z2];
  };

  // ---- 形态目标 ----
  function heartPos(t) {
    const sx = Math.pow(Math.sin(t), 3);
    const sy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
    return [sx * 1.12, sy * 1.12 + 1.38, 0];
  }
  function heartCloud(t) {
    const h = heartPos(t);
    const fill = Math.random() < 0.72 ? 0.3 + 0.68 * Math.sqrt(Math.random()) : 1;
    return [h[0] * fill, (h[1] - 1.38) * fill + 1.38, (Math.random() - 0.5) * (0.2 + (1 - fill) * 0.5)];
  }
  function textPositions(n) {
    const c = document.createElement('canvas'); c.width = 560; c.height = 180;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 128px "PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
    g.fillText('圣诞快乐', 280, 94);
    const d = g.getImageData(0, 0, 560, 180).data, pool = [];
    for (let y = 0; y < 180; y += 3) for (let x = 0; x < 560; x += 3) {
      if (d[(y * 560 + x) * 4 + 3] > 120) pool.push([(x - 280) / 230, (94 - y) / 230 + 1.34, (Math.random() - 0.5) * 0.12]);
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!pool.length) { out.push([(Math.random() - 0.5) * 3, 1.1 + (Math.random() - 0.5) * 1.6, 0]); continue; }
      const p = pool[(Math.random() * pool.length) | 0];
      out.push([p[0] + (Math.random() - 0.5) * 0.02, p[1] + (Math.random() - 0.5) * 0.02, p[2] * (0.5 + Math.random())]);
    }
    return out;
  }

  function buildCloud() {
    X.cloud.length = 0;
    const leafN = isSmall ? 1500 : 3000;
    const goldN = isSmall ? 210 : 420;
    const ornN = isSmall ? 46 : 76;
    const total = leafN + goldN + ornN;
    const text = textPositions(total);
    let id = 0;
    // 针叶
    for (let i = 0; i < leafN; i++, id++) {
      const y = R_Y * Math.pow(Math.random(), 1.18) * 0.985;
      const arm = (i % 7) / 7 * Math.PI * 2;
      const a = arm + y * 3.6 + (Math.random() - 0.5) * 1.5;
      const r = coneR(y) * (0.5 + 0.5 * Math.sqrt(Math.random()));
      const tree = [Math.cos(a) * r, y - r * 0.09, Math.sin(a) * r];
      X.cloud.push({
        kind: 'leaf', ci: (Math.random() * 6) | 0, size: 0.016 + Math.random() * 0.018,
        tw: 0.5 + Math.random() * 1.6, ph: Math.random() * 6.28,
        delay: Math.random() * 0.75 + (1 - y / R_Y) * 0.25, dur: 1.1 + Math.random() * 0.5,
        burst: Math.random() * 0.9 + 0.3,
        forms: [tree, heartCloud((i / leafN) * Math.PI * 2 + (Math.random() - 0.5) * 0.15), text[id]]
      });
    }
    // 金色灯带：3 条螺旋
    for (let i = 0; i < goldN; i++, id++) {
      const g = i % 3, k = Math.floor(i / 3) / Math.floor(goldN / 3);
      const y = 0.06 + k * (R_Y - 0.16);
      const a = g * Math.PI * 2 / 3 + y * 7.2;
      const r = coneR(y) * 1.045;
      const tree = [Math.cos(a) * r, y, Math.sin(a) * r];
      X.cloud.push({
        kind: 'gold', ci: (Math.random() * 3) | 0, size: 0.019 + Math.random() * 0.011,
        tw: 1.4 + Math.random() * 2.2, ph: (i / goldN) * Math.PI * 12 + Math.random() * 0.6,
        flow: 1, delay: Math.random() * 0.7 + (1 - y / R_Y) * 0.3, dur: 1.1 + Math.random() * 0.4,
        burst: Math.random() * 1.1 + 0.4,
        forms: [tree, heartCloud((i / goldN) * Math.PI * 2), text[id]]
      });
    }
    // 宝石挂饰
    for (let i = 0; i < ornN; i++, id++) {
      const y = 0.22 + Math.random() * (R_Y - 0.55);
      const a = Math.random() * Math.PI * 2;
      const r = coneR(y) * 1.0;
      const tree = [Math.cos(a) * r, y - 0.05, Math.sin(a) * r];
      X.cloud.push({
        kind: 'orn', ci: i % 5, size: 0.034 + Math.random() * 0.018,
        tw: 1.6 + Math.random() * 2.4, ph: Math.random() * 6.28,
        delay: Math.random() * 0.8 + 0.15, dur: 1.2 + Math.random() * 0.4, burst: Math.random() + 0.5,
        forms: [tree, heartCloud((i / ornN) * Math.PI * 2 + 0.4), text[id]]
      });
    }
    // 星环
    X.rings = [];
    const ringN = isSmall ? 70 : 110;
    for (let r = 0; r < 2; r++) {
      const pts = [];
      for (let i = 0; i < ringN; i++) pts.push({ a: i / ringN * Math.PI * 2 + Math.random() * 0.05, r: 1.42 + r * 0.34 + (Math.random() - 0.5) * 0.06, s: 0.014 + Math.random() * 0.014, ph: Math.random() * 6.28 });
      X.rings.push({ pts, tiltX: r ? 0.5 : -0.42, tiltZ: r ? 0.36 : -0.28, y: 1.42 + (r ? 0.1 : -0.05), speed: r ? -0.32 : 0.42, dir: r ? -1 : 1 });
    }
  }
  buildCloud();

  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function easeIO(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- 变形 / 重播 / 配色 ----
  X.setForm = function (idx) {
    const st = X.state;
    if (idx === st.formTo) return;
    st.formFrom = st.formTo; st.formIdx = st.formTo;
    st.formTo = idx; st.morphStart = st.time; X.formK = 0;
  };
  X.cycleForm = function () { X.setForm((X.state.formTo + 1) % X.forms.length); };
  X.replay = function () { X.state.introStart = X.state.time; };
  X.setPalette = function (i) {
    X.state.paletteIdx = ((i % X.palettes.length) + X.palettes.length) % X.palettes.length;
    if (X.hooks.onPalette) X.hooks.onPalette();
  };

  // ---- 主循环 ----
  let last = 0, slowFrames = 0, downgraded = false;
  X.formK = 1;

  function frame(now) {
    const t = now / 1000, st = X.state;
    const dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    st.time = t;
    // 帧率保护
    if (!downgraded && dt > 0.034) { if (++slowFrames > 90) { downgraded = true; if (X.DPR > 1) { X.DPR = 1; cvs.width = scene.width = X.W; cvs.height = scene.height = X.H; ctx.setTransform(1,0,0,1,0,0); sctx.setTransform(1,0,0,1,0,0); if (X.hooks.onResize) X.hooks.onResize(); } } }
    else slowFrames = Math.max(0, slowFrames - 1);

    // 相机
    const mk = clamp((t - st.morphStart) / st.morphDur, 0, 1);
    X.formK = easeIO(mk);
    if (mk >= 1 && st.formIdx !== st.formTo) st.formIdx = st.formTo;
    const mA0 = st.formFrom, mB0 = st.formTo, morph0 = X.formK;
    const treeK0 = (mA0 === 0 ? 1 - morph0 : 0) + (mB0 === 0 ? morph0 : 0);
    st.yaw += st.yawVel * dt * 60 + (st.dragging ? 0 : (0.16 + 0.2 * (1 - X.formK)) * dt * treeK0) * (st.reduced ? 0.2 : 1);
    if (!st.dragging && treeK0 < 0.98) {
      const sway = (mB0 === 1 || mA0 === 1) ? Math.sin(t * 0.75) * 0.24 : 0;
      const tgt = Math.round(st.yaw / 6.2832) * 6.2832 + sway;
      st.yaw += (tgt - st.yaw) * Math.min(1, dt * 3.2);
    }
    st.yawVel *= Math.pow(0.94, dt * 60);
    st.pitch += (st.pitchTarget - st.pitch) * Math.min(1, dt * 8);
    st.zoom += (st.zoomTarget - st.zoom) * Math.min(1, dt * 8);
    const beat = st.beat = 0.5 + 0.5 * Math.sin(t * 2.6);

    const pal = X.palettes[st.paletteIdx];
    sctx.clearRect(0, 0, X.W, X.H);
    sctx.globalCompositeOperation = 'lighter';

    const introT = Math.max(0, t - st.introStart);
    const mA = st.formFrom, mB = st.formTo;
    const morph = X.formK, burst = Math.sin(Math.PI * morph) * 0.55;
    const unit = X.unit, zoomK = 1 + (st.zoom - 1) * 0.15;
    const treeK = (mA === 0 ? 1 - morph : 0) + (mB === 0 ? morph : 0);
    const dim = 0.56 + 0.44 * treeK;

    // 云粒子
    for (let i = 0; i < X.cloud.length; i++) {
      const p = X.cloud[i];
      const fA = p.forms[mA], fB = p.forms[mB];
      let x = fA[0] + (fB[0] - fA[0]) * morph;
      let y = fA[1] + (fB[1] - fA[1]) * morph;
      let z = fA[2] + (fB[2] - fA[2]) * morph;
      if (burst > 0.001) {
        const b = burst * p.burst;
        x += Math.cos(p.ph + i) * b; y += Math.sin(p.ph * 1.7 + i * 0.7) * b; z += Math.sin(p.ph + i * 1.3) * b;
      }
      // 入场汇聚
      let ik = (introT - p.delay) / p.dur;
      if (ik < 1) {
        ik = ik <= 0 ? 0 : easeOut(ik);
        const sr = 2.6 + ((i * 37) % 100) / 100 * 2.2;
        const sa = p.ph + (1 - ik) * 3.2;
        const sx = Math.cos(sa) * sr, sy2 = 1.3 + Math.sin(p.ph * 2.3) * 2.1, sz = Math.sin(sa) * sr;
        x = sx + (x - sx) * ik; y = sy2 + (y - sy2) * ik; z = sz + (z - sz) * ik;
      }
      const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const camD = X.camZ / st.zoom - z2;
      if (camD < 0.6) continue;
      const s = X.f / camD;
      const px = X.cx + x1 * s * unit, py = X.lakeY - (y2 - 0.06 * Math.sin(t * 1.8) * (st.formIdx === 2 || mA === 2 ? 0.2 : 0)) * s * unit;
      const front = 0.42 + 0.58 * clamp((z2 + 1.1) / 2.2, 0, 1);
      let alpha, col, size;
      if (p.kind === 'leaf') {
        col = pal.leaf[p.ci];
        alpha = front * (0.6 + 0.28 * Math.sin(t * p.tw + p.ph)) * (0.82 + 0.18 * beat);
        size = p.size * (0.85 + 0.35 * beat);
      } else if (p.kind === 'gold') {
        col = pal.gold[p.ci];
        const flow = 0.5 + 0.5 * Math.sin(p.ph - t * 2.4);
        alpha = front * (0.3 + 0.62 * flow * flow) * (1 + 0.18 * beat);
        size = p.size * (0.8 + 0.6 * flow);
      } else {
        col = pal.lights[p.ci];
        const tw = 0.5 + 0.5 * Math.sin(t * p.tw + p.ph);
        alpha = front * (0.46 + 0.36 * tw) * (0.88 + 0.24 * beat);
        size = p.size * (0.9 + 0.25 * tw);
      }
      const r = size * s * unit * zoomK;
      const halo = r * (p.kind === 'leaf' ? 2.0 : p.kind === 'gold' ? 2.3 : 3.1) * (0.66 + 0.34 * treeK);
      const core = r * (p.kind === 'leaf' ? 0.82 : p.kind === 'gold' ? 0.9 : 1.3);
      sctx.globalAlpha = Math.min(1, alpha * dim * (p.kind === 'leaf' ? 0.38 : 0.5));
      sctx.drawImage(sprite(col), px - halo, py - halo, halo * 2, halo * 2);
      sctx.globalAlpha = Math.min(1, alpha * 1.35 * dim);
      sctx.fillStyle = col;
      sctx.beginPath(); sctx.arc(px, py, Math.max(0.55, core), 0, 6.283); sctx.fill();
      if (p.kind === 'orn') {
        sctx.globalAlpha = Math.min(1, (0.3 + 0.35 * Math.sin(t * p.tw + p.ph)) * dim * (p.kind === 'orn' ? 1 : 0));
        sctx.fillStyle = '#ffffff';
        sctx.beginPath(); sctx.arc(px - core * 0.28, py - core * 0.3, Math.max(0.5, core * 0.42), 0, 6.283); sctx.fill();
      }
    }

    // 星环（仅树形态）
    if (treeK > 0.02) {
      for (const ring of X.rings) {
        const rot = t * ring.speed * (st.reduced ? 0.25 : 1);
        for (const q of ring.pts) {
          const a = q.a + rot, ca = Math.cos(a), sa2 = Math.sin(a);
          let x = ca * q.r, yy = sa2 * q.r, z = 0;
          const cz = Math.cos(ring.tiltZ), sz = Math.sin(ring.tiltZ);
          let x2 = x * cz - yy * sz, y2 = x * sz + yy * cz;
          const cx2 = Math.cos(ring.tiltX), sx2 = Math.sin(ring.tiltX);
          let y3 = y2 * cx2, z3 = y2 * sx2;
          const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
          const X1 = x2 * cy - z3 * sy, Z1 = x2 * sy + z3 * cy;
          const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
          const Y2 = y3 * cp - Z1 * sp, Z2 = y3 * sp + Z1 * cp;
          const camD = X.camZ / st.zoom - Z2; if (camD < 0.6) continue;
          const s = X.f / camD;
          const px = X.cx + X1 * s * unit, py = X.lakeY - (Y2 + ring.y) * s * unit;
          const R = q.s * s * unit * 2.0;
          const ra = treeK * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3 + q.ph)));
          sctx.globalAlpha = ra * 0.45;
          sctx.drawImage(sprite(pal.gold[0]), px - R, py - R, R * 2, R * 2);
          sctx.globalAlpha = Math.min(1, ra * 1.25);
          sctx.fillStyle = pal.gold[0];
          sctx.beginPath(); sctx.arc(px, py, Math.max(0.6, q.s * s * unit * 0.85), 0, 6.283); sctx.fill();
        }
      }
    }
    sctx.globalAlpha = 1;

    // 树顶星
    const starK = (mA === 0 ? 1 - morph : 0) + (mB === 0 ? morph : 0);
    if (starK > 0.02) {
      const [sx, sy2, s] = X.project(0, 2.78, 0);
      const R = (0.14 + 0.016 * Math.sin(t * 2.2)) * s * unit * zoomK;
      const glow = sctx.createRadialGradient(sx, sy2, 0, sx, sy2, R * 4.2);
      glow.addColorStop(0, hexA(pal.star, 0.65 * starK)); glow.addColorStop(1, hexA(pal.star, 0));
      sctx.globalAlpha = 1; sctx.fillStyle = glow;
      sctx.beginPath(); sctx.arc(sx, sy2, R * 4.2, 0, 6.283); sctx.fill();
      sctx.save(); sctx.translate(sx, sy2); sctx.rotate(t * 0.35 * (st.reduced ? 0.2 : 1)); sctx.globalAlpha = starK;
      sctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? R * 0.4 : R, a = -Math.PI / 2 + i * Math.PI / 5; sctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      sctx.closePath(); sctx.fillStyle = pal.star; sctx.shadowColor = pal.star; sctx.shadowBlur = 26; sctx.fill(); sctx.restore();
      // 十字星芒
      sctx.save(); sctx.translate(sx, sy2); sctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) {
        const len = (k ? R * 2.6 : R * 4.4) * (0.88 + 0.12 * Math.sin(t * 3 + k * 1.6));
        const g2 = sctx.createLinearGradient(-len, 0, len, 0);
        g2.addColorStop(0, hexA(pal.star, 0)); g2.addColorStop(0.5, hexA('#ffffff', 0.75 * starK)); g2.addColorStop(1, hexA(pal.star, 0));
        sctx.fillStyle = g2; sctx.rotate(k ? Math.PI / 2 : 0.18);
        sctx.fillRect(-len, -1.6, len * 2, 3.2);
      }
      sctx.restore();
    }
    sctx.globalCompositeOperation = 'source-over';

    // ---- 合成到主画布 ----
    if (X.hooks.bg) X.hooks.bg(ctx, t, dt); else { ctx.fillStyle = pal.sky[1]; ctx.fillRect(0, 0, X.W, X.H); }
    // 湖面倒影
    ctx.save();
    ctx.beginPath(); ctx.rect(0, X.lakeY, X.W, X.H - X.lakeY); ctx.clip();
    ctx.globalAlpha = 0.24;
    ctx.translate(0, X.lakeY * 2); ctx.scale(1, -1);
    ctx.drawImage(scene, 0, 0, X.W, X.H);
    ctx.restore();
    ctx.save();
    const lg = ctx.createLinearGradient(0, X.lakeY, 0, X.H);
    lg.addColorStop(0, hexA(pal.sky[0], 0.12)); lg.addColorStop(0.55, pal.sky[1] + 'cc'); lg.addColorStop(1, pal.sky[2]);
    ctx.fillStyle = lg; ctx.fillRect(0, X.lakeY, X.W, X.H - X.lakeY);
    // 湖面波光
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const yy = X.lakeY + 6 + i * ((X.H - X.lakeY) / 8);
      const w = X.W * (0.1 + 0.05 * Math.sin(t * 1.3 + i * 1.7)) * (0.5 + i / 7);
      const g3 = ctx.createLinearGradient(X.cx - w, 0, X.cx + w, 0);
      g3.addColorStop(0, 'rgba(255,255,255,0)'); g3.addColorStop(0.5, hexA(pal.star, 0.12 * (1 - i / 8))); g3.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g3; ctx.fillRect(X.cx - w, yy, w * 2, 1.4);
    }
    ctx.restore();
    // 主体
    ctx.drawImage(scene, 0, 0, X.W, X.H);
    if (X.hooks.fg) X.hooks.fg(ctx, t, dt);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- 交互：旋转 / 缩放 / 点击 ----
  const pointers = new Map();
  let down = null, pinchD = 0, tapTO = 0;
  cvs.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
    if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
    if (pointers.size === 2) { const a = [...pointers.values()]; pinchD = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); down && (down.moved = true); }
    const hint = document.getElementById('hint'); if (hint) hint.classList.add('gone');
  });
  cvs.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const a = [...pointers.values()]; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinchD > 0) { X.state.zoomTarget = clamp(X.state.zoomTarget * (d / pinchD), 0.72, 1.75); }
      pinchD = d; return;
    }
    if (!down) return;
    if (Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 7) { down.moved = true; X.state.dragging = true; }
    if (down.moved) {
      X.state.yaw += dx * 0.0062;
      X.state.pitchTarget = clamp(X.state.pitchTarget + dy * 0.0028, -0.18, 0.42);
      X.state.yawVel = dx * 0.13;
    }
  });
  function up(e) {
    pointers.delete(e.pointerId);
    if (X.state.dragging) { X.state.dragging = false; down = null; return; }
    if (down && !down.moved && performance.now() - down.t < 420 && pointers.size === 0) {
      if (X.hooks.tap) X.hooks.tap(e.clientX, e.clientY);
    }
    if (pointers.size < 2) pinchD = 0;
    if (pointers.size === 0) down = null;
  }
  cvs.addEventListener('pointerup', up);
  cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => {
    e.preventDefault();
    X.state.zoomTarget = clamp(X.state.zoomTarget * (1 - e.deltaY * 0.0011), 0.72, 1.75);
  }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) X.state.reduced = true;

  X.isSmall = () => isSmall;
  X.sprite = sprite;
})();
