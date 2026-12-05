/* A shifting data cloud behind a web of drifting points and proximity links. */
(function () {
  "use strict";

  const canvas = document.getElementById("heroSurf");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SLOW_DRIFT = 10;
  const FAST_DRIFT = 5;
  const FOLLOW_DELAY = 2.5;
  const FOLLOW_TIME = 0.45; // easing after the delay
  const CLOUD_COUNT = 640;
  const COUNT = 150;
  const LINK = 70;
  const SPEED = 8; // canvas pixels per second
  const FADE = 1.4;
  const cloud = Array.from({ length: CLOUD_COUNT }, (_, index) => {
    const radius = Math.sqrt((index + 0.5) / CLOUD_COUNT);
    const angle = index * 2.399963 + (Math.random() - 0.5) * 0.6;
    return {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      radius,
      size: 0.55 + Math.random() * 0.55,
      phase: Math.random() * 2 * Math.PI
    };
  });
  const nodes = [];
  const centroidHistory = [];
  let width, height, cloudColor, networkColor, cloudScale;
  let followX, followY;
  let elapsed = 0, previousFrame, raf, visible = true;

  function resetNode(node, age) {
    node.x = Math.random();
    node.y = Math.random();
    node.age = age;
    node.life = 14 + Math.random() * 14;
  }

  function advanceNetwork(dt) {
    const time = elapsed * 1000 * 0.6;
    for (const node of nodes) {
      node.age += dt;
      // Stagger replacements so the flow cannot collect points into lasting bands.
      if (node.age >= node.life) resetNode(node, 0);
      const angle = 1.4 * Math.sin(node.x * width * 0.004 + time * 0.0004)
        + Math.cos(node.y * height * 0.005 - time * 0.0003);
      node.x = (node.x + Math.cos(angle) * SPEED * dt / width + 1) % 1;
      node.y = (node.y + Math.sin(angle) * SPEED * dt / height + 1) % 1;
    }
  }

  function dot(x, y, radius, opacity) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  function cloudShift(seconds) {
    const leg = SLOW_DRIFT + FAST_DRIFT;
    const cycle = Math.max(0, seconds) % (2 * leg);
    const time = cycle % leg;
    const slow = time < SLOW_DRIFT;
    const t = slow ? time / SLOW_DRIFT : (time - SLOW_DRIFT) / FAST_DRIFT;
    const ease = t * t * (3 - 2 * t);
    // Both phases meet at the same speed, with gentle stops at each turnaround.
    const transitionSpeed = 0.036;
    const shift = slow
      ? 0.13 * ease + transitionSpeed * SLOW_DRIFT * t * t * (t - 1)
      : 0.13 + 0.87 * ease + transitionSpeed * FAST_DRIFT * t * (1 - t) ** 2;
    return cycle < leg ? shift : 1 - shift;
  }

  function draw(seconds, dt = 0) {
    ctx.clearRect(0, 0, width, height);
    const shift = cloudShift(seconds);
    const centerX = 0.34 + 0.32 * shift;
    const centerY = 0.52 - 0.06 * shift;

    let sumX = 0, sumY = 0;
    ctx.fillStyle = cloudColor;
    for (const point of cloud) {
      const x = centerX + point.x * (0.24 + 0.03 * shift)
        + 0.004 * Math.cos(seconds * 0.35 + point.phase);
      const y = centerY + (point.y + 0.24 * shift * point.x) * 0.31
        + 0.005 * Math.sin(seconds * 0.3 + point.phase);
      sumX += x;
      sumY += y;
      const opacity = 0.68 - 0.24 * point.radius - 0.11 * point.radius ** 2;
      dot(x * width, y * height, point.size * cloudScale, opacity);
    }

    const targetX = sumX / cloud.length, targetY = sumY / cloud.length;
    const follow = 1 - Math.exp(-dt / FOLLOW_TIME);
    if (!motion.matches && followX === undefined) {
      followX = targetX;
      followY = targetY;
      centroidHistory.length = 0;
      centroidHistory.push({ seconds, x: targetX, y: targetY });
    } else if (!motion.matches && dt > 0) {
      centroidHistory.push({ seconds, x: targetX, y: targetY });
      while (centroidHistory.length > 1 && centroidHistory[1].seconds <= seconds - FOLLOW_DELAY) {
        centroidHistory.shift();
      }
      const delayed = centroidHistory[0];
      followX += (delayed.x - followX) * follow;
      followY += (delayed.y - followY) * follow;
    }

    // The static frame uses its own position and leaves animated tracking intact.
    const renderFollowX = motion.matches ? targetX : followX;
    const renderFollowY = motion.matches ? targetY : followY;
    for (const node of nodes) {
      let x = (node.x + 0.7 * (renderFollowX - 0.5) + 1) % 1;
      let y = (node.y + 0.7 * (renderFollowY - 0.5) + 1) % 1;
      const offsetX = renderFollowX - x, offsetY = renderFollowY - y;
      node.affinity = Math.max(0, 1 - Math.hypot(offsetX, offsetY) / 0.36);
      x += 0.26 * node.affinity * offsetX;
      y += 0.26 * node.affinity * offsetY;
      const dx = 2 * x - 1, dy = 2 * y - 1;
      const edge = Math.max(0, 1 - Math.pow(dx * dx + dy * dy, 1.6));
      node.px = x * width;
      node.py = y * height;
      node.opacity = edge * Math.min(1, node.age / FADE, (node.life - node.age) / FADE);
    }
    ctx.strokeStyle = networkColor;
    ctx.lineWidth = 0.55;
    ctx.lineCap = "round";
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (a.opacity <= 0) continue;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        if (b.opacity <= 0) continue;
        const dx = a.px - b.px, dy = a.py - b.py;
        const distance = dx * dx + dy * dy;
        const affinity = Math.min(a.affinity, b.affinity);
        const reach = LINK * (1 + 0.2 * affinity);
        const linkSquared = reach * reach;
        if (distance >= linkSquared) continue;
        ctx.globalAlpha = (0.20 + 0.10 * affinity) * (1 - distance / linkSquared) * Math.min(a.opacity, b.opacity);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
    }
    ctx.fillStyle = networkColor;
    for (const node of nodes) {
      if (node.opacity > 0) dot(node.px, node.py, node.radius, (0.50 + 0.17 * node.affinity) * node.opacity);
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    cloudScale = window.innerWidth > 760 ? 1.1 : 1;
    const count = width && height ? Math.max(40, Math.round(COUNT * width * height / (520 * 433))) : 0;
    if (nodes.length > count) nodes.length = count;
    while (nodes.length < count) {
      const node = { radius: 0.75 + Math.random() * 0.95 };
      resetNode(node, FADE);
      nodes.push(node);
    }
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const styles = getComputedStyle(canvas);
    cloudColor = styles.getPropertyValue("--teal").trim();
    networkColor = styles.getPropertyValue("--accent-hover").trim();
    draw(motion.matches ? 12 : elapsed);
  }

  function frame(now) {
    let dt = 0;
    if (previousFrame !== undefined) {
      dt = Math.min((now - previousFrame) / 1000, 0.05);
      elapsed += dt;
      advanceNetwork(dt);
    }
    previousFrame = now;
    draw(elapsed, dt);
    raf = requestAnimationFrame(frame);
  }

  function updateMotion() {
    if (motion.matches || !visible) {
      cancelAnimationFrame(raf);
      raf = undefined;
      previousFrame = undefined;
      if (motion.matches) draw(12);
    } else if (raf === undefined) {
      draw(elapsed);
      raf = requestAnimationFrame(frame);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  motion.addEventListener("change", updateMotion);
  updateMotion();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(canvas);
  }
})();
