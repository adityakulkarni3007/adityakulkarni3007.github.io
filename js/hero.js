/* Hero visual: a flowing "river" of thin lines whose shape morphs between surfaces, each one the
   graph of an equation tied to one of the papers. The equation is lightly handwritten over the lines
   when its surface has formed, then fades as the next surface begins to form.
   Equation text lives in js/data.js (heroEquations); surface shapes live in SURFACES below. */
(function () {
  "use strict";
  const cv = document.getElementById("heroSurf");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- surfaces: z = f(x, y, t), roughly within [-0.7, 1.0] for x, y in [-1.25, 1.25] ----
  // Each surface also has one slow, meaningful parameter sweep (t = seconds):
  const br = (t, f) => 0.5 + 0.5 * Math.sin(t * f);
  const SURFACES = {
    // Gaussian low-pass H(f): sigma grows / shrinks (sharper <-> blurrier)
    gauss: (x, y, t) => 1.5 * Math.exp(-(1.6 + 2.4 * br(t, 0.5)) * (x * x + y * y)) - 0.45,
    // logistic response: steepness and decision direction drift slowly
    logistic: (x, y, t) => {
      const a = 0.55 + 0.45 * Math.sin(t * 0.3), k = 2.2 + 3.0 * br(t, 0.45);
      return 1.8 / (1 + Math.exp(-k * (Math.cos(a) * x + Math.sin(a) * y))) - 0.9;
    },
    // InfoNCE loss over (positive sim, negative sim): temperature tau sweeps (sharp <-> soft)
    nce: (x, y, t) => {
      const c = 1.4 + 2.6 * br(t, 0.45);
      return 0.5 * Math.log(1 + 3 * Math.exp(c * (y - x))) / c - 0.5;
    },
    // noised data density q(x_t): the two modes merge and separate as sqrt(abar_t) changes
    diffusion: (x, y, t) => {
      const m = 0.8 * br(t, 0.5) + 0.05, a = (x - m) * (x - m) + y * y, b = (x + m) * (x + m) + y * y;
      return (1.5 / (1 + Math.exp(-20 * m * m))) * (Math.exp(-5 * a) + Math.exp(-5 * b)) - 0.45;
    },
    // Amdahl-style speed-up S(p, s): a hockey-stick wall as the parallel fraction p -> 1
    amdahl: (x, y, t) => {
      const p = Math.min(1, Math.max(0, (x + 1.25) / 2.5)) * (0.9 + 0.08 * br(t, 0.4)), s = 1 + 24 * ((y + 1.25) / 2.5), S = 1 / ((1 - p) + p / s);
      return 0.1 * S - 0.5;
    }
  };  const D = window.SITE_DATA || {};
  const EQS = (D.heroEquations || []).filter((e) => SURFACES[e.id]);
  if (!EQS.length) return;

  const HOLD = 6500, MORPH = 3800, WRITE = 1900, ERASE = 800;
  const LINES = 40, CROSS = 22, PTS = 90, EXT = 1.25, RIPPLE = 0.2;
  let w = 0, h = 0, raf = 0, visible = true;
  const ease = (u) => u * u * (3 - 2 * u);
  // Per-surface camera: tilt (th), vertical exaggeration (zs) and base yaw. Blended while morphing.
  const CAMS = {
    gauss:     { th: 0.80, zs: 1.15, yaw: 0.35 },
    logistic:  { th: 0.50, zs: 1.25, yaw: -0.55 },
    nce:       { th: 0.52, zs: 1.20, yaw: 0.80 },
    diffusion: { th: 0.72, zs: 1.30, yaw: 0.25 },
    amdahl:    { th: 0.60, zs: 1.20, yaw: 0.55 }
  };
  const DEF_CAM = { th: 0.8, zs: 1.1, yaw: 0.4 };
  const cam = { cT: 1, sT: 0, zs: 1, yaw: 0 };
  function setCam(a, b, m) {
    const A = CAMS[a] || DEF_CAM, B = CAMS[b] || DEF_CAM, th = A.th + (B.th - A.th) * m;
    cam.cT = Math.cos(th); cam.sT = Math.sin(th); cam.zs = A.zs + (B.zs - A.zs) * m; cam.yaw = A.yaw + (B.yaw - A.yaw) * m;
  }

  function proj(x, y, z, ph) {
    const c = Math.cos(ph), s = Math.sin(ph), xr = x * c - y * s, yr = x * s + y * c;
    const k = Math.min(w / 3.8, h / 3.3);   // fits the whole rotated surface inside the canvas
    return [w / 2 + xr * k, h * 0.54 - (z * cam.zs * cam.cT + yr * cam.sT) * k];
  }
  const A0 = [150, 225, 214], A1 = [14, 98, 90];
  function col(z, a) {
    const u = Math.max(0, Math.min(1, (z + 1) / 2)), c = A0.map((v, i) => Math.round(v + (A1[i] - v) * u));
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }
  // river flow: every wave travels in +x with its own wavelength / speed
  const WAVES = [[1.7, 0.9, 0.55, 0.0], [2.6, -1.4, 0.8, 1.7], [3.9, 2.2, 1.15, 3.1], [5.8, -0.7, 1.6, 4.4], [8.3, 3.0, 2.1, 0.9]];
  let fromS = SURFACES[EQS[0].id], toS = fromS, mix = 1, fromK = EQS[0].id, toK = fromK;
  function height(x, y, t, ts) {
    const base = fromS(x, y, ts) * (1 - mix) + toS(x, y, ts) * mix;
    const meander = 0.7 * Math.sin(0.9 * y + 0.25 * t) + 0.4 * Math.sin(2.1 * y - 0.4 * t);
    let r = 0;
    for (let k = 0; k < WAVES.length; k++) {
      const wv = WAVES[k], amp = RIPPLE * 0.2 / (1 + k * 0.7) * (0.7 + 0.3 * Math.sin(0.6 * y + 0.2 * t + k));
      r += amp * Math.sin(wv[0] * (x - wv[2] * t * 0.55 + 0.12 * meander) + wv[1] * y + wv[3] + 0.5 * meander);
    }
    return Math.max(-1.3, Math.min(1.3, base + r));
  }

  function drawSurface(t, ts, ph) {
    ctx.lineWidth = 1; ctx.lineCap = "round";
    for (let dir = 0; dir < 2; dir++) {
      const n = dir ? CROSS : LINES, fa = dir ? 0.4 : 1;
      for (let i = 0; i < n; i++) {
        const c = -EXT + (2 * EXT * i) / (n - 1);
        let prev = null;
        for (let j = 0; j < PTS; j++) {
          const u = j / (PTS - 1), v = -EXT + 2 * EXT * u, x = dir ? c : v, y = dir ? v : c, z = height(x, y, t, ts), p = proj(x, y, z, ph);
          const env = Math.pow(Math.sin(Math.PI * u), 0.5);
          if (prev) {
            const streak = 0.65 + 0.35 * Math.sin(6 * x - 2.4 * t + 2.3 * y);
            ctx.strokeStyle = col(z, (0.3 + 0.6 * streak) * env * fa);
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
          }
          prev = p;
        }
      }
    }
  }
  // light "handwritten" equation: revealed left-to-right, with a soft white halo for legibility
  function drawEquation(eq, progress, alpha) {
    if (alpha <= 0 || progress <= 0) return;
    const x0 = 14, y0 = 30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.rect(0, 0, x0 + (w - x0) * progress, h); ctx.clip();
    ctx.font = "italic 17px Georgia, 'Times New Roman', serif";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.strokeText(eq.text, x0, y0);
    ctx.fillStyle = "rgba(17,17,17,0.78)";
    ctx.fillText(eq.text, x0, y0);
    ctx.font = "10.5px JetBrains Mono, monospace";
    ctx.lineWidth = 3; ctx.strokeText("— " + eq.ref, x0, y0 + 17);
    ctx.fillStyle = "rgba(30,140,128,0.95)"; ctx.fillText("— " + eq.ref, x0, y0 + 17);
    ctx.restore();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  const sway = (ts) => 0.2 * Math.sin(ts * 0.15);   // gentle sway around each surface's own best viewing yaw
  function render(t, ts, ph, eq, prog, alpha) { setCam(fromK, toK, mix); ctx.clearRect(0, 0, w, h); drawSurface(t, ts, ph + cam.yaw); drawEquation(eq, prog, alpha); }
  window.addEventListener("resize", () => { resize(); if (reduce) render(1, 2, 0, EQS[0], 1, 1); });
  if (reduce) { render(1, 2, 0, EQS[0], 1, 1); return; }

  let idx = 0, phase = "hold", tStart = performance.now(), t0 = tStart;
  function frame(now) {
    if (!visible) return;
    const el = now - tStart, eq = EQS[idx];
    let prog = 1, alpha = 1;
    if (phase === "hold") {
      mix = 1; prog = Math.min(1, el / WRITE);
      if (el > HOLD) { phase = "morph"; tStart = now; fromS = SURFACES[eq.id]; toS = SURFACES[EQS[(idx + 1) % EQS.length].id]; fromK = eq.id; toK = EQS[(idx + 1) % EQS.length].id; mix = 0; }
    } else {
      mix = ease(Math.min(1, el / MORPH));
      alpha = Math.max(0, 1 - el / ERASE);
      if (el >= MORPH) { idx = (idx + 1) % EQS.length; phase = "hold"; tStart = now; mix = 1; fromS = toS; fromK = toK; }
    }
    const ts = (now - t0) / 1000;
    render(ts * 0.25, ts, sway(ts), eq, phase === "hold" ? prog : 1, alpha);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => {
      const v = e[0].isIntersecting;
      if (v && !visible) { visible = true; raf = requestAnimationFrame(frame); }
      visible = v;
    }).observe(cv);
  }
})();
