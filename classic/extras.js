/* 星河圣诞树 · 天空 / 烟花 / 雪 / 八音盒 / 界面 */
(function () {
  const X = window.XMAS, st = X.state, hooks = X.hooks;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- 背景缓存（渐变天空 + 星云 + 月亮 + 静态远星） ----------
  let bg = document.createElement('canvas'), bctx = bg.getContext('2d');
  let skyStars = [], moon = { x: 0.85, y: 0.105 };
  function buildBg() {
    const W = X.W, H = X.H, d = X.DPR, pal = X.palettes[st.paletteIdx];
    bg.width = Math.max(1, Math.round(W * d)); bg.height = Math.max(1, Math.round(H * d));
    bctx.setTransform(d, 0, 0, d, 0, 0);
    const g = bctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.sky[0]); g.addColorStop(0.52, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
    bctx.fillStyle = g; bctx.fillRect(0, 0, W, H);
    // 星云
    bctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const c = pal.aurora[i % pal.aurora.length];
      const cx = W * [0.2, 0.8, 0.5, 0.1][i], cy = H * [0.22, 0.3, 0.62, 0.5][i], r = Math.max(W, H) * [0.42, 0.36, 0.4, 0.3][i];
      const rg = bctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, X.hexA(c, 0.14)); rg.addColorStop(1, X.hexA(c, 0));
      bctx.fillStyle = rg; bctx.fillRect(0, 0, W, H);
    }
    bctx.globalCompositeOperation = 'source-over';
    // 月亮
    const mx = W * moon.x, my = H * moon.y, mr = Math.min(W, H) * 0.036;
    const mg = bctx.createRadialGradient(mx, my, 0, mx, my, mr * 6);
    mg.addColorStop(0, 'rgba(255,244,214,.5)'); mg.addColorStop(0.18, 'rgba(255,236,190,.16)'); mg.addColorStop(1, 'rgba(255,236,190,0)');
    bctx.fillStyle = mg; bctx.beginPath(); bctx.arc(mx, my, mr * 6, 0, 6.283); bctx.fill();
    bctx.fillStyle = '#fff7e0'; bctx.beginPath(); bctx.arc(mx, my, mr, 0, 6.283); bctx.fill();
    bctx.fillStyle = 'rgba(210,190,150,.25)';
    bctx.beginPath(); bctx.arc(mx - mr * 0.3, my - mr * 0.15, mr * 0.22, 0, 6.283); bctx.fill();
    bctx.beginPath(); bctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.16, 0, 6.283); bctx.fill();
    // 远山松林剪影（冰蓝 / 水彩风格）
    if (pal.style === 'ice' || pal.style === 'paint') {
    function pineRow(baseY, color, hMin, hMax, alpha) {
      bctx.save(); bctx.globalAlpha = alpha; bctx.fillStyle = color;
      let px = rnd(-10, 10);
      while (px < W + 20) {
        const h = rnd(hMin, hMax), w = h * 0.42;
        bctx.beginPath();
        bctx.moveTo(px, baseY - h);
        bctx.lineTo(px + w * 0.42, baseY - h * 0.45); bctx.lineTo(px + w * 0.2, baseY - h * 0.45);
        bctx.lineTo(px + w * 0.62, baseY - h * 0.16); bctx.lineTo(px + w * 0.26, baseY - h * 0.16);
        bctx.lineTo(px + w * 0.8, baseY); bctx.lineTo(px - w * 0.8, baseY);
        bctx.lineTo(px - w * 0.26, baseY - h * 0.16); bctx.lineTo(px - w * 0.62, baseY - h * 0.16);
        bctx.lineTo(px - w * 0.2, baseY - h * 0.45); bctx.lineTo(px - w * 0.42, baseY - h * 0.45);
        bctx.closePath(); bctx.fill();
        px += w * rnd(0.75, 1.5);
      }
      bctx.restore();
    }
    const lowVis = X.H < 520;
    pineRow(X.lakeY + 5, '#0a2238', X.H * (lowVis ? 0.08 : 0.13), X.H * (lowVis ? 0.16 : 0.26), 0.5);
    pineRow(X.lakeY + 7, '#051423', X.H * (lowVis ? 0.06 : 0.09), X.H * (lowVis ? 0.12 : 0.19), 0.9);
    // 湖面雪点
    bctx.fillStyle = '#bfe0ff';
    for (let i = 0; i < 200; i++) {
      bctx.globalAlpha = rnd(0.05, 0.26);
      const sc = rnd(0.7, 1.9);
      bctx.fillRect(rnd(0, W), rnd(X.lakeY + 8, H), sc, sc);
    }
    bctx.globalAlpha = 1;
    }
    // 地平线雾光
    const hg = bctx.createLinearGradient(0, H * 0.6, 0, H * 0.78);
    hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(1, X.hexA(pal.aurora[0], 0.12));
    bctx.fillStyle = hg; bctx.fillRect(0, H * 0.6, W, H * 0.18);
  }
  function buildStars() {
    skyStars = [];
    const n = X.isSmall() ? 70 : 140;
    for (let i = 0; i < n; i++) skyStars.push({ x: Math.random() * X.W, y: Math.random() * X.H * 0.62, r: rnd(0.4, 1.5), p: rnd(0, 6.28), s: rnd(0.6, 2.2) });
  }

  // ---------- 极光 ----------
  function drawAurora(ctx, t) {
    const W = X.W, H = X.H, pal = X.palettes[st.paletteIdx];
    const k = st.reduced ? 0.25 : 1;
    const am = (pal.auroraA != null ? pal.auroraA : 0.2) / 0.2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const col = pal.aurora[b], baseY = H * (0.12 + b * 0.075), amp = H * (0.05 + b * 0.015);
      const top = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = -40 + u * (W + 80);
        const y = baseY + Math.sin(u * 5.2 + t * 0.32 * k + b * 1.9) * amp + Math.sin(u * 11 - t * 0.21 * k + b) * amp * 0.35;
        top.push([x, y]);
      }
      const bottom = baseY + H * (0.2 + b * 0.04);
      const g = ctx.createLinearGradient(0, baseY - amp, 0, bottom);
      g.addColorStop(0, X.hexA(col, 0)); g.addColorStop(0.16, X.hexA(col, (0.2 - b * 0.03) * am)); g.addColorStop(0.55, X.hexA(col, 0.07 * am)); g.addColorStop(1, X.hexA(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(top[0][0], bottom);
      for (const p of top) ctx.lineTo(p[0], p[1]);
      ctx.lineTo(top[top.length - 1][0], bottom); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  hooks.bg = function (ctx, t) {
    ctx.drawImage(bg, 0, 0, X.W, X.H);
    // 星星闪烁
    ctx.fillStyle = '#dbe9ff';
    for (const s of skyStars) {
      ctx.globalAlpha = 0.25 + 0.7 * Math.pow(Math.abs(Math.sin(t * s.s + s.p)), 2);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawAurora(ctx, t);
  };

  // ---------- 雪 ----------
  let snow = [];
  function buildSnow() {
    snow = [];
    const n = X.isSmall() ? 70 : 140;
    for (let i = 0; i < n; i++) snow.push({ x: Math.random() * X.W, y: Math.random() * X.H, r: rnd(0.6, 2.3), v: rnd(0.25, 0.85), d: rnd(6, 16), p: rnd(0, 6.28) });
  }

  // ---------- 烟花 ----------
  const fws = [], pending = [];
  const fwPalette = () => X.palettes[st.paletteIdx].lights.concat([X.palettes[st.paletteIdx].gold[0], '#ffffff']);
  function burst(x, y, opts) {
    opts = opts || {};
    const pal = fwPalette(), type = opts.type || ['peony', 'ring', 'willow'][(Math.random() * 3) | 0];
    const n = X.isSmall() ? 58 : (type === 'willow' ? 96 : 110);
    const base = opts.color || pal[(Math.random() * pal.length) | 0];
    const power = opts.power || rnd(2.2, 4.2) * Math.min(1.2, Math.max(0.8, Math.min(X.W, X.H) / 760));
    for (let i = 0; i < n; i++) {
      const a = type === 'ring' ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const sp = type === 'ring' ? power * 0.85 : power * Math.pow(Math.random(), 0.55);
      const c = type === 'willow' ? (Math.random() < 0.7 ? '#ffd86b' : '#ffe9a8') : (Math.random() < 0.25 ? '#ffffff' : (Math.random() < 0.5 ? base : pal[(Math.random() * pal.length) | 0]));
      fws.push({
        x, y, px: x, py: y, vx: Math.cos(a) * sp * rnd(0.55, 1), vy: Math.sin(a) * sp * rnd(0.55, 1),
        g: type === 'willow' ? 0.055 : 0.032, drag: type === 'willow' ? 0.975 : 0.955,
        life: 1, decay: type === 'willow' ? rnd(0.0055, 0.0085) : rnd(0.011, 0.019),
        c, w: type === 'willow' ? rnd(1.2, 2.2) : rnd(1.4, 2.6), flick: Math.random() < 0.3
      });
    }
    // 闪光核心
    fws.push({ x, y, px: x, py: y, vx: 0, vy: 0, g: 0, drag: 0.9, life: 1, decay: 0.06, c: '#ffffff', w: 5, flick: false });
  }
  function skyBurst(mult) {
    const n = mult || 1;
    for (let i = 0; i < n; i++) {
      const x = X.W * rnd(0.18, 0.82), y = X.H * rnd(0.14, 0.46);
      pending.push({ at: st.time + i * rnd(0.18, 0.4), fn: () => burst(x + rnd(-30, 30), y + rnd(-20, 20)) });
    }
  }

  let introShown = false, lastFormShown = 0, nextAuto = 0, nextShot = 2;
  const shots = [];
  hooks.fg = function (ctx, t, dt) {
    const pal = X.palettes[st.paletteIdx];
    // 计划事件
    for (let i = pending.length - 1; i >= 0; i--) if (t >= pending[i].at) { const f = pending[i].fn; pending.splice(i, 1); f(); }
    // 开场与变形完成后的礼花
    if (!introShown && t - st.introStart > 2.15) { introShown = true; skyBurst(3); nextAuto = t + 7; try { const sp = X.project(0, 2.72, 0); burst(sp[0], sp[1], { type: 'willow', power: 5.4, color: pal.style === 'rose' ? '#ffd6ec' : pal.style === 'ice' ? '#dff1ff' : '#ffd88a' }); } catch (_) {} }
    if (introShown && lastFormShown !== st.formIdx) {
      lastFormShown = st.formIdx;
      if (st.formIdx !== 0) { skyBurst(2); toast('粒子已汇聚成「' + X.formLabels[X.forms[st.formIdx]] + '」'); }
    }
    if (introShown && t > nextAuto && !st.dragging) { nextAuto = t + rnd(6, 10); if (fws.length < 180) { const x = X.W * rnd(0.15, 0.85), y = X.H * rnd(0.14, 0.42); burst(x, y); } }

    // 烟花更新与绘制
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = fws.length - 1; i >= 0; i--) {
      const p = fws[i], steps = dt * 60;
      p.px = p.x; p.py = p.y;
      p.vx *= Math.pow(p.drag, steps); p.vy = p.vy * Math.pow(p.drag, steps) + p.g * steps;
      p.x += p.vx * steps; p.y += p.vy * steps;
      p.life -= p.decay * steps;
      if (p.life <= 0) { fws.splice(i, 1); continue; }
      const a = Math.pow(clamp(p.life, 0, 1), 1.4) * (p.flick && Math.random() < 0.35 ? 0.35 : 1);
      ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = p.w * (0.4 + 0.6 * p.life);
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.restore();

    // 流星
    if (t > nextShot) {
      nextShot = t + rnd(2.6, 5.2);
      const dir = Math.random() < 0.5 ? 1 : -1;
      shots.push({ x: X.W * (dir > 0 ? rnd(0.04, 0.46) : rnd(0.54, 0.96)), y: X.H * rnd(0.07, 0.3), vx: dir * rnd(170, 260), vy: rnd(70, 125), life: 1 });
    }
    if (shots.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const sc = pal.style === 'gold' ? '#ffe3a0' : pal.style === 'rose' ? '#ffd6ec' : '#ffffff';
      for (let i = shots.length - 1; i >= 0; i--) {
        const sh = shots[i]; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt * 0.85;
        if (sh.life <= 0) { shots.splice(i, 1); continue; }
        const la = Math.min(1, sh.life * 1.6);
        const gx = sh.x - sh.vx * 0.17, gy = sh.y - sh.vy * 0.17;
        const sg = ctx.createLinearGradient(gx, gy, sh.x, sh.y);
        sg.addColorStop(0, X.hexA(sc, 0)); sg.addColorStop(1, X.hexA(sc, 0.85 * la));
        ctx.strokeStyle = sg; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(sh.x, sh.y); ctx.stroke();
        const gg = ctx.createRadialGradient(sh.x, sh.y, 0, sh.x, sh.y, 9);
        gg.addColorStop(0, X.hexA(sc, 0.9 * la)); gg.addColorStop(1, X.hexA(sc, 0));
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sh.x, sh.y, 9, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }

    // 雪
    ctx.fillStyle = pal.style === 'gold' ? '#ffeccb' : '#fff';
    for (const s of snow) {
      s.y += s.v * dt * 60; s.x += Math.sin(t * 0.8 + s.p) * 0.28 + 0.12;
      if (s.y > X.H + 4) { s.y = -4; s.x = Math.random() * X.W; }
      if (s.x > X.W + 4) s.x = -4;
      ctx.globalAlpha = 0.7 * (s.r / 2.3 + 0.25);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 底部暗角
    const vg = ctx.createLinearGradient(0, X.H * 0.86, 0, X.H);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, X.H * 0.86, X.W, X.H * 0.14);
  };

  hooks.onResize = function () { buildBg(); buildStars(); buildSnow(); };
  hooks.onPalette = function () { buildBg(); renderSwatches(); };
  hooks.tap = function (x, y) {
    burst(x, clamp(y, 30, X.H * 0.72));
    if (audio.on) chime();
  };

  // ---------- 音乐盒：Web Audio 多层编曲《Jingle Bells》 ----------
  const audio = { ctx: null, on: false, timer: 0, bar: 0, nextTime: 0, master: null, wet: null, noise: null };
  const BPM = 112, BEAT = 60 / BPM, BAR = BEAT * 4;
  const NOTE = { 'C5': 72, 'D5': 74, 'E5': 76, 'F5': 77, 'G5': 79, 'A5': 81, 'B5': 83, 'C6': 84 };
  const N = x => NOTE[x] || x;
  // 主旋律：16 小节，每小节 4 拍
  const MELODY = [
    [[N('E5'), 1], [N('E5'), 1], [N('E5'), 2]],
    [[N('E5'), 1], [N('E5'), 1], [N('E5'), 2]],
    [[N('E5'), 1], [N('G5'), 1], [N('C5'), 1], [N('D5'), 1]],
    [[N('E5'), 3], [0, 1]],
    [[N('F5'), 1], [N('F5'), 1], [N('F5'), 1], [N('F5'), 1]],
    [[N('F5'), 1], [N('E5'), 1], [N('E5'), 1], [N('E5'), 1]],
    [[N('E5'), 1], [N('D5'), 1], [N('D5'), 1], [N('E5'), 1]],
    [[N('D5'), 2], [N('G5'), 2]],
    [[N('E5'), 1], [N('E5'), 1], [N('E5'), 2]],
    [[N('E5'), 1], [N('E5'), 1], [N('E5'), 2]],
    [[N('E5'), 1], [N('G5'), 1], [N('C5'), 1], [N('D5'), 1]],
    [[N('E5'), 3], [0, 1]],
    [[N('F5'), 1], [N('F5'), 1], [N('F5'), 1], [N('F5'), 1]],
    [[N('F5'), 1], [N('E5'), 1], [N('E5'), 1], [N('E5'), 1]],
    [[N('G5'), 1], [N('G5'), 1], [N('F5'), 1], [N('D5'), 1]],
    [[N('C5'), 4]]
  ];
  const CHORDS = ['C', 'C', 'C', 'C', 'F', 'F', 'C', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];
  const CHORD_TONES = { C: [60, 64, 67], F: [65, 69, 72], G: [67, 71, 74], Am: [69, 72, 76], Dm: [62, 65, 69] };
  const BASS_ROOT = { C: 48, F: 41, G: 43, Am: 45, Dm: 50 };

  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function makeNoise(c) {
    const len = c.sampleRate * 1.2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function makeReverb(c) {
    const len = c.sampleRate * 2.4, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const cv = c.createConvolver(); cv.buffer = buf; return cv;
  }

  // 钟琴 / 八音盒音色
  function celesta(c, dest, midiN, when, dur, vel) {
    const f = midi(midiN), g = c.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.5 * vel, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.28 * vel, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0008, when + Math.max(0.45, dur));
    g.connect(dest);
    [[1, 1, 'sine', 1], [2, 0.32, 'sine', 0.75], [3.01, 0.12, 'sine', 0.4], [4.16, 0.06, 'triangle', 0.3]].forEach(function (h) {
      const o = c.createOscillator(); o.type = h[2]; o.frequency.value = f * h[0];
      const og = c.createGain(); og.gain.value = h[1];
      o.connect(og); og.connect(g); o.start(when); o.stop(when + Math.max(0.5, dur) + 0.1);
    });
  }
  // 星光琶音（高音区小铃铛）
  function pluck(c, dest, midiN, when, vel) {
    const f = midi(midiN), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.005;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.17 * vel, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0006, when + 0.55);
    const g2 = c.createGain(); g2.gain.value = 0.22; o2.connect(g2); g2.connect(g);
    o.connect(g); g.connect(dest);
    o.start(when); o2.start(when); o.stop(when + 0.6); o2.stop(when + 0.6);
  }
  // 柔和铺底和弦 Pad
  function pad(c, dest, notes, when, dur) {
    notes.forEach(function (m, idx) {
      [-5, 6].forEach(function (cents) {
        const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
        o.type = idx === 1 ? 'triangle' : 'sawtooth';
        o.frequency.value = midi(m) * Math.pow(2, cents / 1200);
        lp.type = 'lowpass'; lp.frequency.value = 780; lp.Q.value = 0.4;
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(0.028, when + 0.55);
        g.gain.setValueAtTime(0.028, when + dur * 0.72);
        g.gain.linearRampToValueAtTime(0, when + dur + 0.35);
        o.connect(lp); lp.connect(g); g.connect(dest);
        o.start(when); o.stop(when + dur + 0.45);
      });
    });
  }
  // 贝斯
  function bass(c, dest, midiN, when, dur) {
    const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = midi(midiN);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(midiN - 12); const g2 = c.createGain(); g2.gain.value = 0.45; o2.connect(g2); g2.connect(g);
    lp.type = 'lowpass'; lp.frequency.value = 420;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.34, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.12, when + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    o.connect(g); g2.connect(g); g.connect(lp); lp.connect(dest);
    o.start(when); o2.start(when); o.stop(when + dur + 0.05); o2.stop(when + dur + 0.05);
  }
  // 雪橇铃
  function sleigh(c, dest, when, vel, accent) {
    if (!audio.noise) return;
    const src = c.createBufferSource(); src.buffer = audio.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = accent ? 5200 : 6200 + Math.random() * 900; bp.Q.value = 1.4;
    const g = c.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime((accent ? 0.085 : 0.045) * vel, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, when + (accent ? 0.14 : 0.085));
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(when, Math.random() * 0.5, 0.2);
  }

  let SCALE = [0, 2, 4, 5, 7, 9, 11]; // 大调音阶半音表（C）
  function scaleShift(m, steps) {
    const oct = Math.floor(m / 12), pc = m % 12;
    let deg = SCALE.indexOf(pc); if (deg < 0) deg = 0;
    let nd = deg + steps, no = oct;
    while (nd < 0) { nd += 7; no--; }
    while (nd > 6) { nd -= 7; no++; }
    return no * 12 + SCALE[nd];
  }

  function ensureAudio() {
    if (audio.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = audio.ctx = new AC();
    const master = audio.master = c.createGain(); master.gain.value = 0.62;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
    master.connect(comp); comp.connect(c.destination);
    // 混响总线
    const rv = makeReverb(c), wet = audio.wet = c.createGain(); wet.gain.value = 0.32;
    wet.connect(rv); rv.connect(master);
    // 主延迟
    const dly = c.createDelay(1); dly.delayTime.value = BEAT * 0.75;
    const fb = c.createGain(); fb.gain.value = 0.26;
    const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3000;
    dly.connect(dlp); dlp.connect(fb); fb.connect(dly); dlp.connect(master); dlp.connect(wet);
    audio.delay = dly;
    audio.noise = makeNoise(c);
  }

  function scheduleBar(barIdx, t0) {
    const c = audio.ctx;
    const chordName = CHORDS[barIdx % CHORDS.length];
    const chord = CHORD_TONES[chordName];
    const isB = (barIdx % 16) >= 8;
    // 1) Pad 和弦铺底
    pad(c, audio.master, chord, t0, BAR);
    pad(c, audio.wet, chord.map(m => m + 12), t0, BAR);
    // 2) 贝斯
    bass(c, audio.master, BASS_ROOT[chordName], t0, BEAT * 1.6);
    bass(c, audio.master, BASS_ROOT[chordName], t0 + BEAT * 2, BEAT * 1.2);
    // 3) 主旋律钟琴（含八分摇摆与力度变化）
    const bar = MELODY[barIdx % MELODY.length];
    let beatPos = 0;
    bar.forEach(function (nt, i) {
      const [m, d] = nt;
      if (m) {
        let tt = t0 + beatPos * BEAT;
        // 轻摇摆：反拍八分音符略后移
        const eighth = Math.round(beatPos * 2);
        if (Math.abs(beatPos * 2 - eighth) < 0.01 && eighth % 2 === 1) tt += BEAT * 0.085;
        tt += (Math.random() - 0.5) * 0.012;
        const vel = (i === 0 || d >= 2 ? 1.0 : 0.82) * (0.9 + Math.random() * 0.16);
        celesta(c, audio.master, m, tt, d * BEAT * 1.15 + 0.35, vel);
        celesta(c, audio.wet, m, tt, d * BEAT * 1.15 + 0.35, vel * 0.7);
        if (d >= 1 && i % 2 === 0 && !isB) {
          // 三度和声点缀
          celesta(c, audio.master, scaleShift(m, -2), tt + 0.01, d * BEAT * 1.0 + 0.25, vel * 0.32);
        }
        if (i === 0) audio.delay && setTimeout(function () {}, 0);
      }
      beatPos += d;
    });
    // 4) 星光琶音：每半拍一颗高音铃铛
    for (let e = 0; e < 8; e++) {
      if (Math.random() < 0.18) continue;
      const tn = chord[(e + barIdx) % 3] + 24 + (Math.random() < 0.25 ? 12 : 0);
      const tt = t0 + e * BEAT * 0.5 + (e % 2 ? BEAT * 0.085 : 0);
      pluck(c, audio.master, tn, tt, 0.55 + Math.random() * 0.45);
      pluck(c, audio.wet, tn, tt, 0.5);
    }
    // 5) 雪橇铃：八分节奏，正拍更响
    for (let e = 0; e < 8; e++) {
      const tt = t0 + e * BEAT * 0.5 + (e % 2 ? BEAT * 0.085 : 0);
      sleigh(c, audio.master, tt, 0.7 + Math.random() * 0.3, e % 4 === 0);
      sleigh(c, audio.wet, tt, 0.6, false);
    }
    // 6) 树体随节拍脉动
    if (audio.on) {
      for (let b = 0; b < 4; b++) {
        setTimeout(function () { if (audio.on) X.state.beat = b === 0 ? 1.35 : 1.0; }, Math.max(0, (t0 + b * BEAT - c.currentTime) * 1000));
      }
    }
  }

  function scheduler() {
    if (!audio.on || !audio.ctx) return;
    const c = audio.ctx;
    if (audio.nextTime < c.currentTime - 0.3) audio.nextTime = c.currentTime + 0.08;
    while (audio.nextTime < c.currentTime + 0.6) {
      scheduleBar(audio.bar, audio.nextTime);
      audio.bar++;
      audio.nextTime += BAR;
    }
  }
  function toggleMusic(force) {
    ensureAudio();
    audio.on = force != null ? force : !audio.on;
    X.musicOn = audio.on;
    if (audio.on) {
      audio.ctx.resume();
      if (!audio.timer) { audio.timer = setInterval(scheduler, 90); }
      audio.nextTime = audio.ctx.currentTime + 0.12;
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      scheduler();
    } else {
      // 淡出而非硬切
      try {
        audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
        audio.master.gain.setValueAtTime(audio.master.gain.value, audio.ctx.currentTime);
        audio.master.gain.linearRampToValueAtTime(0, audio.ctx.currentTime + 0.25);
      } catch (_) {}
      setTimeout(function () {
        if (audio.on) { audio.master.gain.cancelScheduledValues(audio.ctx.currentTime); audio.master.gain.setValueAtTime(0.62, audio.ctx.currentTime); return; }
        clearInterval(audio.timer); audio.timer = 0;
      }, 280);
    }
    if (audio.on) {
      try {
        audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
        audio.master.gain.setValueAtTime(0.62, audio.ctx.currentTime);
      } catch (_) {}
    }
    $('musicBtn').classList.toggle('on', audio.on);
  }
  function chime() {
    if (!audio.on || !audio.ctx) return;
    const c = audio.ctx, when = c.currentTime + 0.01;
    [88, 91, 96].forEach(function (m, i) { pluck(c, audio.master, m, when + i * 0.05, 0.9); pluck(c, audio.wet, m, when + i * 0.05, 0.7); });
  }

  // ---------- 提示 ----------
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }

  // ---------- 祝福文字 / URL 参数 ----------
  const params = new URLSearchParams(location.search);
  const DEFAULT_MSG = '愿你牵挂的人，这个冬天都好；替他们许愿的时候，记得也给自己许个愿。';
  function applyGreeting(to, msg) {
    const line = $('toLine'); line.textContent = 'To ';
    const b = document.createElement('b'); b.textContent = to || '亲爱的你'; line.appendChild(b);
    const ln = $('letterName'), lm = $('letterMsg');
    if (ln) ln.textContent = to || '亲爱的你';
    if (lm) lm.textContent = msg || DEFAULT_MSG;
  }
  if (params.get('theme') != null && !isNaN(+params.get('theme'))) X.setPalette(+params.get('theme'));
  applyGreeting(params.get('to'), params.get('msg'));

  // ---------- 控制栏 ----------
  function renderSwatches() {
    const box = $('swatches'); box.innerHTML = '';
    X.palettes.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'sw' + (i === st.paletteIdx ? ' on' : '');
      b.style.background = p.sw; b.title = p.name; b.setAttribute('aria-label', '配色：' + p.name);
      b.onclick = () => { X.setPalette(i); toast('配色：' + p.name); };
      box.appendChild(b);
    });
  }
  renderSwatches();

  $('musicBtn').onclick = () => { toggleMusic(); toast(audio.on ? '八音盒已开启' : '八音盒已暂停'); };
  $('formBtn').onclick = () => X.cycleForm();
  $('fireBtn').onclick = () => { skyBurst(2); toast('烟花来啦'); };
  $('replayBtn').onclick = () => { introShown = false; X.replay(); toast('重新点亮星河'); };
  $('fsBtn').onclick = () => {
    const d = document.documentElement;
    if (!document.fullscreenElement) { (d.requestFullscreen || d.webkitRequestFullscreen || function () {}).call(d); }
    else { (document.exitFullscreen || document.webkitExitFullscreen || function () {}).call(document); }
  };

  // 送祝福面板
  const panel = $('panel');
  function openPanel() {
    $('nameInput').value = params.get('to') || '';
    $('msgInput').value = params.get('msg') || '';
    panel.classList.add('open');
    setTimeout(() => $('nameInput').focus(), 120);
  }
  $('shareBtn').onclick = () => { panel.classList.contains('open') ? panel.classList.remove('open') : openPanel(); };
  $('closeBtn').onclick = () => panel.classList.remove('open');
  $('saveBtn').onclick = async () => {
    const to = $('nameInput').value.trim(), msg = $('msgInput').value.trim();
    const u = new URL(location.href);
    u.search = '';
    if (to) u.searchParams.set('to', to);
    if (msg) u.searchParams.set('msg', msg);
    if (st.paletteIdx) u.searchParams.set('theme', st.paletteIdx);
    history.replaceState(null, '', u.toString());
    params.set('theme', st.paletteIdx);
    applyGreeting(to, msg);
    panel.classList.remove('open');
    skyBurst(2);
    let ok = false;
    try { await navigator.clipboard.writeText(u.toString()); ok = true; } catch (_) {}
    toast(ok ? '专属链接已复制，发给 TA 吧' : '专属链接已生成，复制地址栏即可分享');
  };
  // 键盘快捷键
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'f' || e.key === 'F') X.cycleForm();
    if (e.key === 'm' || e.key === 'M') toggleMusic();
    if (e.key === ' ') { e.preventDefault(); $('fireBtn').click(); }
  });

  buildBg(); buildStars(); buildSnow();
  document.addEventListener('visibilitychange', () => { if (document.hidden && audio.on) toggleMusic(false); });
})();
