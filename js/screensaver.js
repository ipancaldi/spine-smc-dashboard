/* Live panel screensaver — a browser simulation of smc_display's hyphal screensaver (remora_bins/smc_display/smc_genetic.cpp).

   What it models, and the constants it borrows from the C++:
   - The glass is 1424 × 280. The identity (address and link status) sits at the left; the net keeps clear of its ink.
   - 9–19 colonies (nuclei) germinate across the strip, keeping clear of the disguise mark centred at x = 1160.
   - Explorer tips wander with damped curvature, branch, and lay light that saturates (1 − e^(−a/150)).
   - Runners leave each colony for the mark; inside a slab they turn into fillers until the slab is 70 % lit.
   - The grow-in lasts 10 s. After it the net keeps evolving: its pace surges (26 s) and swells (71 s), new colonies
     germinate where the net has thinned, light outside the mark halves every 100 s and the mark every 240 s.
   - Each colony takes one colour from its position along a random direction. On the SMC that is the rear-LED rainbow;
     here the spectrum is BrandOS (Green → Purple → Magenta → Orange), or a single BrandOS accent, or white.

   Usage: const s = Screensaver.mount(container, { identity, status, palette, speed, onWake }); s.restart(); s.stop(); */

window.Screensaver = (function () {
  const W = 1424, H = 280;

  // smc_genetic.cpp constants (pixels, ticks, radians)
  const MK_H = 176, MCX = 1160, MCY = H / 2;
  const SECONDS = 10, TICKS = 420;
  const NUCLEI_MIN = 9, NUCLEI_MAX = 19, NUCLEI_JIT = 0.42, GERM_MIN = 1, GERM_MAX = 3;
  const MAX_TIPS = 300, MAX_GEN = 7;
  const CURV_JITTER = 0.006, CURV_DAMP = 0.92, CURV_MAX = 0.020, MAX_TURN = 0.05;
  const EXP = { step: 2.2, branch: 0.055, age: 260, noise: 0.18 };
  const LNK = { step: 3.0, branch: 0.005, age: 300, noise: 0.10, aim: 0.30 };
  const RUN = { step: 4.0, branch: 0.008, age: 320, noise: 0.12, aim: 0.45 };
  const FIL = { step: 1.25, branch: 0.110, age: 90, noise: 0.45 };
  const BRANCH_MIN = 0.35, BRANCH_MAX = 0.80;
  const ACC_K = 150, ACC_MAX = 4095;
  const DEP_TRUNK = 95, DEP_FALLOFF = 14, DEP_MIN = 26, DEP_JUNCTION = 220, DEP_SPORE = 520;
  const T_SEED_LAST = 0.24, T_SCHED = 0.27;
  const SCREENSAVER_MARK = 0.7;
  const EVOLVE_RATE = 18, PACE_LO = 0.12, SURGE_S = 26, SWELL_S = 71;
  const EVOLVE_TIPS = 70, GERM_GAP = 45, LINK_AFTER = 70, RUN_AFTER = 140;
  const DECAY_HALF_S = 100, MARK_HALF_S = 240, DIM_S = 900, DIM_DEPTH = 0.5;
  const CLEAR_MARGIN = 18;

  // BrandOS accents
  const BRAND = {
    green: [0x6B, 0xFF, 0xDC], purple: [0x82, 0x00, 0xE8], magenta: [0xFF, 0x6D, 0xF0],
    orange: [0xFF, 0x85, 0x59], yellow: [0xFE, 0xFF, 0x34], white: [0xF2, 0xF4, 0xF7],
  };
  const SPECTRUM = [BRAND.green, BRAND.purple, BRAND.magenta, BRAND.orange];

  // The official logomark (2023 logo pack), three chamfered slabs, in its own 150 × 141 units.
  const MARK_SLABS = [
    [[49.5, 30], [59.625, 36.7483], [59.625, 104.252], [49.5, 111]],
    [[79.875, 50.25], [79.875, 90.75], [69.75, 97.4983], [69.75, 43.5016]],
    [[100.125, 77.2483], [100.125, 63.7516], [90, 56.9983], [90, 84.0016]],
  ];

  function rng(seed) {
    let a = seed >>> 0;
    const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    next.f = (lo, hi) => lo + (hi - lo) * next();
    return next;
  }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function spectrumAt(u) {
    u = ((u % 1) + 1) % 1;
    const n = SPECTRUM.length, x = u * n, i = Math.floor(x);
    return mix(SPECTRUM[i % n], SPECTRUM[(i + 1) % n], x - i);
  }

  /* ── Simulation ─────────────────────────────────────────────────────── */
  function Sim(opts) {
    const R = rng(opts.seed);
    const accR = new Float32Array(W * H), accG = new Float32Array(W * H), accB = new Float32Array(W * H);
    const lum = new Float32Array(W * H);           // total light per pixel, for slab coverage and open ground
    const occ = new Uint16Array(Math.ceil(W / 4) * Math.ceil(H / 4));

    // Mark mask: 0 outside, 1..3 slab index
    const scale = MK_H / 81, ox = MCX - (49.5 + 50.625 / 2) * scale, oy = MCY - (30 + 81 / 2) * scale;
    const halo = new Uint8Array(W * H);
    const mask = new Uint8Array(W * H), slabPix = [0, 0, 0], slabLit = [0, 0, 0], slabCentre = [];
    {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true });
      MARK_SLABS.forEach((poly, i) => {
        g.clearRect(0, 0, W, H); g.beginPath();
        poly.forEach(([x, y], k) => g[k ? "lineTo" : "moveTo"](ox + x * scale, oy + y * scale)); g.closePath(); g.fill();
        const d0 = g.getImageData(0, 0, W, H).data;                 // a 7 px halo round each slab keeps the net off its edge
        g.lineWidth = 14; g.lineJoin = "round"; g.stroke();
        const dh = g.getImageData(0, 0, W, H).data;
        for (let p = 0; p < W * H; p++) if (dh[p * 4 + 3] > 127) halo[p] = 1;
        const d = d0; let sx = 0, sy = 0;
        for (let p = 0; p < W * H; p++) if (d[p * 4 + 3] > 127) { mask[p] = i + 1; slabPix[i]++; sx += p % W; sy += (p / W) | 0; }
        slabCentre[i] = [sx / slabPix[i], sy / slabPix[i]];
      });
    }
    const goal = slabPix.map(n => n * SCREENSAVER_MARK);
    const keep = (50.625 * scale) / 2 + 20;

    // Identity clearance: rectangles around the identity's ink, grown by CLEAR_MARGIN, with a wobble.
    const clear = new Uint8Array(W * H);
    (opts.ink || []).forEach(([x0, y0, x1, y1]) => {
      for (let y = Math.max(0, y0 - CLEAR_MARGIN - 10); y < Math.min(H, y1 + CLEAR_MARGIN + 10); y++)
        for (let x = Math.max(0, x0 - CLEAR_MARGIN - 10); x < Math.min(W, x1 + CLEAR_MARGIN + 10); x++) {
          const wob = 10 * Math.sin(x / 40 + y / 31) * Math.cos(y / 40 - x / 53);
          const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1);
          if (Math.hypot(dx, dy) < CLEAR_MARGIN + wob) clear[y * W + x] = 1;
        }
    });

    const nuclei = [], tips = [];
    const dirA = R() * Math.PI * 2, dirX = Math.cos(dirA), dirY = Math.sin(dirA), phase = R();
    const colourAt = (x, y) => {
      // The strip is 5:1, so the projection is stretched to carry the whole spectrum across it, as the LED rainbow does.
      if (opts.palette === "spectrum") return spectrumAt(phase + 1.6 * ((x / W - 0.5) * dirX + (y / H - 0.5) * dirY * 0.6));
      return BRAND[opts.palette] || BRAND.white;
    };
    const free = (x, y) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && !clear[(y | 0) * W + (x | 0)];

    // Deposits light with a bilinear splat; light inside the mark counts toward that slab's coverage.
    function splat(x, y, amount, rgb) {
      const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy;
      const w = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
      const p = [iy * W + ix, iy * W + ix + 1, (iy + 1) * W + ix, (iy + 1) * W + ix + 1];
      for (let k = 0; k < 4; k++) {
        const q = p[k]; if (q < 0 || q >= W * H) continue;
        const a = amount * w[k];
        accR[q] += a * rgb[0] / 255; accG[q] += a * rgb[1] / 255; accB[q] += a * rgb[2] / 255;
        const before = lum[q]; lum[q] += a;
        const s = mask[q];
        if (s && before < 60 && lum[q] >= 60) slabLit[s - 1]++;
      }
      occ[((y / 4) | 0) * Math.ceil(W / 4) + ((x / 4) | 0)]++;
    }
    function segment(x0, y0, x1, y1, amount, rgb) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let i = 1; i <= n; i++) splat(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, amount, rgb);
    }

    function nucleus(x, y, born) {
      const n = { x, y, born, rgb: colourAt(x, y), germ: GERM_MIN + ((R() * (GERM_MAX - GERM_MIN + 1)) | 0), linked: false, ran: false, id: nuclei.length };
      nuclei.push(n); return n;
    }
    function tip(n, kind, x, y, a, gen = 0, extra = {}) {
      if (tips.length >= MAX_TIPS && kind === "exp") return;
      const P = { exp: EXP, lnk: LNK, run: RUN, fil: FIL }[kind];
      tips.push(Object.assign({ n, kind, x, y, a, gen, curv: 0, age: 0, max: P.age * R.f(0.85, 1.25), P }, extra));
    }
    function germinate(n) {
      splat(n.x, n.y, DEP_SPORE, n.rgb);
      for (let i = 0; i < n.germ; i++) tip(n, "exp", n.x, n.y, R() * Math.PI * 2);
    }

    // Seed colonies in bands across the strip, left and right of the mark.
    const nN = NUCLEI_MIN + ((R() * (NUCLEI_MAX - NUCLEI_MIN + 1)) | 0);
    const edge = 24, lw = (MCX - keep) - edge, rw = (W - 24) - (MCX + keep), band = (lw + rw) / nN;
    for (let i = 0; i < nN; i++) {
      let u = band * (i + 0.5) + band * R.f(-NUCLEI_JIT, NUCLEI_JIT);
      let x = u < lw ? edge + u : MCX + keep + (u - lw), y = R.f(28, H - 28);
      for (let t = 0; t < 12 && !free(x, y); t++) y = R.f(28, H - 28);
      nucleus(x, y, Math.floor(R() * T_SEED_LAST * TICKS));
    }

    let tick = 0, evolving = false, clock = 0, lastGerm = 0, growEnd = 1e9;
    const slabRgb = [null, null, null];
    let runCount = 0;

    function steer(t, target, w) {
      const want = Math.atan2(target[1] - t.y, target[0] - t.x);
      let d = want - t.a; d = Math.atan2(Math.sin(d), Math.cos(d));
      t.a += Math.max(-MAX_TURN * 3, Math.min(MAX_TURN * 3, d * w));
    }

    function stepTip(t, i) {
      const P = t.P;
      const cmax = t.kind === "exp" ? CURV_MAX * 1.8 : CURV_MAX;     // explorers sweep wider arcs on the short glass
      t.curv = Math.max(-cmax, Math.min(cmax, (t.curv + R.f(-CURV_JITTER, CURV_JITTER) * (1 + P.noise * 6)) * CURV_DAMP));
      t.a += t.curv + R.f(-1, 1) * P.noise * 0.025;
      if (t.kind === "exp") {                                         // outward from its colony
        const away = Math.atan2(t.y - t.n.y, t.x - t.n.x);
        let d = away - t.a; d = Math.atan2(Math.sin(d), Math.cos(d)); t.a += d * 0.01;
      }
      if (t.kind === "lnk" && t.to) steer(t, [t.to.x, t.to.y], P.aim * 0.15);
      if (t.kind === "run") steer(t, slabCentre[t.slab], P.aim * 0.15);

      let nx = t.x + Math.cos(t.a) * P.step, ny = t.y + Math.sin(t.a) * P.step;
      if (t.kind === "fil") {                                         // fillers stay inside their slab
        if (mask[(ny | 0) * W + (nx | 0)] !== t.slab + 1) { t.a += Math.PI * R.f(0.6, 1.4); return true; }
      } else if (!free(nx, ny) || ((t.kind === "exp" || t.kind === "lnk") && halo[(ny | 0) * W + (nx | 0)])) {
        t.a += (R() < 0.5 ? -1 : 1) * R.f(0.4, 1.2);
        nx = t.x + Math.cos(t.a) * P.step; ny = t.y + Math.sin(t.a) * P.step;
        if (!free(nx, ny)) return false;
      }
      const amount = Math.max(DEP_MIN, DEP_TRUNK - DEP_FALLOFF * t.gen) * (t.kind === "fil" ? 0.9 : 1);
      const rgb = t.kind === "fil" ? slabRgb[t.slab] : t.n.rgb;
      const inMark = t.kind === "run" && mask[(ny | 0) * W + (nx | 0)];
      if (!inMark) segment(t.x, t.y, nx, ny, amount * (t.kind === "fil" ? 0.5 : 0.45), rgb);
      t.x = nx; t.y = ny; t.age++;

      if (t.kind === "run") {
        const s = mask[(ny | 0) * W + (nx | 0)];
        if (s === t.slab + 1) {                                       // arrived at its own slab: fill it while it is short
          if (!slabRgb[t.slab]) slabRgb[t.slab] = t.n.rgb;
          if (slabLit[t.slab] < goal[t.slab]) for (let k = 0; k < 3; k++) tip(t.n, "fil", nx, ny, R() * Math.PI * 2, 2, { slab: t.slab });
          return false;
        }
      }
      if (t.kind === "lnk" && t.to && Math.hypot(t.to.x - nx, t.to.y - ny) < 10) { splat(nx, ny, DEP_JUNCTION, rgb); return false; }
      if (t.kind === "fil" && slabLit[t.slab] >= goal[t.slab]) return false;

      const canBranch = t.kind === "fil" || (evolving ? t.n.born > growEnd : tick < TICKS * 0.78);
      if (canBranch && t.gen < MAX_GEN && R() < P.branch * (1 - t.gen / (MAX_GEN + 1)) && (tips.length < MAX_TIPS || t.kind === "fil")) {
        const b = R.f(BRANCH_MIN, BRANCH_MAX) * (R() < 0.5 ? -1 : 1);
        splat(nx, ny, DEP_JUNCTION * 0.35, rgb);
        tip(t.n, t.kind === "fil" ? "fil" : "exp", nx, ny, t.a + b, t.gen + 1, t.kind === "fil" ? { slab: t.slab } : {});
      }
      if (t.kind === "exp" && R() < 0.0025) return false;           // attrition
      return t.age < t.max;
    }

    function schedule(n) {                                          // links to the nearest colony, runners to the mark
      let best = null, bd = 1e9;
      for (const m of nuclei) if (m !== n) { const d = Math.hypot(m.x - n.x, m.y - n.y); if (d < bd) { bd = d; best = m; } }
      if (best && !n.linked) { tip(n, "lnk", n.x, n.y, Math.atan2(best.y - n.y, best.x - n.x), 1, { to: best }); n.linked = true; }
    }
    function runners(n) {
      if (n.ran) return; n.ran = true;
      const k = 1 + ((R() * 2) | 0);
      for (let i = 0; i < k; i++) {
        // Round-robin over the slabs during the grow-in, so every slab gets runners; later, the least-formed first.
        const s = evolving ? [0, 1, 2].sort((a, b) => slabLit[a] / goal[a] - slabLit[b] / goal[b])[0] : (runCount++) % 3;
        tip(n, "run", n.x, n.y, Math.atan2(slabCentre[s][1] - n.y, slabCentre[s][0] - n.x) + R.f(-0.6, 0.6), 1, { slab: s });
      }
    }

    function doTick() {
      tick++;
      for (const n of nuclei) {
        if (tick === n.born + 1) germinate(n);
        const age = tick - n.born;
        if (!evolving) {
          if (tick === Math.floor(TICKS * T_SCHED) + (n.id % 9) * 4) { schedule(n); runners(n); }
        } else {
          if (age === LINK_AFTER) schedule(n);
          if (age === RUN_AFTER) runners(n);
        }
      }
      for (let i = tips.length - 1; i >= 0; i--) if (!stepTip(tips[i], i)) tips.splice(i, 1);

      if (evolving && tips.length < EVOLVE_TIPS && tick - lastGerm > GERM_GAP) {     // a spore lands on open ground
        let best = null, bv = 1e9;
        for (let k = 0; k < 8; k++) {
          const x = R.f(24, W - 24), y = R.f(24, H - 24);
          if (!free(x, y) || Math.abs(x - MCX) < keep + 10) continue;
          const v = occ[((y / 4) | 0) * Math.ceil(W / 4) + ((x / 4) | 0)] + lum[(y | 0) * W + (x | 0)];
          if (v < bv) { bv = v; best = [x, y]; }
        }
        if (best) { nucleus(best[0], best[1], tick); lastGerm = tick; if (nuclei.length > 255) nuclei.shift(); }
      }
    }

    function decay(dt) {
      const k = Math.pow(0.5, dt / DECAY_HALF_S), km = Math.pow(0.5, dt / MARK_HALF_S);
      for (let p = 0; p < W * H; p++) {
        if (lum[p] < 0.5) continue;
        const s = mask[p], f = s ? km : k;
        const before = lum[p];
        accR[p] *= f; accG[p] *= f; accB[p] *= f; lum[p] *= f;
        if (s && before >= 60 && lum[p] < 60) slabLit[s - 1]--;     // runners regrow it
      }
      for (let i = 0; i < occ.length; i++) occ[i] = occ[i] * k;
    }

    // Grow-in: 10 s eased onto the tick clock; then the evolving net.
    let seconds = 0;
    function advance(dt) {
      seconds += dt;
      if (seconds <= SECONDS) {
        const u = Math.min(1, seconds / SECONDS), e = 0.025 + 0.975 * u * u * (3 - 2 * u);
        const target = Math.floor(e * TICKS * 0.86);
        while (tick < target) doTick();
      } else {
        if (!evolving) {                                              // the grow-in's explorers settle, as T_GROW_END
          evolving = true; clock = tick; growEnd = tick;
          for (let i = tips.length - 1; i >= 0; i--) if (tips[i].kind === "exp") tips.splice(i, 1);
        }
        const s = seconds - SECONDS;
        const surge = 0.5 - 0.5 * Math.cos(s * 2 * Math.PI / SURGE_S);
        const swell = 0.6 + 0.4 * Math.sin(s * 2 * Math.PI / SWELL_S);
        clock += Math.min(4, dt * EVOLVE_RATE * (PACE_LO + (1 - PACE_LO) * surge * surge * swell));
        while (tick < clock) doTick();
        decay(dt);
      }
    }
    const dim = () => 1 - DIM_DEPTH * (0.5 - 0.5 * Math.cos(seconds * 2 * Math.PI / DIM_S));

    return { advance, accR, accG, accB, dim, get seconds() { return seconds; }, get tips() { return tips.length; },
             get colonies() { return nuclei.length; }, get coverage() { return slabLit.map((v, i) => v / slabPix[i]); }, mask };
  }

  /* ── Renderer ───────────────────────────────────────────────────────── */
  const LUT = new Uint8Array(ACC_MAX + 1);
  for (let a = 0; a <= ACC_MAX; a++) LUT[a] = Math.round(255 * (1 - Math.exp(-a / ACC_K)));

  function mount(host, o = {}) {
    const opts = Object.assign({ palette: "spectrum", speed: 1, seed: (Math.random() * 2 ** 32) >>> 0,
      identity: "10.105.1.3", status: [["BMC", "lost", "bad"], ["d3", "host unknown", "off"]], glow: true }, o);

    host.innerHTML = "";
    const view = document.createElement("canvas");
    view.className = "saver-canvas";
    view.style.cssText = "display:block;width:100%;height:100%;cursor:pointer";
    host.appendChild(view);
    const off = document.createElement("canvas"); off.width = W; off.height = H;
    const og = off.getContext("2d");
    const img = og.createImageData(W, H);
    const ctx = view.getContext("2d");

    // Identity layout on the glass (native px) and the ink rectangles the net keeps clear of.
    const ID = { x: 100, base: 166, size: 124, line: 22, l1: 200, l2: 226 };
    function inkRects() {
      const m = document.createElement("canvas").getContext("2d");
      m.font = `200 ${ID.size}px Inter, sans-serif`;
      const w1 = m.measureText(opts.identity).width;
      m.font = `400 ${ID.line}px Inter, sans-serif`;
      const w2 = Math.max(...opts.status.map(([a, b]) => m.measureText(a + "  " + b).width)) + 22;
      return [[ID.x - 4, ID.base - ID.size * 0.74, ID.x + w1, ID.base + 6], [ID.x, ID.l1 - 18, ID.x + w2, ID.l2 + 8]];
    }

    let sim, raf, last = 0, running = false;
    function restart(seed) {
      opts.seed = seed != null ? seed : (Math.random() * 2 ** 32) >>> 0;
      sim = Sim({ seed: opts.seed, palette: opts.palette, ink: inkRects() });
      last = 0; if (!running) { running = true; raf = requestAnimationFrame(frame); }
    }

    function size() {
      const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      view.width = Math.max(1, Math.round(r.width * dpr)); view.height = Math.max(1, Math.round(r.width * H / W * dpr));
    }
    const ro = new ResizeObserver(size); ro.observe(host); size();

    function frame(now) {
      if (!running) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      sim.advance(dt * opts.speed);

      // Light → pixels: saturate each channel, apply the slow dim.
      const d = img.data, dim = sim.dim();
      for (let p = 0, q = 0; p < W * H; p++, q += 4) {
        d[q]     = LUT[Math.min(ACC_MAX, sim.accR[p] * dim | 0)];
        d[q + 1] = LUT[Math.min(ACC_MAX, sim.accG[p] * dim | 0)];
        d[q + 2] = LUT[Math.min(ACC_MAX, sim.accB[p] * dim | 0)];
        d[q + 3] = 255;
      }
      og.putImageData(img, 0, 0);

      const s = view.width / W;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, view.width, view.height);
      ctx.imageSmoothingEnabled = true;
      if (opts.glow && "filter" in ctx) {                       // the halo under the net, as the LCD's soft spill
        ctx.globalAlpha = 0.55; ctx.filter = `blur(${6 * s}px)`; ctx.drawImage(off, 0, 0, view.width, view.height);
        ctx.filter = "none"; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "lighter";
      }
      ctx.drawImage(off, 0, 0, view.width, view.height);
      ctx.globalCompositeOperation = "source-over";

      // Identity, drawn over the net in the LCD's dark ink.
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.fillStyle = "#F2F4F7"; ctx.textBaseline = "alphabetic";
      ctx.font = `200 ${ID.size}px Inter, sans-serif`;
      ctx.fillText(opts.identity, ID.x, ID.base);
      ctx.font = `400 ${ID.line}px Inter, sans-serif`;
      opts.status.forEach(([name, detail, tone], i) => {
        const y = i ? ID.l2 : ID.l1;
        ctx.beginPath(); ctx.arc(ID.x + 6, y - 7, 4, 0, Math.PI * 2);
        if (tone === "off") { ctx.strokeStyle = "#667085"; ctx.lineWidth = 1.5; ctx.stroke(); }
        else { ctx.fillStyle = tone === "bad" ? "#FF8559" : tone === "warn" ? "#FEFF34" : "#6BFFDC"; ctx.fill(); }
        ctx.fillStyle = "#98A2B3"; ctx.fillText(name, ID.x + 20, y);
        const w = ctx.measureText(name + " ").width;
        ctx.fillStyle = "#667085"; ctx.fillText(detail, ID.x + 20 + w + 4, y);
      });

      if (opts.onFrame) opts.onFrame(sim);
      raf = requestAnimationFrame(frame);
    }

    view.addEventListener("pointerdown", () => opts.onWake && opts.onWake());

    function stop() { running = false; cancelAnimationFrame(raf); ro.disconnect(); }
    function set(k, v) { opts[k] = v; if (k === "palette") restart(opts.seed); }

    // The canvas draws text only in fonts already loaded, so wait for Inter in both weights it uses before the first frame.
    const fontsReady = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load(`200 ${ID.size}px Inter`, opts.identity), document.fonts.load(`400 ${ID.line}px Inter`, "BMC d3 lost")])
      : Promise.resolve();
    fontsReady.then(() => restart(opts.seed));
    return { restart, stop, set, get sim() { return sim; }, opts };
  }

  return { mount, W, H, BRAND };
})();
