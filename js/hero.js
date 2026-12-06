/* A sketched workstation projects shifted data and the network that follows it. */
(function () {
  "use strict";

  const canvas = document.getElementById("heroSurf");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const art = canvas.parentElement.querySelector("img");
  let displayWidth, displayHeight, panelScale, panelLeft, panelTop;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 760px)");
  const SLOW_DRIFT = 10;
  const FAST_DRIFT = 5;
  const FOLLOW_DELAY = 2.5;
  const FOLLOW_TIME = 0.45; // easing after the delay
  const INITIALIZATION_START = 0.65, LEARNING_START = 1.15, LEARNING_END = 3.45;
  const INITIAL_CENTER_X = 0.34, INITIAL_CENTER_Y = 0.52;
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
      if (node.training) {
        const { fromX, fromY, toX, toY, delay } = node.training;
        const amount = ease((elapsed - LEARNING_START - delay) / (LEARNING_END - LEARNING_START - delay));
        node.x = fromX + (toX - fromX) * amount;
        node.y = fromY + (toY - fromY) * amount;
        if (amount === 1) node.training = undefined;
        continue;
      }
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

  function ease(progress) {
    const t = Math.max(0, Math.min(1, progress));
    return t * t * (3 - 2 * t);
  }

  function initialWeight(a, b) {
    let seed = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263);
    seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
    return ((seed ^ (seed >>> 16)) >>> 0) / 4294967296;
  }

  function draw(seconds, dt = 0) {
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    const learning = !motion.matches && seconds < LEARNING_END;
    const initialization = learning ? ease((seconds - INITIALIZATION_START) / (LEARNING_START - INITIALIZATION_START)) : 0;
    const progress = (seconds - LEARNING_START) / (LEARNING_END - LEARNING_START);
    const shift = cloudShift(motion.matches ? seconds : seconds - LEARNING_END);
    const centerX = INITIAL_CENTER_X + 0.32 * shift;
    const centerY = INITIAL_CENTER_Y - 0.06 * shift;
    const narrow = mobile.matches;
    const artWidth = displayWidth * (narrow ? .48 : .38);
    const artX = displayWidth * .035, artY = displayHeight * (narrow ? .62 : .64);
    if (art.naturalWidth) ctx.drawImage(art, artX, artY, artWidth, artWidth*art.naturalHeight/art.naturalWidth);
    const originX=artX+artWidth*.868, originY=artY+artWidth*.269;
    const glowX=panelLeft+centerX*width*panelScale, glowY=panelTop+centerY*height*panelScale;
    const beam=ctx.createLinearGradient(originX,originY,glowX,glowY);
    beam.addColorStop(0,"rgba(48,201,173,.17)");
    beam.addColorStop(1,"rgba(48,201,173,0)");
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(originX-5,originY);
    ctx.lineTo(glowX-47*panelScale,glowY+16);
    ctx.lineTo(glowX+47*panelScale,glowY+16);
    ctx.lineTo(originX+5,originY);ctx.fill();
    const radius=132*panelScale;
    const halo=ctx.createRadialGradient(glowX,glowY,0,glowX,glowY,radius);
    halo.addColorStop(0,"rgba(95,209,185,.12)");
    halo.addColorStop(1,"rgba(95,209,185,0)");
    ctx.fillStyle=halo;ctx.fillRect(glowX-radius,glowY-radius,2*radius,2*radius);
    ctx.fillStyle="rgba(19,132,111,.57)";
    ctx.beginPath();ctx.arc(originX,originY,1.4,0,2*Math.PI);ctx.fill();
    ctx.save();
    ctx.translate(panelLeft,panelTop);
    ctx.scale(panelScale,panelScale);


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
      const staticTarget = motion.matches ? node.training : undefined;
      let x = ((staticTarget?.toX ?? node.x) + 0.7 * (renderFollowX - 0.5) + 1) % 1;
      let y = ((staticTarget?.toY ?? node.y) + 0.7 * (renderFollowY - 0.5) + 1) % 1;
      const offsetX = renderFollowX - x, offsetY = renderFollowY - y;
      node.affinity = Math.max(0, 1 - Math.hypot(offsetX, offsetY) / 0.36);
      x += 0.26 * node.affinity * offsetX;
      y += 0.26 * node.affinity * offsetY;
      // Connections near the initial data cloud strengthen first.
      node.learned = 1;
      if (learning) {
        const distance = Math.hypot((x - targetX) / 0.24, (y - targetY) / 0.31);
        const delay = 0.46 * Math.min(1, distance);
        node.learned = ease((progress - delay) / (1 - delay));
      }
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
      if (a.opacity <= 0 || (a.learned <= 0 && initialization === 0)) continue;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        if (b.opacity <= 0 || (b.learned <= 0 && initialization === 0)) continue;
        const dx = a.px - b.px, dy = a.py - b.py;
        const distance = dx * dx + dy * dy;
        const affinity = Math.min(a.affinity, b.affinity);
        const reach = LINK * (1 + 0.2 * affinity);
        const linkSquared = reach * reach;
        if (distance >= linkSquared * (learning ? 2.25 : 1)) continue;
        const weight = Math.min(a.learned, b.learned);
        const learnedStrength = (0.21 + 0.17 * affinity) * Math.max(0, 1 - distance / linkSquared);
        let strength = learnedStrength * weight;
        if (learning && weight < 1) {
          const seed = initialWeight(i, j);
          const initialReach = reach * (1.12 + 0.37 * seed);
          const seedStrength = seed > 0.70 ? 0.35 * Math.sqrt((seed - 0.70) / 0.30) : 0.018 * seed;
          // A few arbitrary long links disappear as the weights settle around the data.
          strength += seedStrength * Math.max(0, 1 - distance / (initialReach * initialReach)) * initialization * (1 - weight);
          ctx.lineWidth = 0.55 * weight + (0.31 + 0.60 * seed) * (1 - weight);
        } else if (learning) {
          ctx.lineWidth = 0.55;
        }
        const opacity = strength * Math.min(a.opacity, b.opacity);
        if (opacity <= 0 || (learning && opacity < 0.003)) continue;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
    }
    ctx.fillStyle = networkColor;
    for (const node of nodes) {
      const presence = Math.max(node.learned, initialization * 0.56);
      if (node.opacity > 0 && presence > 0) {
        dot(node.px, node.py, node.radius * 1.12, (0.53 + 0.18 * node.affinity) * node.opacity * presence);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    displayWidth = canvas.clientWidth;
    displayHeight = canvas.clientHeight;
    if (!displayWidth || !displayHeight) return;
    width=520;
    height=433;
    const narrow=mobile.matches;
    panelScale=Math.min(displayWidth*(narrow?.94:.78)/width,displayHeight*.84/height);
    panelLeft=(displayWidth-width*panelScale)*(narrow?.61:.88);
    panelTop=displayHeight*.015;
    cloudScale = 1.1;
    const count = width && height ? Math.max(40, Math.round(COUNT * width * height / (520 * 433))) : 0;
    if (nodes.length > count) nodes.length = count;
    while (nodes.length < count) {
      const node = { radius: 0.75 + Math.random() * 0.95 };
      resetNode(node, FADE);
      if (nodes.length % 3 !== 0 && elapsed < LEARNING_START) {
        const sample = cloud[nodes.length * 37 % cloud.length];
        // Seed a loose fit to the data and leave some nodes outside it for context.
        // Targets are in model space, before the display offsets the network toward the cloud.
        const x = INITIAL_CENTER_X + sample.x * 0.22 - 0.7 * (INITIAL_CENTER_X - 0.5);
        const y = INITIAL_CENTER_Y + sample.y * 0.28 - 0.7 * (INITIAL_CENTER_Y - 0.5);
        node.training = {
          fromX: node.x, fromY: node.y,
          toX: node.x + 0.83 * (x - node.x),
          toY: node.y + 0.83 * (y - node.y),
          delay: 0.46 * Math.min(1, Math.hypot(x - node.x, y - node.y))
        };
      }
      nodes.push(node);
    }
    canvas.width = Math.round(displayWidth * dpr);
    canvas.height = Math.round(displayHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const styles = getComputedStyle(canvas);
    cloudColor = styles.getPropertyValue("--teal").trim();
    networkColor = styles.getPropertyValue("--hero-network-ink").trim();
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
    if (motion.matches || !visible || document.hidden || !displayWidth || !displayHeight) {
      cancelAnimationFrame(raf);
      raf = undefined;
      previousFrame = undefined;
      if (motion.matches && displayWidth && displayHeight) draw(12);
    } else if (raf === undefined) {
      draw(elapsed);
      raf = requestAnimationFrame(frame);
    }
  }

  art.addEventListener("load",()=>{if(displayWidth)draw(motion.matches ? 12 : elapsed);});
  resize();
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  motion.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  updateMotion();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(canvas);
  }
})();
