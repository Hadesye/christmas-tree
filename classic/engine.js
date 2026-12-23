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
    { name: '鎏金翡翠', style: 'gold', sw: 'linear-gradient(135deg,#ffd27a,#1e8a5e)',
      sky: ['#141026', '#0b0a1c', '#05040d'], lake: ['#141026', '#05040d'],
      leaf: ['#1e8a5e', '#2aa86b', '#0f6b47', '#3ec27c', '#166f4e', '#59d38a'],
      gold: ['#ffd27a', '#ffbf5c', '#ffe6ad'],
      lights: ['#ff4d4d', '#ffd86b', '#ff5a3c', '#fff0b8', '#ff8a3c'],
      star: '#ffe08a', aurora: ['#2fe0c4', '#6a5cff', '#d78bff'], auroraA: 0.3 },
    { name: '粉玫瑰星光', style: 'rose', sw: 'linear-gradient(135deg,#ffc2dc,#ff6fae)',
      sky: ['#190a24', '#0d0516', '#04020a'], lake: ['#1a0a24', '#04020a'],
      leaf: ['#ff9ecb', '#ffb6d8', '#ff7fb8', '#ffd0e6', '#ff6fae', '#ffe3f1'],
      gold: ['#ffffff', '#ffeaf4', '#ffd6e8'],
      lights: ['#ff6fae', '#ffffff', '#ffc2dc', '#c98bff', '#ffd86b'],
      star: '#ffe0f0', aurora: ['#ff5fa8', '#b46bff', '#ff9ecb'], auroraA: 0.12 },
    { name: '冰蓝星光', style: 'ice', sw: 'linear-gradient(135deg,#eaf6ff,#6fb8ff)',
      sky: ['#0b1c33', '#061224', '#02060f'], lake: ['#0a1a2e', '#020710'],
      leaf: ['#ffffff', '#d6ecff', '#a6d8ff', '#eef8ff', '#86c6ff', '#c2e4ff'],
      gold: ['#ffd88a', '#ffe6b0', '#ffc56b'],
      lights: ['#ffd88a', '#ffffff', '#bfe6ff', '#ffb86b', '#9fd8ff'],
      star: '#f6fbff', aurora: ['#2fe0b8', '#3a8dff', '#7a6bff'], auroraA: 0.16 },
    { name: '水彩油画', style: 'paint', sw: 'linear-gradient(135deg,#b7a6ff,#ff9ecb)',
      sky: ['#141220', '#0b0913', '#040308'], lake: ['#191426', '#050409'],
      leaf: ['#b7a6ff', '#ff9ecb', '#8fd8ff', '#ffd9a8', '#c9a8ff', '#f3c6e4'],
      gold: ['#f4e3c2', '#fff1d6', '#ffe1ad'],
      lights: ['#f4e3c2', '#ffd6a8', '#ffffff', '#ffb7d9', '#c7b6ff'],
      star: '#ffe9c9', aurora: ['#a78bfa', '#ff9ecb', '#7dd3fc'], auroraA: 0.12 }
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
    const leafN = isSmall ? 3200 : 5600;
    const goldN = isSmall ? 240 : 460;
    const ornN = isSmall ? 56 : 90;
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
    const beat = st.beat = X.musicOn ? Math.max(0.15, st.beat - dt * 3.4) : 0.5 + 0.5 * Math.sin(t * 2.6);

    const pal = X.palettes[st.paletteIdx];
    sctx.clearRect(0, 0, X.W, X.H);
    sctx.globalCompositeOperation = 'lighter';

    const introT = Math.max(0, t - st.introStart);
    const mA = st.formFrom, mB = st.formTo;
    const morph = X.formK, burst = Math.sin(Math.PI * morph) * 0.55;
    const unit = X.unit, zoomK = 1 + (st.zoom - 1) * 0.15;
    const treeK = (mA === 0 ? 1 - morph : 0) + (mB === 0 ? morph : 0);
    const dim = 0.56 + 0.44 * treeK;

    // 粉玫瑰星光：树体柔光底
    if (pal.style === 'gold' && treeK > 0.01) {
      const base = X.project(0, 0.42, 0);
      const gr = unit * 1.3 * base[2];
      const rg = sctx.createRadialGradient(base[0], base[1], 0, base[0], base[1], gr);
      rg.addColorStop(0, 'rgba(255,196,110,' + (0.34 * treeK * dim) + ')');
      rg.addColorStop(0.5, 'rgba(60,190,120,' + (0.2 * treeK * dim) + ')');
      rg.addColorStop(1, 'rgba(40,140,90,0)');
      sctx.save(); sctx.fillStyle = rg;
      sctx.beginPath(); sctx.ellipse(base[0], base[1], gr, gr * 0.92, 0, 0, 6.283); sctx.fill(); sctx.restore();
    } else if (pal.style === 'rose' && treeK > 0.01) {
      const apex = X.project(0, 2.5, 0), bm = X.project(0, 0.04, 0), bl = X.project(-RB * 0.86, 0.04, 0), br = X.project(RB * 0.86, 0.04, 0);
      const g0 = sctx.createLinearGradient(0, apex[1], 0, bm[1]);
      g0.addColorStop(0, 'rgba(255,170,212,' + (0.34 * treeK * dim) + ')');
      g0.addColorStop(0.55, 'rgba(255,115,182,' + (0.3 * treeK * dim) + ')');
      g0.addColorStop(1, 'rgba(255,100,170,' + (0.1 * treeK * dim) + ')');
      sctx.save(); sctx.fillStyle = g0;
      sctx.shadowColor = 'rgba(255,110,182,' + (0.75 * treeK * dim) + ')'; sctx.shadowBlur = 46;
      sctx.beginPath(); sctx.moveTo(apex[0], apex[1]);
      sctx.quadraticCurveTo(bm[0] + (br[0] - bm[0]) * 0.94, bm[1] - (bm[1] - apex[1]) * 0.22, br[0], br[1]);
      sctx.quadraticCurveTo(bm[0], br[1] + (br[1] - bm[1]) * 0.05, bl[0], bl[1]);
      sctx.quadraticCurveTo(bm[0] + (bl[0] - bm[0]) * 0.94, bm[1] - (bm[1] - apex[1]) * 0.22, apex[0], apex[1]);
      sctx.closePath(); sctx.fill(); sctx.restore();
    }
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
      if (pal.style === 'paint') {
        const R = r * (p.kind === 'leaf' ? 3.0 : 2.6);
        sctx.globalAlpha = Math.min(1, alpha * dim * (p.kind === 'leaf' ? 0.46 : 0.58));
        sctx.drawImage(sprite(col), px - R, py - R, R * 2, R * 2);
        if (p.kind !== 'leaf') {
          sctx.globalAlpha = Math.min(1, alpha * 1.45 * dim);
          sctx.fillStyle = col;
          sctx.beginPath(); sctx.arc(px, py, Math.max(1.2, r * (p.kind === 'orn' ? 1.45 : 1.0)), 0, 6.283); sctx.fill();
        }
      } else {
        const isIce = pal.style === 'ice' || pal.style === 'rose' || pal.style === 'gold';
        const isRose = pal.style === 'rose';
        const isGold = pal.style === 'gold';
        const sz = Math.max(isIce ? 0.95 : 1.3, r * (isGold ? (p.kind === 'leaf' ? 0.86 : 0.95) : isRose ? (p.kind === 'leaf' ? 0.62 : p.kind === 'orn' ? 1.1 : 1.0) : isIce ? (p.kind === 'leaf' ? 0.98 : p.kind === 'gold' ? 1.15 : 1.45) : (p.kind === 'leaf' ? 0.98 : p.kind === 'gold' ? 1.2 : 1.4))) * (0.75 + 0.25 * treeK);
        const h = sz / 2;
        if (isIce && p.kind !== 'leaf') {
          const hr = r * 2.2;
          sctx.globalAlpha = Math.min(1, alpha * 0.35 * dim);
          sctx.drawImage(sprite(col), px - hr, py - hr, hr * 2, hr * 2);
        }
        if (pal.style === 'rose' && p.kind === 'gold') {
          if ((i % 2) === 0) continue;
          const hr = r * 1.9;
          sctx.globalAlpha = Math.min(1, alpha * 0.4 * dim);
          sctx.drawImage(sprite('#ffd6ea'), px - hr, py - hr, hr * 2, hr * 2);
          sctx.save(); sctx.translate(px, py); sctx.rotate(p.ph + t * (0.4 + (i % 5) * 0.08));
          sctx.globalAlpha = Math.min(1, (0.34 + 0.34 * Math.abs(Math.sin(t * p.tw + p.ph))) * dim);
          sctx.fillStyle = '#ffe9f4';
          const fw = Math.max(1.6, r * 1.2), fh = Math.max(0.9, r * 0.42);
          sctx.beginPath(); sctx.ellipse(0, 0, fw, fh, 0, 0, 6.283); sctx.fill();
          sctx.restore();
          continue;
        }
        if (isGold && p.kind === 'orn') {
          const hr = r * 3.2, rr2 = Math.max(2, r * 1.2);
          sctx.globalAlpha = Math.min(1, alpha * 0.5 * dim);
          sctx.drawImage(sprite(col), px - hr, py - hr, hr * 2, hr * 2);
          sctx.globalAlpha = Math.min(1, alpha * 1.5 * dim);
          sctx.fillStyle = col; sctx.beginPath(); sctx.arc(px, py, rr2, 0, 6.283); sctx.fill();
          sctx.globalAlpha = Math.min(1, 0.5 * dim); sctx.fillStyle = '#fff6e0';
          sctx.beginPath(); sctx.arc(px - rr2 * 0.3, py - rr2 * 0.32, rr2 * 0.3, 0, 6.283); sctx.fill();
          continue;
        }
        sctx.globalAlpha = Math.min(1, alpha * (isGold ? 1.1 : isRose ? 1.05 : isIce ? 1.7 : 1.55) * dim);
        sctx.fillStyle = col;
        sctx.fillRect(px - h, py - h, sz, sz);
        const tk = Math.sin(t * p.tw * 0.75 + p.ph);
        if ((isGold && ((p.kind === 'gold' && tk > 0.3) || tk > 0.975)) || (isRose && (p.kind === 'orn' && (i % 6) === 0)) || (pal.style === 'ice' && (p.kind === 'gold' || p.kind === 'orn' || tk > 0.9)) || ((pal.style === 'leaf' || pal.style === 'pixel') && (p.kind !== 'leaf' || tk > 0.92))) {
          const cw = Math.max(1, sz * (isGold ? 0.3 : 0.42)), cl = sz * (isGold ? 1.35 : isIce && p.kind === 'leaf' ? 1.6 : 2.0);
          sctx.globalAlpha = Math.min(1, (isGold ? 0.75 : 0.9) + 0.1 * tk) * dim;
          sctx.fillStyle = isGold ? '#ffe6a8' : '#ffffff';
          sctx.fillRect(px - cw / 2, py - cl, cw, cl * 2);
          sctx.fillRect(px - cl, py - cw / 2, cl * 2, cw);
        }
      }
    }

    // 造型装饰（仅树形态）：冰蓝星光的白色丝带螺旋 / 水彩白色丝带
    if (treeK > 0.02 && (pal.style === 'ice' || pal.style === 'rose' || pal.style === 'paint' || pal.style === 'gold')) {
      sctx.save(); sctx.lineJoin = 'round'; sctx.lineCap = 'round';
      const strands = pal.style === 'gold' ? 1 : (pal.style === 'ice' || pal.style === 'rose') ? (isSmall ? 2 : 3) : 3;
      const steps = 150;
      for (let k = 0; k < strands; k++) {
        const pts2 = [];
        for (let j = 0; j <= steps; j++) {
          const u = j / steps, yy = 0.1 + u * 2.36;
          const a = u * Math.PI * 2 * 5.2 + k * (Math.PI * 2 / strands) + t * 0.22;
          const R0 = coneR(yy) * 1.1 + 0.02;
          pts2.push(X.project(Math.cos(a) * R0, yy, Math.sin(a) * R0));
        }
        sctx.beginPath();
        for (let j = 0; j <= steps; j++) { const q = pts2[j]; j ? sctx.lineTo(q[0], q[1]) : sctx.moveTo(q[0], q[1]); }
        if (pal.style === 'gold') {
          sctx.strokeStyle = 'rgba(255,90,50,' + (0.26 * treeK) + ')'; sctx.lineWidth = 7.5; sctx.stroke();
          sctx.strokeStyle = 'rgba(255,96,54,' + (0.92 * treeK) + ')'; sctx.lineWidth = 3.0; sctx.stroke();
          sctx.strokeStyle = 'rgba(255,226,160,' + (0.85 * treeK) + ')'; sctx.lineWidth = 0.9; sctx.stroke();
          sctx.fillStyle = '#fff0c8';
          for (let j = 0; j < steps; j += 7) {
            const q = pts2[j], tw2 = 0.5 + 0.5 * Math.sin(t * 4 - j * 0.4);
            const sz2 = Math.max(1, 2.2 * q[2] * (0.6 + 0.6 * tw2));
            sctx.globalAlpha = (0.3 + 0.65 * tw2) * treeK;
            sctx.fillRect(q[0] - sz2 / 2, q[1] - sz2 / 2, sz2, sz2);
          }
        } else if (pal.style === 'ice' || pal.style === 'rose') {
          sctx.strokeStyle = 'rgba(205,236,255,' + (0.2 * treeK) + ')'; sctx.lineWidth = 5.5; sctx.stroke();
          sctx.strokeStyle = 'rgba(246,251,255,' + (0.82 * treeK) + ')'; sctx.lineWidth = 1.5; sctx.stroke();
          sctx.fillStyle = '#ffffff';
          for (let j = 0; j < steps; j += 5) {
            const q = pts2[j], tw2 = 0.5 + 0.5 * Math.sin(t * 3.4 - j * 0.35 + k * 2);
            const sz2 = Math.max(1, 2.4 * q[2] * (0.55 + 0.7 * tw2));
            sctx.globalAlpha = (0.25 + 0.7 * tw2) * treeK;
            sctx.fillRect(q[0] - sz2 / 2, q[1] - sz2 / 2, sz2, sz2);
          }
        } else {
          sctx.strokeStyle = 'rgba(255,255,255,' + (0.42 * treeK) + ')'; sctx.lineWidth = 1.8; sctx.stroke();
        }
      }
      sctx.restore();
    }
    sctx.globalAlpha = 1;

    // 树顶星
    const starK = (mA === 0 ? 1 - morph : 0) + (mB === 0 ? morph : 0);
    if (starK > 0.02) {
      const [sx, sy2, s] = X.project(0, 2.78, 0);
      const R = (0.14 + 0.016 * Math.sin(t * 2.2)) * s * unit * zoomK;
      if (pal.style === 'rose') {
        const hs = R * 1.05;
        const glow = sctx.createRadialGradient(sx, sy2, 0, sx, sy2, hs * 5);
        glow.addColorStop(0, 'rgba(255,190,225,' + (0.58 * starK) + ')'); glow.addColorStop(1, 'rgba(255,190,225,0)');
        sctx.globalAlpha = 1; sctx.fillStyle = glow;
        sctx.beginPath(); sctx.arc(sx, sy2, hs * 5, 0, 6.283); sctx.fill();
        sctx.save(); sctx.translate(sx, sy2 + hs * 0.12); sctx.scale(hs / 17, hs / 17);
        sctx.beginPath();
        for (let a = 0; a <= 6.3; a += 0.12) {
          const hx = 16 * Math.pow(Math.sin(a), 3);
          const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
          a ? sctx.lineTo(hx, hy) : sctx.moveTo(hx, hy);
        }
        sctx.closePath();
        sctx.globalAlpha = starK * (0.82 + 0.18 * Math.sin(t * 3));
        sctx.fillStyle = 'rgba(255,150,205,0.5)'; sctx.fill();
        sctx.strokeStyle = '#fff0f8'; sctx.lineWidth = 2.2; sctx.shadowColor = '#ff8fc8'; sctx.shadowBlur = 22;
        sctx.stroke();
        sctx.restore();
        sctx.save(); sctx.translate(sx, sy2); sctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          const len = (k ? R * 2.2 : R * 3.6) * (0.88 + 0.12 * Math.sin(t * 3 + k * 1.6));
          const g2 = sctx.createLinearGradient(-len, 0, len, 0);
          g2.addColorStop(0, 'rgba(255,200,230,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,' + (0.7 * starK) + ')'); g2.addColorStop(1, 'rgba(255,200,230,0)');
          sctx.fillStyle = g2; sctx.rotate(k ? Math.PI / 2 : 0.18);
          sctx.fillRect(-len, -1.4, len * 2, 2.8);
        }
        sctx.restore();
      } else {
      const glow = sctx.createRadialGradient(sx, sy2, 0, sx, sy2, R * 4.2);
      glow.addColorStop(0, hexA(pal.star, 0.65 * starK)); glow.addColorStop(1, hexA(pal.star, 0));
      sctx.globalAlpha = 1; sctx.fillStyle = glow;
      sctx.beginPath(); sctx.arc(sx, sy2, R * 4.2, 0, 6.283); sctx.fill();
      sctx.save(); sctx.translate(sx, sy2); sctx.rotate(t * 0.35 * (st.reduced ? 0.2 : 1)); sctx.globalAlpha = starK;
      sctx.beginPath();
      const nTips = pal.starShape || 5, inner = nTips === 4 ? 0.24 : 0.42;
      for (let i = 0; i < nTips * 2; i++) { const rr = i % 2 ? R * inner : R, a = -Math.PI / 2 + i * Math.PI / nTips; sctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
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
