/* Rotating 3D Multi-Organ Anatomical Reconstruction (Chest -> Heart -> Hand)
   woven from accumulated fine 3D graph lines, with smooth camera-locked 3D zoom transitions
   into a single graph edge and back out to reveal each next scan without captions. */
(function () {
  "use strict";

  const canvas = document.getElementById("heroSurf");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const slot = document.getElementById("heroSlot");

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const INK_DEEP = "#0B3D38";
  const INK_MID = "#105850";

  const CYCLE_DUR = 12.65;

  function smootherstep(t) {
    const c = t < 0 ? 0 : t > 1 ? 1 : t;
    return c * c * c * (c * (c * 6 - 15) + 10);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(i, t) {
    let n = Math.imul(i + 1, 374761393) ^ Math.imul(t + 1, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function gaussian(rng) {
    let u = 0, v = 0;
    while (!u) u = rng();
    while (!v) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function thoraxHalfSize(y) {
    const u = clamp((y + 0.62) / 1.12, 0, 1);
    const rx = 0.25 + 0.34 * Math.pow(Math.sin(lerp(0.24, Math.PI * 0.80, u)), 0.85);
    const rz = 0.17 + 0.14 * Math.sin(lerp(0.20, Math.PI * 0.85, u));
    return [rx, rz];
  }

  function createOrganBuilder(rng) {
    const anatNodes = [];
    const anatEdges = [];
    const anchors = [];
    const edgeSeen = new Set();

    function addAnatNode(x, y, z, region, weight, size) {
      const idx = anatNodes.length;
      anatNodes.push({
        x, y, z,
        region,
        weight: weight || 0.7,
        size: size || 0.65,
        phase: rng() * Math.PI * 2
      });
      return idx;
    }

    function addAnatEdge(a, b, region, strength) {
      if (a === b || a < 0 || b < 0) return;
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = lo * 4096 + hi;
      if (edgeSeen.has(key)) return;
      edgeSeen.add(key);
      anatEdges.push({ a: lo, b: hi, region, strength: strength || 0.7 });
    }

    function pushAnchor(p, force) {
      if (anchors.length < 90 && (force || rng() < 0.35)) {
        anchors.push({
          x: p[0], y: p[1], z: p[2],
          size: 1.2 + rng() * 0.5,
          phase: rng() * Math.PI * 2
        });
      }
    }

    function fillAnchorsFromNodes(preferredRegions) {
      const pool = [];
      for (let i = 0; i < anatNodes.length; i++) {
        const nd = anatNodes[i];
        if (!preferredRegions || preferredRegions.indexOf(nd.region) !== -1) pool.push(nd);
      }
      let guard = 0;
      while (anchors.length < 90 && pool.length > 0 && guard < 600) {
        guard++;
        const nd = pool[Math.floor(rng() * pool.length)];
        anchors.push({
          x: nd.x, y: nd.y, z: nd.z,
          size: 1.15 + rng() * 0.5,
          phase: rng() * Math.PI * 2
        });
      }
    }

    function connectKNN(indicesA, indicesB, maxDeg, maxDist, region, strengthFn) {
      for (let i = 0; i < indicesA.length; i++) {
        const aIdx = indicesA[i];
        const a = anatNodes[aIdx];
        const cands = [];
        for (let j = 0; j < indicesB.length; j++) {
          const bIdx = indicesB[j];
          if (aIdx === bIdx) continue;
          const b = anatNodes[bIdx];
          const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          if (d < maxDist) cands.push([d, bIdx]);
        }
        cands.sort((p, q) => p[0] - q[0]);
        for (let k = 0; k < Math.min(maxDeg, cands.length); k++) {
          addAnatEdge(aIdx, cands[k][1], region, strengthFn(cands[k][0]));
        }
      }
    }

    function buildFacets(maxFacets) {
      const anatFacets = [];
      const adj = Array.from({ length: anatNodes.length }, () => []);
      for (let e = 0; e < anatEdges.length; e++) {
        const edge = anatEdges[e];
        if (edge.region !== "bone" && edge.region !== "heart") continue;
        adj[edge.a].push(edge.b);
        adj[edge.b].push(edge.a);
      }
      for (let i = 0; i < anatNodes.length && anatFacets.length < maxFacets; i++) {
        const nbrs = adj[i];
        if (nbrs.length < 2) continue;
        for (let a = 0; a < nbrs.length && anatFacets.length < maxFacets; a++) {
          const j = nbrs[a];
          if (j <= i) continue;
          for (let b = a + 1; b < nbrs.length && anatFacets.length < maxFacets; b++) {
            const k = nbrs[b];
            if (k <= j || adj[j].indexOf(k) === -1) continue;
            anatFacets.push([i, j, k, anatNodes[i].region === "heart" ? 1 : 0]);
          }
        }
      }
      return anatFacets;
    }

    function selectHeroEdge(prefZMin, prefYMax, minLen, maxLen) {
      let bestIdx = 0;
      let bestScore = -1e9;
      for (let e = 0; e < anatEdges.length; e++) {
        const edge = anatEdges[e];
        if (edge.region !== "bone") continue;
        const a = anatNodes[edge.a], b = anatNodes[edge.b];
        const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
        const len = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5, mz = (a.z + b.z) * 0.5;
        if (len < minLen || len > maxLen) continue;
        const gentleTilt = dy < dx * 1.1 ? 1.2 : 0;
        const score = mz * 2.5 - Math.abs(my) * 1.4 - Math.abs(mx) * 0.6 + edge.strength * 0.5
          + (mz > prefZMin ? 1.5 : 0) + (Math.abs(my) < prefYMax ? 1.0 : 0) + gentleTilt;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = e;
        }
      }
      return bestIdx;
    }

    function buildHeroNeighbors(heroIdx) {
      const hero = anatEdges[heroIdx];
      if (!hero) return [];
      const out = [];
      for (let e = 0; e < anatEdges.length && out.length < 14; e++) {
        if (e === heroIdx) continue;
        const edge = anatEdges[e];
        if (edge.a === hero.a || edge.b === hero.a || edge.a === hero.b || edge.b === hero.b) {
          out.push(e);
        }
      }
      return out;
    }

    return { anatNodes, anatEdges, anchors, addAnatNode, addAnatEdge, pushAnchor, fillAnchorsFromNodes, connectKNN, buildFacets, selectHeroEdge, buildHeroNeighbors };
  }

  // ---- ORGAN 0: THORACIC CHEST ----
  function buildChest(rng) {
    const ob = createOrganBuilder(rng);
    const { anatNodes, addAnatNode, addAnatEdge, pushAnchor, connectKNN } = ob;

    const ribGrid = [];
    const ribEnds = [];
    for (let r = 0; r < 10; r++) {
      const uRib = r / 9;
      const yPost = lerp(-0.56, 0.24, uRib);
      const yAnt = yPost + lerp(0.10, 0.25, uRib);
      const rx = 0.25 + 0.34 * Math.sin(lerp(0.25, Math.PI * 0.83, uRib));
      const endX = r >= 7 ? lerp(0.09, 0.33, (r - 7) / 2) : 0.052;
      const endZ = r >= 7 ? lerp(0.25, 0.17, (r - 7) / 2) : 0.26;
      const pairSides = [];

      for (let sIdx = 0; sIdx < 2; sIdx++) {
        const side = sIdx === 0 ? -1 : 1;
        const strands = [[], [], []];
        const steps = 20;
        for (let st = 0; st < 3; st++) {
          const strandOff = st - 1;
          for (let i = 0; i < steps; i++) {
            const s = i / (steps - 1);
            const xAnchor = s < 0.5 ? 0.048 : endX;
            const taper = Math.sin(s * Math.PI);
            const xBase = side * lerp(xAnchor, rx, Math.pow(taper, 0.78));
            const zBase = lerp(-0.26, endZ, 0.5 - 0.5 * Math.cos(s * Math.PI));
            const yBase = lerp(yPost, yAnt, s) - 0.024 * Math.sin(s * Math.PI * 2);
            const dy = strandOff * 0.0155 + (rng() - 0.5) * 0.004;
            const dz = (st === 1 ? 0.007 : -0.004) + (rng() - 0.5) * 0.004;
            const dx = (rng() - 0.5) * 0.004;
            const idx = addAnatNode(xBase + dx, yBase + dy, zBase + dz, "bone", st === 1 ? 0.92 : 0.74, st === 1 ? 0.72 : 0.58);
            strands[st].push(idx);
            if (st === 1 && (i === 5 || i === 10 || i === 15)) {
              pushAnchor([xBase, yBase, zBase], i === 10 && r % 2 === 0);
            }
          }
        }
        for (let i = 0; i < steps; i++) {
          addAnatEdge(strands[0][i], strands[1][i], "bone", i % 2 === 0 ? 0.72 : 0.56);
          addAnatEdge(strands[1][i], strands[2][i], "bone", i % 2 === 0 ? 0.72 : 0.56);
          if (i < steps - 1) {
            addAnatEdge(strands[0][i], strands[0][i + 1], "bone", 0.72);
            addAnatEdge(strands[1][i], strands[1][i + 1], "bone", 0.94);
            addAnatEdge(strands[2][i], strands[2][i + 1], "bone", 0.72);
            addAnatEdge(strands[0][i], strands[1][i + 1], "bone", 0.64);
            addAnatEdge(strands[2][i], strands[1][i + 1], "bone", 0.64);
            if (i % 2 === 0) {
              addAnatEdge(strands[1][i], strands[0][i + 1], "bone", 0.55);
              addAnatEdge(strands[1][i], strands[2][i + 1], "bone", 0.55);
            }
          }
        }
        if (r <= 6) ribEnds.push({ rib: r, sideIdx: sIdx, nodeIdx: strands[1][steps - 1] });
        pairSides.push(strands);
      }
      ribGrid.push(pairSides);
    }

    for (let r = 0; r < 9; r++) {
      for (let sIdx = 0; sIdx < 2; sIdx++) {
        const upper = ribGrid[r][sIdx][2];
        const lower = ribGrid[r + 1][sIdx][0];
        for (let i = 2; i < upper.length - 1; i += 3) {
          addAnatEdge(upper[i], lower[i], "bone", 0.42);
          addAnatEdge(upper[i], lower[i + 1], "bone", 0.38);
        }
      }
    }

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      const clStrands = [[], [], []];
      const steps = 13;
      for (let st = 0; st < 3; st++) {
        const off = st - 1;
        for (let i = 0; i < steps; i++) {
          const u = i / (steps - 1);
          const x = side * lerp(0.048, 0.56, u) + (rng() - 0.5) * 0.004;
          const y = -0.535 - 0.028 * Math.sin(u * Math.PI * 1.45) + 0.015 * u + off * 0.012;
          const z = lerp(0.25, 0.02, u) + 0.045 * Math.sin(u * Math.PI * 1.7) + (st === 1 ? 0.008 : -0.005);
          const idx = addAnatNode(x, y, z, "bone", 0.88, 0.7);
          clStrands[st].push(idx);
          if (st === 1 && (i === 4 || i === 8 || i === 12)) pushAnchor([x, y, z], true);
        }
      }
      for (let i = 0; i < steps; i++) {
        addAnatEdge(clStrands[0][i], clStrands[1][i], "bone", 0.78);
        addAnatEdge(clStrands[1][i], clStrands[2][i], "bone", 0.78);
        if (i < steps - 1) {
          addAnatEdge(clStrands[0][i], clStrands[0][i + 1], "bone", 0.80);
          addAnatEdge(clStrands[1][i], clStrands[1][i + 1], "bone", 0.94);
          addAnatEdge(clStrands[2][i], clStrands[2][i + 1], "bone", 0.80);
          addAnatEdge(clStrands[0][i], clStrands[1][i + 1], "bone", 0.68);
          addAnatEdge(clStrands[2][i], clStrands[1][i + 1], "bone", 0.68);
        }
      }
    }

    const sternRows = 11;
    const sternNodes = [];
    for (let r = 0; r < sternRows; r++) {
      const u = r / (sternRows - 1);
      const y = lerp(-0.54, 0.14, u);
      const z = u < 0.25 ? lerp(0.25, 0.27, u / 0.25) : u < 0.85 ? lerp(0.27, 0.26, (u - 0.25) / 0.6) : lerp(0.26, 0.235, (u - 0.85) / 0.15);
      const hw = u < 0.24 ? lerp(0.056, 0.036, u / 0.24) : u < 0.82 ? 0.032 : lerp(0.032, 0.008, (u - 0.82) / 0.18);
      const row = [
        addAnatNode(-hw, y, z, "bone", 0.88, 0.68),
        addAnatNode(0, y, z + 0.009, "bone", 0.92, 0.72),
        addAnatNode(hw, y, z, "bone", 0.88, 0.68)
      ];
      sternNodes.push(row);
      addAnatEdge(row[0], row[1], "bone", 0.86);
      addAnatEdge(row[1], row[2], "bone", 0.86);
      if (r > 0) {
        const prev = sternNodes[r - 1];
        for (let c = 0; c < 3; c++) addAnatEdge(prev[c], row[c], "bone", c === 1 ? 0.92 : 0.86);
        addAnatEdge(prev[0], row[1], "bone", 0.72);
        addAnatEdge(prev[1], row[0], "bone", 0.72);
        addAnatEdge(prev[1], row[2], "bone", 0.72);
        addAnatEdge(prev[2], row[1], "bone", 0.72);
      }
    }
    for (const tip of ribEnds) {
      const targetRow = clamp(Math.round((tip.rib / 6) * (sternRows - 2)), 0, sternRows - 2);
      const sternCol = tip.sideIdx === 0 ? 0 : 2;
      addAnatEdge(tip.nodeIdx, sternNodes[targetRow][sternCol], "bone", 0.74);
      addAnatEdge(tip.nodeIdx, sternNodes[targetRow + 1][sternCol], "bone", 0.56);
    }

    const spineLevels = 15;
    const spineNodes = [];
    for (let v = 0; v < spineLevels; v++) {
      const u = v / (spineLevels - 1);
      const y = lerp(-0.70, 0.54, u);
      const z = -0.27 - 0.025 * Math.sin(u * Math.PI);
      const w = lerp(0.052, 0.082, u);
      const lvl = [
        addAnatNode(-w, y, z, "bone", 0.78, 0.65),
        addAnatNode(0, y, z + 0.015, "bone", 0.82, 0.68),
        addAnatNode(w, y, z, "bone", 0.78, 0.65),
        addAnatNode(0, y + 0.012, z - 0.042, "bone", 0.72, 0.6)
      ];
      spineNodes.push(lvl);
      addAnatEdge(lvl[0], lvl[1], "bone", 0.82);
      addAnatEdge(lvl[1], lvl[2], "bone", 0.82);
      addAnatEdge(lvl[0], lvl[3], "bone", 0.68);
      addAnatEdge(lvl[2], lvl[3], "bone", 0.68);
      addAnatEdge(lvl[1], lvl[3], "bone", 0.72);
      if (v > 0) {
        const prev = spineNodes[v - 1];
        for (let c = 0; c < 4; c++) addAnatEdge(prev[c], lvl[c], "bone", c === 3 ? 0.78 : 0.85);
        addAnatEdge(prev[0], lvl[1], "bone", 0.64);
        addAnatEdge(prev[2], lvl[1], "bone", 0.64);
        addAnatEdge(prev[1], lvl[3], "bone", 0.60);
      }
    }

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      const peakDrop = side > 0 ? 0.045 : 0;
      const bands = [[], []];
      const steps = 14;
      for (let b = 0; b < 2; b++) {
        for (let i = 0; i < steps; i++) {
          const u = i / (steps - 1);
          const x = side * lerp(0.05, 0.55, u);
          const y = 0.34 + peakDrop - 0.065 * Math.sin(u * Math.PI) + 0.11 * u * u + (b === 0 ? 0.012 : -0.008);
          const z = (b === 0 ? -0.07 : 0.06) * Math.sin(u * Math.PI * 0.85 + 0.25) - 0.01;
          const idx = addAnatNode(x, y, z, "diaphragm", 0.62, 0.55);
          bands[b].push(idx);
          if (b === 1 && i === steps - 2) pushAnchor([x, y, z], true);
        }
      }
      for (let i = 0; i < steps; i++) {
        addAnatEdge(bands[0][i], bands[1][i], "diaphragm", 0.58);
        if (i < steps - 1) {
          addAnatEdge(bands[0][i], bands[0][i + 1], "diaphragm", 0.64);
          addAnatEdge(bands[1][i], bands[1][i + 1], "diaphragm", 0.68);
          addAnatEdge(bands[0][i], bands[1][i + 1], "diaphragm", 0.54);
        }
      }
    }

    const vesselNodeIndices = [];
    function addVesselNode(x, y, z, weight, size) {
      const idx = addAnatNode(x, y, z, "vessel", weight, size);
      vesselNodeIndices.push(idx);
      return idx;
    }

    const trachL = [], trachR = [];
    for (let i = 0; i < 9; i++) {
      const y = lerp(-0.72, -0.29, i / 8);
      const lIdx = addVesselNode(-0.022, y, -0.02, 0.86, 0.66);
      const rIdx = addVesselNode(0.022, y, -0.02, 0.86, 0.66);
      trachL.push(lIdx);
      trachR.push(rIdx);
      addAnatEdge(lIdx, rIdx, "vessel", 0.78);
      if (i > 0) {
        addAnatEdge(trachL[i - 1], lIdx, "vessel", 0.88);
        addAnatEdge(trachR[i - 1], rIdx, "vessel", 0.88);
        addAnatEdge(trachL[i - 1], rIdx, "vessel", 0.65);
      }
    }
    const carinaIdx = addVesselNode(0, -0.285, -0.02, 0.94, 0.78);
    addAnatEdge(trachL[trachL.length - 1], carinaIdx, "vessel", 0.92);
    addAnatEdge(trachR[trachR.length - 1], carinaIdx, "vessel", 0.92);

    const aortaA = [], aortaB = [];
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const a = lerp(0, Math.PI, u);
      const x = lerp(0.01, 0.125, Math.sin(a)) - 0.02 * u;
      const y = -0.18 - 0.15 * Math.sin(a) + 0.55 * Math.pow(u, 2.2);
      const z = lerp(0.045, -0.18, u);
      const idx1 = addVesselNode(x - 0.015, y, z + 0.008, 0.86, 0.68);
      const idx2 = addVesselNode(x + 0.015, y + 0.008, z - 0.008, 0.82, 0.62);
      aortaA.push(idx1);
      aortaB.push(idx2);
      addAnatEdge(idx1, idx2, "vessel", 0.72);
      if (i > 0) {
        addAnatEdge(aortaA[i - 1], idx1, "vessel", 0.88);
        addAnatEdge(aortaB[i - 1], idx2, "vessel", 0.82);
        addAnatEdge(aortaA[i - 1], idx2, "vessel", 0.62);
      }
    }

    function addVesselBranch(parentIdx, x0, y0, z0, dx, dy, dz, depth, side) {
      const subSteps = depth >= 3 ? 3 : 2;
      let prevIdx = parentIdx;
      let cx = x0, cy = y0, cz = z0;
      const str = 0.56 + depth * 0.095;
      for (let i = 1; i <= subSteps; i++) {
        const u = i / subSteps;
        let nx = x0 + dx * u;
        let ny = y0 + dy * u + 0.012 * Math.sin(u * Math.PI);
        let nz = z0 + dz * u;
        const [rx, rz] = thoraxHalfSize(ny);
        const rad = Math.hypot(nx / (rx * 0.86), nz / (rz * 0.80));
        if (rad > 1) { nx /= rad; nz /= rad; }
        ny = clamp(ny, -0.50, 0.31);
        const idx = addVesselNode(nx, ny, nz, str, 0.52 + depth * 0.06);
        addAnatEdge(prevIdx, idx, "vessel", str);
        prevIdx = idx;
        cx = nx; cy = ny; cz = nz;
      }
      if (depth <= 0) return;
      const spread = depth === 4 ? 0.105 : depth === 3 ? 0.088 : 0.065;
      addVesselBranch(prevIdx, cx, cy, cz, dx * 0.62 + side * spread * 0.45 + (rng() - 0.5) * 0.025, dy * 0.68 - spread * 0.72, dz * 0.65 + 0.048, depth - 1, side);
      addVesselBranch(prevIdx, cx, cy, cz, dx * 0.62 + side * spread * 0.68 + (rng() - 0.5) * 0.025, dy * 0.68 + spread * 0.88, dz * 0.65 - 0.048, depth - 1, side);
    }
    addVesselBranch(carinaIdx, 0, -0.285, -0.02, -0.125, 0.095, 0.015, 4, -1);
    addVesselBranch(carinaIdx, 0, -0.285, -0.02, 0.135, 0.115, 0.015, 4, 1);

    const lungSides = [[], []];
    let guard = 0;
    while ((lungSides[0].length < 110 || lungSides[1].length < 110) && guard < 3000) {
      guard++;
      const sIdx = lungSides[0].length < 110 ? (lungSides[1].length < 110 ? (guard % 2) : 0) : 1;
      const side = sIdx === 0 ? -1 : 1;
      const u = rng();
      const y = lerp(-0.50, 0.33, u);
      const [rx, rz] = thoraxHalfSize(y);
      const innerX = side > 0 ? lerp(0.055, 0.21, Math.pow(u, 1.35)) : 0.055;
      const x = side * lerp(innerX, rx * 0.86, Math.pow(rng(), 0.72));
      const z = (rng() * 2 - 1) * rz * 0.76 * Math.sqrt(Math.max(0.15, 1 - (x / (rx * 0.90)) ** 2));
      const xFrac = clamp((Math.abs(x) - 0.05) / 0.50, 0, 1);
      const yDia = 0.34 + (side > 0 ? 0.045 : 0) - 0.065 * Math.sin(xFrac * Math.PI) + 0.11 * xFrac * xFrac;
      if (y > yDia - 0.025) continue;
      if (side > 0 && Math.hypot((x - 0.10) / 0.16, (y - 0.12) / 0.19, (z - 0.07) / 0.14) < 0.92) continue;
      lungSides[sIdx].push(addAnatNode(x, y, z, "lung", 0.55, 0.50 + rng() * 0.25));
    }
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      connectKNN(lungSides[sIdx], lungSides[sIdx], 4, 0.24, "lung", (d) => clamp(0.68 - d * 1.1, 0.44, 0.68));
      connectKNN(lungSides[sIdx], vesselNodeIndices, 2, 0.20, "lung", () => 0.58);
    }

    const heartIndices = [];
    for (let i = 0; i < 95; i++) {
      const u = rng() * 2 - 1, th = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.42) * Math.sqrt(Math.max(0, 1 - u * u));
      heartIndices.push(addAnatNode(0.10 + 0.165 * r * Math.cos(th), 0.11 + 0.205 * u, 0.075 + 0.145 * r * Math.sin(th), "heart", 0.85, 0.62 + rng() * 0.25));
    }
    for (let i = 0; i < 35; i++) {
      heartIndices.push(addAnatNode(lerp(-0.045, 0.055, rng()), lerp(-0.34, 0.14, rng()), lerp(-0.14, 0.15, rng()), "heart", 0.78, 0.58 + rng() * 0.22));
    }
    connectKNN(heartIndices, heartIndices.concat(aortaA, aortaB), 6, 0.19, "heart", (d) => clamp(0.94 - d * 1.6, 0.64, 0.94));

    ob.fillAnchorsFromNodes(["bone"]);
    const ghostLoop = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const y = -0.05 + 0.56 * Math.sin(a);
      const [rx] = thoraxHalfSize(y);
      ghostLoop.push([rx * 1.06 * Math.cos(a), y, 0.08 * Math.sin(a * 2)]);
    }

    const chestHeroIdx = ob.selectHeroEdge(0.18, 0.26, 0.05, 0.14);
    return {
      name: "chest",
      anatNodes,
      anatEdges: ob.anatEdges,
      anatFacets: ob.buildFacets(115),
      anchors: ob.anchors,
      heroEdgeIdx: chestHeroIdx,
      heroNeighbors: ob.buildHeroNeighbors(chestHeroIdx),
      ghostLoop,
      rotProfile: { yawBase: 0, yawAmp: 0.56, yawFreq: 0.25, pitchBase: 0.10, pitchAmp: 0.09, pitchFreq: 0.19 },
      pulseMode: "breath"
    };
  }

  // ---- ORGAN 1: ANATOMICAL HEART (HELICAL MYOCARDIUM + GREAT VESSELS + CORONARY TREE) ----
  function buildHeart(rng) {
    const ob = createOrganBuilder(rng);
    const { anatNodes, addAnatNode, addAnatEdge, pushAnchor, connectKNN } = ob;

    function heartSurface(uH, th) {
      // uH: 0 (base y = -0.18) -> 1 (apical vortex y = +0.44)
      const y = lerp(-0.18, 0.44, uH);
      const taper = Math.pow(Math.sin(lerp(0.45, Math.PI * 0.96, uH)), 0.75);
      const shiftX = 0.17 * Math.pow(uH, 1.35);
      const shiftZ = 0.06 * Math.sin(uH * Math.PI);
      const sulcus = 1 - 0.10 * Math.exp(-Math.pow((th - 0.55) / 0.25, 2)); // anterior interventricular groove
      const rx = 0.29 * taper * sulcus;
      const rz = 0.23 * taper * sulcus;
      return [shiftX + Math.cos(th) * rx, y, shiftZ + Math.sin(th) * rz];
    }

    function addBraidedTube(pts, r0, r1, sidesCount, reg, str) {
      const rings = [];
      for (let i = 0; i < pts.length; i++) {
        const u = i / (pts.length - 1);
        const r = lerp(r0, r1, u);
        const p = pts[i];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const prev = pts[Math.max(0, i - 1)];
        let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;
        // Orthogonal basis (uVec, vVec)
        const refX = Math.abs(tx) < 0.8 ? 1 : 0, refY = Math.abs(tx) < 0.8 ? 0 : 1;
        let ux = ty * 0 - tz * refY, uy = tz * refX - tx * 0, uz = tx * refY - ty * refX;
        const ul = Math.hypot(ux, uy, uz) || 1;
        ux /= ul; uy /= ul; uz /= ul;
        const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;

        const ring = [];
        for (let k = 0; k < sidesCount; k++) {
          const a = (k / sidesCount) * Math.PI * 2 + u * 0.6;
          const ca = Math.cos(a) * r, sa = Math.sin(a) * r;
          const idx = addAnatNode(p[0] + ux * ca + vx * sa, p[1] + uy * ca + vy * sa, p[2] + uz * ca + vz * sa, reg, str, 0.64);
          ring.push(idx);
          if (k === 0 && (i % 4 === 1)) pushAnchor(p, i === 0 || i === pts.length - 1);
        }
        for (let k = 0; k < sidesCount; k++) {
          addAnatEdge(ring[k], ring[(k + 1) % sidesCount], reg, str * 0.85);
          if (i > 0) {
            addAnatEdge(rings[i - 1][k], ring[k], reg, str);
            addAnatEdge(rings[i - 1][k], ring[(k + 1) % sidesCount], reg, str * 0.72);
          }
        }
        rings.push(ring);
      }
      return rings;
    }

    // 1. Counter-wound helical myocardial fiber ribbons (8 right-handed + 8 left-handed)
    const steps = 19;
    const heliNodes = [[], []];
    for (let dirIdx = 0; dirIdx < 2; dirIdx++) {
      const twistDir = dirIdx === 0 ? 1 : -1;
      for (let h = 0; h < 8; h++) {
        const th0 = (h / 8) * Math.PI * 2;
        const s0 = [], s1 = [];
        for (let i = 0; i < steps; i++) {
          const uH = i / (steps - 1);
          const th = th0 + twistDir * uH * Math.PI * 0.92;
          const pA = heartSurface(uH, th - 0.08);
          const pB = heartSurface(uH, th + 0.08);
          const iA = addAnatNode(pA[0], pA[1], pA[2], "bone", 0.90, 0.68);
          const iB = addAnatNode(pB[0], pB[1], pB[2], "bone", 0.82, 0.60);
          s0.push(iA);
          s1.push(iB);
          addAnatEdge(iA, iB, "bone", 0.70);
          if (i > 0) {
            addAnatEdge(s0[i - 1], iA, "bone", 0.90);
            addAnatEdge(s1[i - 1], iB, "bone", 0.78);
            addAnatEdge(s0[i - 1], iB, "bone", 0.64);
          }
          if (i === 5 || i === 12 || i === 17) pushAnchor(pA, i === 17);
        }
        heliNodes[dirIdx].push(s0);
      }
    }
    // Weave cross-bridges between outer right-handed and inner left-handed helices
    connectKNN(heliNodes[0].flat(), heliNodes[1].flat(), 2, 0.14, "bone", () => 0.66);

    // 2. Twin superior atrial domes (-0.28 .. -0.12)
    for (let aIdx = 0; aIdx < 2; aIdx++) {
      const cxA = aIdx === 0 ? -0.14 : 0.11;
      const czA = aIdx === 0 ? -0.02 : -0.05;
      const hoops = [];
      for (let h = 0; h < 5; h++) {
        const u = h / 4;
        const y = lerp(-0.29, -0.14, u);
        const rad = 0.05 + 0.075 * Math.sin(u * Math.PI * 0.85 + 0.2);
        const hoop = [];
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2;
          const idx = addAnatNode(cxA + Math.cos(ang) * rad, y, czA + Math.sin(ang) * rad * 0.85, "bone", 0.80, 0.60);
          hoop.push(idx);
          if (k > 0) addAnatEdge(hoop[k - 1], idx, "bone", 0.78);
          if (k === 9) addAnatEdge(hoop[9], hoop[0], "bone", 0.78);
        }
        hoops.push(hoop);
        if (h > 0) {
          for (let k = 0; k < 10; k++) {
            addAnatEdge(hoops[h - 1][k], hoop[k], "bone", 0.74);
            addAnatEdge(hoops[h - 1][k], hoop[(k + 1) % 10], "bone", 0.58);
          }
        }
      }
    }

    // 3. Prominent Superior Great Vessels: Aortic Arch (+3 branches), Superior Vena Cava, Pulmonary Trunk
    const aortaPts = [];
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const ang = lerp(0, Math.PI * 1.15, u);
      aortaPts.push([
        lerp(-0.02, 0.09, Math.sin(ang * 0.85)) + 0.04 * u,
        -0.17 - 0.31 * Math.sin(Math.min(Math.PI, ang)) + 0.45 * Math.pow(Math.max(0, u - 0.55), 1.6),
        lerp(0.05, -0.16, u)
      ]);
    }
    addBraidedTube(aortaPts, 0.056, 0.046, 4, "bone", 0.90);

    // 3 superior arch branches (brachiocephalic, left carotid, left subclavian)
    const archBranchOrigins = [aortaPts[4], aortaPts[6], aortaPts[8]];
    const archBranchDirs = [[-0.08, -0.16, 0.02], [0.01, -0.17, 0.0], [0.09, -0.15, -0.02]];
    for (let b = 0; b < 3; b++) {
      const o = archBranchOrigins[b], d = archBranchDirs[b];
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        pts.push([o[0] + d[0] * u, o[1] + d[1] * u, o[2] + d[2] * u]);
      }
      addBraidedTube(pts, 0.022, 0.016, 3, "bone", 0.86);
    }

    // Superior Vena Cava
    const svcPts = [];
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      svcPts.push([-0.165 + 0.02 * u, lerp(-0.55, -0.18, u), -0.01 + 0.02 * Math.sin(u * Math.PI)]);
    }
    addBraidedTube(svcPts, 0.036, 0.042, 4, "bone", 0.86);

    // Pulmonary Artery Trunk + Left/Right bifurcation
    const pulmPts = [];
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      pulmPts.push([lerp(-0.04, 0.06, u), lerp(-0.14, -0.34, u), lerp(0.14, -0.02, u)]);
    }
    addBraidedTube(pulmPts, 0.042, 0.034, 3, "vessel", 0.88);
    addBraidedTube([pulmPts[9], [-0.14, -0.34, -0.05], [-0.26, -0.35, -0.06]], 0.028, 0.020, 3, "vessel", 0.82);
    addBraidedTube([pulmPts[9], [0.16, -0.34, -0.04], [0.27, -0.35, -0.05]], 0.028, 0.020, 3, "vessel", 0.82);

    // 4. Epicardial Coronary Artery Tree wrapping the myocardium
    function addCoronary(parentIdx, uH0, th0, du, dth, depth) {
      let prev = parentIdx;
      const steps = 3;
      let curU = uH0, curTh = th0;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        curU = clamp(uH0 + du * u, 0.04, 0.96);
        curTh = th0 + dth * u;
        const p = heartSurface(curU, curTh);
        const idx = addAnatNode(p[0] * 1.025, p[1], p[2] * 1.025, "vessel", 0.64 + depth * 0.10, 0.62);
        addAnatEdge(prev, idx, "vessel", 0.66 + depth * 0.10);
        prev = idx;
      }
      if (depth <= 0) return;
      addCoronary(prev, curU, curTh, du * 0.72, dth * 0.5 + 0.34, depth - 1);
      addCoronary(prev, curU, curTh, du * 0.78, dth * 0.5 - 0.28, depth - 1);
    }
    const corRoot = addAnatNode(0.02, -0.15, 0.16, "vessel", 0.92, 0.74);
    addCoronary(corRoot, 0.05, 0.85, 0.26, -0.22, 3); // LAD
    addCoronary(corRoot, 0.05, 0.25, 0.22, 0.45, 3);  // LCx
    addCoronary(corRoot, 0.08, 2.25, 0.25, -0.45, 2); // RCA

    // 5. Internal cardiac chamber gossamer ("lung") + dense septal/valvular core ("heart")
    const chamberNodes = [];
    for (let i = 0; i < 140; i++) {
      const uH = rng();
      const th = rng() * Math.PI * 2;
      const p = heartSurface(uH, th);
      const shrink = lerp(0.30, 0.84, Math.pow(rng(), 0.55));
      const cxH = 0.17 * Math.pow(uH, 1.35);
      chamberNodes.push(addAnatNode(lerp(cxH, p[0], shrink), p[1], p[2] * shrink, "lung", 0.54, 0.50));
    }
    connectKNN(chamberNodes, chamberNodes, 4, 0.20, "lung", (d) => clamp(0.66 - d * 1.1, 0.44, 0.66));

    const septumNodes = [];
    for (let i = 0; i < 95; i++) {
      const uH = lerp(0.05, 0.88, rng());
      const cxH = 0.15 * Math.pow(uH, 1.35);
      septumNodes.push(addAnatNode(cxH + (rng() - 0.5) * 0.11, lerp(-0.18, 0.35, uH), (rng() - 0.5) * 0.14, "heart", 0.86, 0.64));
    }
    connectKNN(septumNodes, septumNodes, 6, 0.18, "heart", (d) => clamp(0.94 - d * 1.6, 0.64, 0.94));

    ob.fillAnchorsFromNodes(["bone"]);
    const ghostLoop = [];
    for (let i = 0; i < 40; i++) {
      const uH = i < 20 ? i / 19 : 1 - (i - 20) / 19;
      const p = heartSurface(uH, i < 20 ? 0.1 : Math.PI + 0.1);
      ghostLoop.push([p[0] * 1.08, p[1], p[2] * 1.08]);
    }

    const heartHeroIdx = ob.selectHeroEdge(0.14, 0.24, 0.045, 0.13);
    return {
      name: "heart",
      anatNodes,
      anatEdges: ob.anatEdges,
      anatFacets: ob.buildFacets(115),
      anchors: ob.anchors,
      heroEdgeIdx: heartHeroIdx,
      heroNeighbors: ob.buildHeroNeighbors(heartHeroIdx),
      ghostLoop,
      rotProfile: { yawBase: 0.14, yawAmp: 0.50, yawFreq: 0.24, pitchBase: 0.08, pitchAmp: 0.08, pitchFreq: 0.19 },
      pulseMode: "heartbeat"
    };
  }

  // ---- ORGAN 2: SKELETAL HAND & WRIST (RADIUS/ULNA + CARPALS + METACARPALS + PHALANGES + PALMAR VESSELS) ----
  function buildHand(rng) {
    const ob = createOrganBuilder(rng);
    const { anatNodes, addAnatNode, addAnatEdge, pushAnchor, connectKNN } = ob;

    function addBoneTube(p0, p1, r0, r1, steps, flareEnd, bowZ, reg) {
      const rings = [];
      let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      const refX = Math.abs(tx) < 0.8 ? 1 : 0, refY = Math.abs(tx) < 0.8 ? 0 : 1;
      let ux = ty * 0 - tz * refY, uy = tz * refX - tx * 0, uz = tx * refY - ty * refX;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;

      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1);
        const endFlare = flareEnd ? (1 + 0.44 * (Math.exp(-Math.pow(u / 0.18, 2)) + Math.exp(-Math.pow((1 - u) / 0.18, 2)))) : 1;
        const r = lerp(r0, r1, u) * endFlare * (1 - 0.14 * Math.sin(u * Math.PI));
        const px = lerp(p0[0], p1[0], u);
        const py = lerp(p0[1], p1[1], u);
        const pz = lerp(p0[2], p1[2], u) + (bowZ || 0) * Math.sin(u * Math.PI);
        const ring = [];
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.35;
          const ca = Math.cos(a) * r, sa = Math.sin(a) * r * 0.85;
          const idx = addAnatNode(px + ux * ca + vx * sa, py + uy * ca + vy * sa, pz + uz * ca + vz * sa, reg, 0.88, 0.66);
          ring.push(idx);
          if (k === 0 && (i === 0 || i === steps - 1)) pushAnchor([px, py, pz], i === steps - 1);
        }
        for (let k = 0; k < 4; k++) {
          addAnatEdge(ring[k], ring[(k + 1) % 4], reg, 0.78);
          if (i > 0) {
            addAnatEdge(rings[i - 1][k], ring[k], reg, 0.90);
            addAnatEdge(rings[i - 1][k], ring[(k + 1) % 4], reg, 0.64);
          }
        }
        rings.push(ring);
      }
      return rings;
    }

    // 1. Distal Forearm (Radius & Ulna)
    addBoneTube([-0.085, 0.56, 0.01], [-0.075, 0.33, 0.015], 0.036, 0.052, 9, true, 0, "bone");
    addBoneTube([0.085, 0.56, -0.01], [0.075, 0.34, -0.005], 0.028, 0.036, 9, true, 0, "bone");

    // 2. Carpal Wrist Cluster (8 carpal bones knitted in 2 curved rows)
    const carpalCenters = [
      [-0.11, 0.28, 0.015], [-0.03, 0.29, 0.01], [0.04, 0.29, 0.0], [0.10, 0.27, -0.01],
      [-0.12, 0.21, 0.02], [-0.04, 0.21, 0.01], [0.04, 0.21, 0.0], [0.11, 0.20, -0.01]
    ];
    const carpalNodes = [];
    for (const c of carpalCenters) {
      const ring = [];
      for (let k = 0; k < 6; k++) {
        const th = (k / 6) * Math.PI * 2;
        const idx = addAnatNode(c[0] + Math.cos(th) * 0.028, c[1] + Math.sin(th) * 0.024, c[2] + (k % 2 === 0 ? 0.02 : -0.02), "bone", 0.84, 0.62);
        ring.push(idx);
        carpalNodes.push(idx);
      }
      for (let k = 0; k < 6; k++) {
        addAnatEdge(ring[k], ring[(k + 1) % 6], "bone", 0.80);
        addAnatEdge(ring[k], ring[(k + 2) % 6], "bone", 0.62);
      }
    }
    connectKNN(carpalNodes, carpalNodes, 3, 0.075, "bone", () => 0.60);

    // 3. 5 Articulated Digits (Metacarpal + Phalanges + Vascular twigs)
    const digits = [
      // Thumb (splayed left, 2 phalanges)
      {
        joints: [[-0.13, 0.20, 0.025], [-0.24, 0.05, 0.06], [-0.34, -0.09, 0.075], [-0.41, -0.19, 0.08]],
        rBase: 0.028, rTip: 0.017
      },
      // Index
      {
        joints: [[-0.08, 0.19, 0.015], [-0.14, -0.06, 0.022], [-0.17, -0.24, 0.032], [-0.19, -0.37, 0.038], [-0.20, -0.47, 0.040]],
        rBase: 0.024, rTip: 0.013
      },
      // Middle (longest)
      {
        joints: [[-0.015, 0.19, 0.008], [-0.02, -0.08, 0.012], [-0.02, -0.28, 0.024], [-0.02, -0.44, 0.032], [-0.02, -0.55, 0.035]],
        rBase: 0.025, rTip: 0.013
      },
      // Ring
      {
        joints: [[0.045, 0.18, 0.0], [0.09, -0.06, 0.008], [0.12, -0.25, 0.022], [0.14, -0.40, 0.030], [0.15, -0.50, 0.034]],
        rBase: 0.022, rTip: 0.012
      },
      // Pinky
      {
        joints: [[0.105, 0.17, -0.012], [0.185, -0.03, 0.0], [0.23, -0.18, 0.018], [0.26, -0.29, 0.028], [0.28, -0.38, 0.034]],
        rBase: 0.020, rTip: 0.010
      }
    ];

    const knuckleRingNodes = [];
    for (let d = 0; d < digits.length; d++) {
      const dg = digits[d];
      const nSeg = dg.joints.length - 1;
      for (let s = 0; s < nSeg; s++) {
        const u0 = s / nSeg, u1 = (s + 1) / nSeg;
        const rA = lerp(dg.rBase, dg.rTip, u0);
        const rB = lerp(dg.rBase, dg.rTip, u1);
        const boneRings = addBoneTube(dg.joints[s], dg.joints[s + 1], rA, rB, s === 0 ? 9 : 7, true, 0.008, "bone");
        if (s === 0) knuckleRingNodes.push(boneRings[boneRings.length - 1][0]);

        // Paired digital arterial vessel filaments along lateral borders
        const p0 = dg.joints[s], p1 = dg.joints[s + 1];
        const vOff = rA * 1.35;
        const v0 = addAnatNode(p0[0] + vOff, p0[1], p0[2] + 0.01, "vessel", 0.72, 0.52);
        const v1 = addAnatNode(p1[0] + rB * 1.35, p1[1], p1[2] + 0.01, "vessel", 0.68, 0.48);
        addAnatEdge(v0, v1, "vessel", 0.68);
      }
    }

    // Transverse inter-metacarpal ligaments & Deep Palmar Arterial Arch
    for (let i = 1; i < knuckleRingNodes.length; i++) {
      addAnatEdge(knuckleRingNodes[i - 1], knuckleRingNodes[i], "bone", 0.56);
    }
    const archNodes = [];
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const x = lerp(-0.15, 0.16, u);
      const y = 0.06 - 0.08 * Math.sin(u * Math.PI);
      const z = 0.025 + 0.015 * Math.sin(u * Math.PI);
      const idx = addAnatNode(x, y, z, "vessel", 0.85, 0.60);
      archNodes.push(idx);
      if (i > 0) addAnatEdge(archNodes[i - 1], idx, "vessel", 0.84);
    }

    // 4. Translucent palmar soft-tissue & thenar gossamer mesh ("lung")
    const palmNodes = [];
    for (let i = 0; i < 145; i++) {
      const dIdx = Math.floor(rng() * 5);
      const j0 = digits[dIdx].joints[0];
      const j1 = digits[dIdx].joints[1];
      const u = rng();
      const spread = dIdx === 0 ? 0.045 : 0.055;
      const x = lerp(j0[0], j1[0], u) + (rng() - 0.5) * spread * 2;
      const y = lerp(j0[1], j1[1], u) + (rng() - 0.5) * 0.05;
      const z = lerp(j0[2], j1[2], u) + (rng() - 0.5) * 0.045;
      palmNodes.push(addAnatNode(x, y, z, "lung", 0.52, 0.50));
    }
    connectKNN(palmNodes, palmNodes, 4, 0.14, "lung", (d) => clamp(0.64 - d * 1.4, 0.42, 0.64));

    const coreHand = [];
    for (let i = 0; i < 65; i++) {
      const u = rng();
      coreHand.push(addAnatNode(lerp(-0.12, 0.14, rng()), lerp(-0.04, 0.24, u), (rng() - 0.5) * 0.05, "heart", 0.72, 0.55));
    }
    connectKNN(coreHand, coreHand.concat(carpalNodes), 5, 0.11, "heart", (d) => clamp(0.82 - d * 2.0, 0.54, 0.82));

    ob.fillAnchorsFromNodes(["bone"]);
    const ghostLoop = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      ghostLoop.push([Math.cos(a) * 0.32, Math.sin(a) * 0.52, 0.04 * Math.sin(a * 2)]);
    }

    const handHeroIdx = ob.selectHeroEdge(0.01, 0.22, 0.03, 0.09);
    return {
      name: "hand",
      anatNodes,
      anatEdges: ob.anatEdges,
      anatFacets: ob.buildFacets(115),
      anchors: ob.anchors,
      heroEdgeIdx: handHeroIdx,
      heroNeighbors: ob.buildHeroNeighbors(handHeroIdx),
      ghostLoop,
      rotProfile: { yawBase: -0.10, yawAmp: 0.50, yawFreq: 0.24, pitchBase: 0.06, pitchAmp: 0.08, pitchFreq: 0.18 },
      pulseMode: "subtle"
    };
  }

  function buildScene() {
    const rng = mulberry32(5150);
    const organs = [buildChest(rng), buildHeart(rng), buildHand(rng)];
    const rayleighNoise = [];
    const graphNodes = [];

    // 0..89 dynamic organ anchor slots (coords overwritten smoothly per frame from active organ)
    for (let i = 0; i < 90; i++) {
      const a0 = organs[0].anchors[i] || { x: 0, y: 0, z: 0, size: 1.3, phase: 0 };
      graphNodes.push({
        zone: "thorax",
        x: a0.x, y: a0.y, z: a0.z,
        size: a0.size, phase: a0.phase, speed: 0.25
      });
    }

    // 90..209 Mid-field 3D orbital graph nodes
    for (let i = 0; i < 120; i++) {
      const r = lerp(0.72, 1.44, Math.pow(rng(), 0.72));
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(rng() * 2 - 1);
      graphNodes.push({
        zone: "mid",
        x: r * Math.sin(phi) * Math.cos(theta) * 1.22,
        y: r * Math.cos(phi) * 0.92 - 0.04,
        z: r * Math.sin(phi) * Math.sin(theta) * 1.08,
        size: 1.05 + rng() * 0.85,
        phase: rng() * Math.PI * 2,
        speed: 0.16 + rng() * 0.22
      });
    }

    // 210..399 Wide full-hero peripheral graph field (19x10 stratified lattice)
    for (let i = 0; i < 190; i++) {
      const col = i % 19, row = Math.floor(i / 19);
      const u = clamp((col + 0.15 + rng() * 0.70) / 19, 0.01, 0.99);
      const v = clamp((row + 0.15 + rng() * 0.70) / 10, 0.04, 0.96);
      graphNodes.push({
        zone: "outer",
        u, v,
        zDepth: (rng() * 2 - 1) * 0.45,
        size: 0.95 + rng() * 0.85,
        phase: rng() * Math.PI * 2,
        speed: 0.14 + rng() * 0.20
      });
    }

    // Long-range curved connectivity arcs (16 pairs)
    const longArcs = [];
    for (let k = 0; k < 12; k++) {
      longArcs.push({
        a: 90 + Math.floor((k / 12) * 300),
        b: Math.floor((k * 7 + 3) % 90),
        bend: (k % 2 === 0 ? 1 : -1) * (0.14 + rng() * 0.12),
        pulseSpeed: 0.18 + rng() * 0.16,
        pulsePhase: rng()
      });
    }
    for (let k = 0; k < 4; k++) {
      const leftCol = 1 + k * 2;
      const leftRow = 2 + ((k * 3) % 7);
      longArcs.push({
        a: 210 + leftRow * 19 + leftCol,
        b: Math.floor((k * 19 + 11) % 90),
        bend: (k % 2 === 0 ? 1 : -1) * (0.12 + rng() * 0.10),
        pulseSpeed: 0.14 + rng() * 0.12,
        pulsePhase: rng()
      });
    }

    // Rayleigh / quantum magnitude background noise (480 pts)
    for (let i = 0; i < 480; i++) {
      rayleighNoise.push({
        x: clamp(gaussian(rng) * 1.15, -2.6, 2.2),
        y: clamp(gaussian(rng) * 0.68, -1.4, 1.4),
        z: clamp(gaussian(rng) * 0.72, -1.50, 1.50),
        size: 0.55 + rng() * 0.68,
        phase: rng() * Math.PI * 2
      });
    }

    return { organs, rayleighNoise, graphNodes, longArcs };
  }

  const SCENE = buildScene();
  const N_GRAPH = SCENE.graphNodes.length;
  const gX = new Float32Array(N_GRAPH);
  const gY = new Float32Array(N_GRAPH);
  const gZ = new Float32Array(N_GRAPH);
  const gA = new Float32Array(N_GRAPH);
  const gDeg = new Uint8Array(N_GRAPH);
  const adj = Array.from({ length: N_GRAPH }, () => []);

  let maxAnat = 0;
  for (let o = 0; o < SCENE.organs.length; o++) {
    if (SCENE.organs[o].anatNodes.length > maxAnat) maxAnat = SCENE.organs[o].anatNodes.length;
  }
  const aX = new Float32Array(maxAnat);
  const aY = new Float32Array(maxAnat);
  const aZ = new Float32Array(maxAnat);

  const edgeBuckets = Array.from({ length: 8 }, () => []);
  const nodeBuckets = Array.from({ length: 5 }, () => []);

  let width = 0, height = 0, colorBright = "#5CCBBE", colorMid = "#1E8C80";
  let slotCx = 0, slotCy = 0, slotScale = 0, hasSlot = false;
  let elapsed = 0, previousFrame, raf, visible = true;
  let pointerX = 0, pointerY = 0, targetPX = 0, targetPY = 0;

  function project(x, y, z, yaw, pitch, roll, scale, cx, cyCenter) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);

    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const xr = x1 * cr - y2 * sr;
    const yr = x1 * sr + y2 * cr;

    const persp = 3.5 / (3.5 - z2);
    return [cx + xr * scale * persp, cyCenter + yr * scale * persp, z2];
  }

  function distFalloff(px, py, cx, cyCenter, scale) {
    const rNorm = Math.hypot(px - cx, py - cyCenter) / Math.max(1, scale * 2.55);
    const radFade = 0.08 + 0.92 * Math.exp(-Math.pow(rNorm, 1.5));
    const vEdge = clamp(Math.min(py, height - py) / 14, 0, 1);
    const hEdge = clamp(Math.min(px, width - px) / 8, 0, 1);
    return radFade * vEdge * hEdge;
  }

  function getTransitionState(seconds, staticPreview) {
    if (staticPreview) return { organIdx: 0, zoomT: 0 };
    const cycleIdx = Math.floor(seconds / CYCLE_DUR);
    const localT = seconds - cycleIdx * CYCLE_DUR;
    const nOrg = SCENE.organs.length;
    const curIdx = cycleIdx % nOrg;
    const nextIdx = (cycleIdx + 1) % nOrg;

    if (localT < 7.40) {
      return { organIdx: curIdx, zoomT: 0 };
    }
    if (localT < 9.75) {
      const zT = smootherstep((localT - 7.40) / 2.35);
      return { organIdx: curIdx, zoomT: zT };
    }
    if (localT < 10.30) {
      const u = (localT - 9.75) / 0.55;
      return { organIdx: u < 0.5 ? curIdx : nextIdx, zoomT: 1 };
    }
    const zT = smootherstep(1 - (localT - 10.30) / 2.35);
    return { organIdx: nextIdx, zoomT: zT };
  }

  function getPulse(mode, seconds, staticPreview) {
    if (staticPreview) return 1;
    if (mode === "breath") return 1 + 0.018 * Math.sin(seconds * 1.15);
    if (mode === "heartbeat") {
      const beat = (seconds * 1.15) % 1;
      const lub = Math.exp(-Math.pow((beat - 0.14) / 0.05, 2));
      const dub = 0.65 * Math.exp(-Math.pow((beat - 0.34) / 0.06, 2));
      return 1 + 0.028 * (lub + dub);
    }
    return 1 + 0.008 * Math.sin(seconds * 0.9);
  }

  function render(seconds, staticPreview) {
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;

    const { organIdx, zoomT } = getTransitionState(seconds, staticPreview);
    const organ = SCENE.organs[organIdx];
    const rp = organ.rotProfile;

    const yaw = (staticPreview ? rp.yawBase + rp.yawAmp * 0.55 : rp.yawBase + rp.yawAmp * Math.sin(seconds * rp.yawFreq)) + pointerX * 0.18;
    const pitch = (staticPreview ? rp.pitchBase + 0.04 : rp.pitchBase + rp.pitchAmp * Math.sin(seconds * rp.pitchFreq)) + pointerY * 0.10;
    const roll = staticPreview ? 0.0 : 0.03 * Math.cos(seconds * 0.15);
    const pulse = getPulse(organ.pulseMode, seconds, staticPreview);

    const scale = hasSlot ? slotScale : Math.min(width, height) * 0.44;
    const cx = hasSlot ? slotCx : width * 0.56;
    const cyCenter = hasSlot ? slotCy : height * 0.50;
    const noiseTick = staticPreview ? 0 : Math.floor(seconds * 12);

    // Rigid camera-locked zoom transform onto the featured graph edge (zero cut/jump)
    const heroEdge = organ.anatEdges[organ.heroEdgeIdx];
    let hA = heroEdge.a;
    let hB = heroEdge.b;
    const ndA = organ.anatNodes[hA];
    const ndB = organ.anatNodes[hB];
    let baseA = project(ndA.x * pulse, ndA.y, ndA.z * pulse, yaw, pitch, roll, scale, cx, cyCenter);
    let baseB = project(ndB.x * pulse, ndB.y, ndB.z * pulse, yaw, pitch, roll, scale, cx, cyCenter);
    if (baseB[0] < baseA[0]) {
      const tmpIdx = hA; hA = hB; hB = tmpIdx;
      const tmpP = baseA; baseA = baseB; baseB = tmpP;
    }

    const focusX = (baseA[0] + baseB[0]) * 0.5;
    const focusY = (baseA[1] + baseB[1]) * 0.5;
    const baseLen = Math.max(8, Math.hypot(baseB[0] - baseA[0], baseB[1] - baseA[1]));
    const baseAng = Math.atan2(baseB[1] - baseA[1], baseB[0] - baseA[0]);

    const targetLen = clamp(scale * 1.16, 165, 232);
    const targetZoom = clamp(targetLen / baseLen, 4.0, 28.0);
    const zoomScale = Math.pow(targetZoom, zoomT);

    const targetAng = -0.10 + 0.035 * Math.sin(seconds * 0.7);
    const alignT = smootherstep(clamp((zoomT - 0.08) / 0.84, 0, 1));
    const rotDelta = (targetAng - baseAng) * alignT;
    const cosR = Math.cos(rotDelta), sinR = Math.sin(rotDelta);
    const camCenterX = lerp(focusX, cx, zoomT);
    const camCenterY = lerp(focusY, cyCenter, zoomT);

    const organVis = Math.pow(clamp(1 - zoomT * 1.08, 0, 1), 1.45);
    const midWebFade = 1 - 0.65 * zoomT;
    const outerWebFade = 1 - 0.25 * zoomT;

    // 1. Extended CT fan-beam projection spokes & concentric calibration rings
    const kMaxR = scale * 1.45;
    ctx.strokeStyle = colorMid;
    ctx.lineWidth = 0.45;
    for (let s = 0; s < 18; s++) {
      const a = (s / 18) * Math.PI + yaw * 0.25;
      const rIn = scale * 0.22;
      ctx.globalAlpha = (0.09 + 0.05 * Math.sin(s * 1.9 + seconds * 0.6)) * midWebFade;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cyCenter + Math.sin(a) * rIn * 0.85);
      ctx.lineTo(cx + Math.cos(a) * kMaxR, cyCenter + Math.sin(a) * kMaxR * 0.85);
      ctx.stroke();
    }
    for (let rIdx = 1; rIdx <= 6; rIdx++) {
      const rad = scale * (0.36 + rIdx * 0.17);
      ctx.strokeStyle = rIdx % 2 === 0 ? colorBright : colorMid;
      ctx.lineWidth = 0.46;
      ctx.globalAlpha = (0.20 / (1 + rIdx * 0.48)) * (0.35 + 0.65 * midWebFade);
      ctx.beginPath();
      ctx.ellipse(cx, cyCenter, rad, rad * 0.84, roll + 0.15 * Math.sin(seconds * 0.16), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Subtle respiratory / motion ghosting
    if (organVis > 0.02) {
      const ghostShift = 16 + 5 * Math.sin(seconds * 0.9);
      ctx.strokeStyle = colorMid;
      ctx.lineWidth = 0.48;
      ctx.globalAlpha = (0.07 + 0.03 * Math.sin(seconds * 1.15)) * organVis;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= organ.ghostLoop.length; i++) {
          const pt = organ.ghostLoop[i % organ.ghostLoop.length];
          const p = project(pt[0] * pulse, pt[1], pt[2] * pulse, yaw, pitch, roll, scale, cx + dir * ghostShift, cyCenter + dir * ghostShift * 0.15);
          if (i === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
    }

    // 3. Rayleigh / quantum background noise speckle
    for (let i = 0; i < SCENE.rayleighNoise.length; i++) {
      const n = SCENE.rayleighNoise[i];
      const u1 = Math.max(1e-4, hash2(i * 2, noiseTick));
      const u2 = hash2(i * 2 + 1, noiseTick);
      const rayleighMag = Math.sqrt(-2 * Math.log(u1)) * 0.44;
      const drift = staticPreview ? 0 : seconds * 0.18;
      const nx = n.x + 0.04 * Math.sin(drift + n.phase);
      const ny = n.y + 0.04 * Math.cos(drift * 0.8 + n.phase);
      const nz = n.z + 0.04 * Math.sin(drift * 0.6 - n.phase);
      const p = project(nx, ny, nz, yaw, pitch, roll, scale, cx, cyCenter);
      const fade = distFalloff(p[0], p[1], cx, cyCenter, scale);
      const depth = clamp((p[2] + 1.0) / 1.9, 0.22, 0.95);
      const a = clamp(fade * depth * (0.16 + 0.28 * rayleighMag) * outerWebFade, 0, 0.48);
      if (a > 0.04) {
        ctx.fillStyle = u2 > 0.65 ? colorMid : colorBright;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p[0], p[1], n.size * (0.8 + 0.35 * rayleighMag), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Extended Multi-Scale 3D Graph Web (Active Organ Anchors <-> Mid-Field <-> Full-Hero Outer Field)
    for (let i = 0; i < N_GRAPH; i++) {
      const gn = SCENE.graphNodes[i];
      gDeg[i] = 0;
      adj[i].length = 0;
      if (gn.zone === "outer") {
        const t = staticPreview ? 0 : seconds * gn.speed;
        const u = gn.u + (staticPreview ? 0 : 0.025 * Math.sin(t + gn.phase)) + pointerX * 0.025 * gn.zDepth;
        const v = gn.v + (staticPreview ? 0 : 0.025 * Math.cos(t * 0.85 + gn.phase)) + pointerY * 0.025 * gn.zDepth;
        gX[i] = u * width;
        gY[i] = v * height;
        gZ[i] = gn.zDepth;
        gA[i] = distFalloff(gX[i], gY[i], cx, cyCenter, scale) * (0.55 + 0.35 * (gn.zDepth + 0.45)) * outerWebFade;
      } else if (gn.zone === "thorax") {
        const anch = organ.anchors[i] || gn;
        const p = project(anch.x * pulse, anch.y, anch.z * pulse, yaw, pitch, roll, scale, cx, cyCenter);
        gX[i] = p[0];
        gY[i] = p[1];
        gZ[i] = p[2];
        // Retract organ perimeter anchors smoothly to 0 during peak zoom so the organ swap has zero seam pop
        gA[i] = distFalloff(p[0], p[1], cx, cyCenter, scale) * clamp((p[2] + 1.0) / 1.75, 0.25, 1.0) * (1 - zoomT);
      } else {
        const drift = staticPreview ? 0 : seconds * gn.speed;
        const bx = gn.x + 0.06 * Math.sin(drift + gn.phase);
        const by = gn.y + 0.06 * Math.cos(drift * 0.8 + gn.phase);
        const bz = gn.z + 0.06 * Math.sin(drift * 0.6 - gn.phase);
        const p = project(bx, by, bz, yaw, pitch, roll, scale, cx, cyCenter);
        gX[i] = p[0];
        gY[i] = p[1];
        gZ[i] = p[2];
        gA[i] = distFalloff(p[0], p[1], cx, cyCenter, scale) * clamp((p[2] + 1.0) / 1.75, 0.25, 1.0) * midWebFade;
      }
    }

    const reach = clamp(scale * 0.56, 78, 128);
    const reachSq = reach * reach;
    const shortSq = reachSq * 0.34;
    const maxDeg = 5;
    const edges = [];

    for (let pass = 0; pass < 2; pass++) {
      const lo = pass === 0 ? 0 : shortSq;
      const hi = pass === 0 ? shortSq : reachSq;
      for (let i = 0; i < N_GRAPH; i++) {
        if (gA[i] <= 0.03 || gDeg[i] >= maxDeg) continue;
        for (let j = i + 1; j < N_GRAPH; j++) {
          if (gA[j] <= 0.03 || gDeg[j] >= maxDeg) continue;
          const dx = gX[i] - gX[j], dy = gY[i] - gY[j];
          const dSq = dx * dx + dy * dy;
          if (dSq < lo || dSq >= hi) continue;
          gDeg[i]++;
          gDeg[j]++;
          adj[i].push(j);
          adj[j].push(i);
          edges.push([i, j, dSq]);
          if (gDeg[i] >= maxDeg) break;
        }
      }
    }

    // 4a. Subtle translucent 3-clique facets around the organ & web (max 40)
    let facetsDrawn = 0;
    const innerR = scale * 0.56;
    ctx.fillStyle = colorBright;
    for (let i = 0; i < N_GRAPH && facetsDrawn < 40; i++) {
      const nbrs = adj[i];
      for (let a = 0; a < nbrs.length && facetsDrawn < 40; a++) {
        const j = nbrs[a];
        if (j <= i) continue;
        for (let b = a + 1; b < nbrs.length && facetsDrawn < 40; b++) {
          const k = nbrs[b];
          if (k <= j || adj[j].indexOf(k) === -1) continue;
          const mx = (gX[i] + gX[j] + gX[k]) / 3;
          const my = (gY[i] + gY[j] + gY[k]) / 3;
          if (Math.hypot(mx - cx, my - cyCenter) < innerR) continue;
          const minA = Math.min(gA[i], gA[j], gA[k]);
          if (minA < 0.12) continue;
          ctx.globalAlpha = 0.052 * minA;
          ctx.beginPath();
          ctx.moveTo(gX[i], gY[i]);
          ctx.lineTo(gX[j], gY[j]);
          ctx.lineTo(gX[k], gY[k]);
          ctx.closePath();
          ctx.fill();
          facetsDrawn++;
        }
      }
    }

    // 4b. Triangulated structural graph edges
    ctx.lineCap = "round";
    for (let e = 0; e < edges.length; e++) {
      const i = edges[e][0], j = edges[e][1], dSq = edges[e][2];
      const prox = 1 - dSq / reachSq;
      const minA = Math.min(gA[i], gA[j]);
      const isShort = dSq < shortSq;
      ctx.strokeStyle = isShort ? INK_MID : colorMid;
      ctx.lineWidth = isShort ? 0.64 : 0.48;
      ctx.globalAlpha = clamp((0.12 + 0.34 * prox) * minA, 0.015, 0.44);
      ctx.beginPath();
      ctx.moveTo(gX[i], gY[i]);
      ctx.lineTo(gX[j], gY[j]);
      ctx.stroke();
    }

    // 4c. Long-range curved connectivity arcs & gliding pulses
    for (let k = 0; k < SCENE.longArcs.length; k++) {
      const arc = SCENE.longArcs[k];
      const ax = gX[arc.a], ay = gY[arc.a], bx = gX[arc.b], by = gY[arc.b];
      const minA = Math.min(gA[arc.a], gA[arc.b]);
      if (minA <= 0.06) continue;
      const dx = bx - ax, dy = by - ay;
      const cpx = (ax + bx) * 0.5 - dy * arc.bend;
      const cpy = (ay + by) * 0.5 + dx * arc.bend;

      ctx.strokeStyle = colorMid;
      ctx.lineWidth = 0.52;
      ctx.globalAlpha = 0.24 * minA;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(cpx, cpy, bx, by);
      ctx.stroke();

      const pt = staticPreview ? (0.35 + k * 0.04) % 1 : (seconds * arc.pulseSpeed + arc.pulsePhase) % 1;
      const inv = 1 - pt;
      const px = inv * inv * ax + 2 * inv * pt * cpx + pt * pt * bx;
      const py = inv * inv * ay + 2 * inv * pt * cpy + pt * pt * by;
      const pAlpha = Math.sin(pt * Math.PI) * minA;
      ctx.fillStyle = colorBright;
      ctx.globalAlpha = 0.45 * pAlpha;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK_DEEP;
      ctx.globalAlpha = 0.80 * pAlpha;
      ctx.beginPath();
      ctx.arc(px, py, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }

    if (edges.length >= 4) {
      for (let k = 0; k < 4; k++) {
        const edge = edges[Math.floor((k / 4) * edges.length)];
        const i = edge[0], j = edge[1];
        const pt = staticPreview ? 0.5 : (seconds * (0.28 + k * 0.07) + k * 0.23) % 1;
        const px = lerp(gX[i], gX[j], pt), py = lerp(gY[i], gY[j], pt);
        const pAlpha = Math.sin(pt * Math.PI) * Math.min(gA[i], gA[j]);
        ctx.fillStyle = colorBright;
        ctx.globalAlpha = 0.42 * pAlpha;
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK_DEEP;
        ctx.globalAlpha = 0.78 * pAlpha;
        ctx.beginPath();
        ctx.arc(px, py, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4d. Graph nodes + hub rings
    for (let i = 0; i < N_GRAPH; i++) {
      if (gA[i] <= 0.025) continue;
      const isHub = gDeg[i] >= 4;
      const r = SCENE.graphNodes[i].size + (isHub ? 0.35 : 0);
      ctx.fillStyle = isHub ? INK_MID : colorMid;
      ctx.globalAlpha = clamp((isHub ? 0.72 : 0.48) * gA[i], 0.04, 0.80);
      ctx.beginPath();
      ctx.arc(gX[i], gY[i], r, 0, Math.PI * 2);
      ctx.fill();
      if (isHub) {
        ctx.strokeStyle = colorMid;
        ctx.lineWidth = 0.55;
        ctx.globalAlpha = 0.36 * gA[i];
        ctx.beginPath();
        ctx.arc(gX[i], gY[i], r + 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Dense Accumulated 3D Anatomical Graph (camera-locked rigid transform onto hero edge)
    const softPulse = 1 + (pulse - 1) * 0.45;
    const nNodes = organ.anatNodes.length;
    const nEdges = organ.anatEdges.length;
    for (let i = 0; i < nNodes; i++) {
      const nd = organ.anatNodes[i];
      const reg = nd.region;
      const bScale = reg === "bone" || reg === "lung" || reg === "diaphragm" ? pulse : softPulse;
      const jx = (reg === "lung" || reg === "heart") && !staticPreview ? 0.0025 * Math.cos(seconds * 0.65 + nd.phase) : 0;
      const jy = (reg === "lung" || reg === "heart") && !staticPreview ? 0.0025 * Math.sin(seconds * 0.58 + nd.phase) : 0;
      const p = project(nd.x * bScale + jx, nd.y + jy, nd.z * bScale, yaw, pitch, roll, scale, cx, cyCenter);
      const rx = (p[0] - focusX) * zoomScale;
      const ry = (p[1] - focusY) * zoomScale;
      aX[i] = camCenterX + rx * cosR - ry * sinR;
      aY[i] = camCenterY + rx * sinR + ry * cosR;
      aZ[i] = p[2];
    }

    // Protect left bio column from zoomed anatomy rushing outward once faint
    const didClip = zoomScale > 2.2;
    if (didClip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(Math.max(0, cx - scale * 2.15), 0, width, height);
      ctx.clip();
    }

    if (organVis > 0.015) {
      // 5a. Whisper-faint anatomical micro-facets (2 batched fill calls)
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass === 0 ? colorBright : colorMid;
        ctx.globalAlpha = (pass === 0 ? 0.024 : 0.042) * organVis;
        ctx.beginPath();
        for (let f = 0; f < organ.anatFacets.length; f++) {
          const fc = organ.anatFacets[f];
          const avgZ = (aZ[fc[0]] + aZ[fc[1]] + aZ[fc[2]]) * 0.333;
          const isFront = avgZ > 0 || fc[3] === 1;
          if ((pass === 1) !== isFront) continue;
          ctx.moveTo(aX[fc[0]], aY[fc[0]]);
          ctx.lineTo(aX[fc[1]], aY[fc[1]]);
          ctx.lineTo(aX[fc[2]], aY[fc[2]]);
          ctx.closePath();
        }
        ctx.fill();
      }

      // 5b. Batched fine accumulated anatomical graph edges (ZERO bold outlines)
      for (let b = 0; b < 8; b++) edgeBuckets[b].length = 0;
      for (let e = 0; e < nEdges; e++) {
        const edge = organ.anatEdges[e];
        const reg = edge.region;
        const avgZ = (aZ[edge.a] + aZ[edge.b]) * 0.5;
        let bIdx;

        if (reg === "lung" || reg === "diaphragm") {
          if (avgZ < -0.04) bIdx = 0;
          else if (avgZ < 0.14) bIdx = 1;
          else bIdx = 2;
        } else {
          const w = avgZ + (edge.strength - 0.7) * 0.42;
          if (w < -0.14) bIdx = 3;
          else if (w < 0.04) bIdx = 4;
          else if (w < 0.22) bIdx = 5;
          else if (w < 0.36) bIdx = 6;
          else bIdx = 7;
        }
        edgeBuckets[bIdx].push(e);
      }

      const bucketStyles = [
        { color: colorBright, lw: 0.34, alpha: 0.08 },
        { color: colorMid, lw: 0.38, alpha: 0.12 },
        { color: colorMid, lw: 0.44, alpha: 0.18 },
        { color: INK_MID, lw: 0.40, alpha: 0.11 },
        { color: INK_MID, lw: 0.45, alpha: 0.17 },
        { color: INK_MID, lw: 0.49, alpha: 0.22 },
        { color: INK_DEEP, lw: 0.53, alpha: 0.27 },
        { color: INK_DEEP, lw: 0.58, alpha: 0.32 }
      ];

      for (let b = 0; b < 8; b++) {
        const list = edgeBuckets[b];
        if (!list.length) continue;
        const st = bucketStyles[b];
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.lw;
        ctx.globalAlpha = st.alpha * organVis;
        ctx.beginPath();
        for (let k = 0; k < list.length; k++) {
          const edge = organ.anatEdges[list[k]];
          ctx.moveTo(aX[edge.a], aY[edge.a]);
          ctx.lineTo(aX[edge.b], aY[edge.b]);
        }
        ctx.stroke();
      }

      // 5c. Fine batched graph vertices at anatomical junctions
      for (let b = 0; b < 5; b++) nodeBuckets[b].length = 0;
      for (let i = 0; i < nNodes; i++) {
        const nd = organ.anatNodes[i];
        const reg = nd.region;
        if (reg === "lung" || reg === "diaphragm") {
          if ((i & 1) === 0) nodeBuckets[0].push(i);
        } else if (reg === "bone") {
          nodeBuckets[aZ[i] > 0.06 ? 2 : 1].push(i);
        } else {
          nodeBuckets[aZ[i] > 0.04 ? 4 : 3].push(i);
        }
      }

      const nodeStyles = [
        { color: colorMid, r: 0.52, alpha: 0.18 },
        { color: INK_MID, r: 0.60, alpha: 0.22 },
        { color: INK_DEEP, r: 0.74, alpha: 0.35 },
        { color: INK_MID, r: 0.64, alpha: 0.24 },
        { color: INK_DEEP, r: 0.78, alpha: 0.38 }
      ];

      for (let b = 0; b < 5; b++) {
        const list = nodeBuckets[b];
        if (!list.length) continue;
        const st = nodeStyles[b];
        ctx.fillStyle = st.color;
        ctx.globalAlpha = st.alpha * organVis;
        ctx.beginPath();
        for (let k = 0; k < list.length; k++) {
          const idx = list[k];
          const x = aX[idx], y = aY[idx];
          ctx.moveTo(x + st.r, y);
          ctx.arc(x, y, st.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    // 6. Camera-Locked Zoom Micro Graph Edge + Real Medical Imaging Equation
    if (zoomT > 0.04) {
      // Gently fade connected 1-hop neighbor filaments away from vertices during zoom
      const nbrVis = Math.pow(clamp(1 - zoomT * 0.96, 0, 1), 1.4);
      if (nbrVis > 0.015 && organ.heroNeighbors.length) {
        ctx.strokeStyle = INK_MID;
        ctx.lineWidth = lerp(0.55, 0.92, zoomT);
        ctx.globalAlpha = 0.34 * nbrVis;
        ctx.beginPath();
        for (let k = 0; k < organ.heroNeighbors.length; k++) {
          const ne = organ.anatEdges[organ.heroNeighbors[k]];
          ctx.moveTo(aX[ne.a], aY[ne.a]);
          ctx.lineTo(aX[ne.b], aY[ne.b]);
        }
        ctx.stroke();
      }

      const tAx = cx - Math.cos(targetAng) * targetLen * 0.5;
      const tAy = cyCenter - Math.sin(targetAng) * targetLen * 0.5;
      const tBx = cx + Math.cos(targetAng) * targetLen * 0.5;
      const tBy = cyCenter + Math.sin(targetAng) * targetLen * 0.5;
      const lockPol = smootherstep(clamp((zoomT - 0.80) / 0.20, 0, 1));
      const xA = lerp(aX[hA], tAx, lockPol);
      const yA = lerp(aY[hA], tAy, lockPol);
      const xB = lerp(aX[hB], tBx, lockPol);
      const yB = lerp(aY[hB], tBy, lockPol);

      const dx = xB - xA, dy = yB - yA;
      const eLen = Math.hypot(dx, dy) || 1;
      const nx = -dy / eLen, ny = dx / eLen;
      const detailT = smootherstep(clamp((zoomT - 0.35) / 0.55, 0, 1));

      // Parallel harmonic tangent-bundle strands along the zoomed edge
      if (detailT > 0.02) {
        ctx.lineCap = "round";
        for (let w = 0; w < 2; w++) {
          const sign = w === 0 ? 1 : -1;
          ctx.strokeStyle = w === 0 ? colorMid : colorBright;
          ctx.lineWidth = 0.65;
          ctx.globalAlpha = 0.42 * detailT;
          ctx.beginPath();
          for (let s = 0; s <= 24; s++) {
            const u = s / 24;
            const env = Math.sin(u * Math.PI);
            const osc = sign * env * (11 + 4 * Math.sin(u * Math.PI * 3 - seconds * 2.4 + w * 1.5));
            const px = lerp(xA, xB, u) + nx * osc;
            const py = lerp(yA, yB, u) + ny * osc;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // Main zoomed graph edge filament
      ctx.strokeStyle = INK_DEEP;
      ctx.lineWidth = lerp(0.58, 1.35, detailT);
      ctx.globalAlpha = lerp(0.32, 0.88, detailT);
      ctx.beginPath();
      ctx.moveTo(xA, yA);
      ctx.lineTo(xB, yB);
      ctx.stroke();

      // Traveling spectral pulse along the edge
      if (detailT > 0.08) {
        const pt = (seconds * 0.68) % 1;
        const px = lerp(xA, xB, pt), py = lerp(yA, yB, pt);
        const pA = Math.sin(pt * Math.PI) * detailT;
        ctx.fillStyle = colorBright;
        ctx.globalAlpha = 0.45 * pA;
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK_DEEP;
        ctx.globalAlpha = 0.88 * pA;
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vertex rings around endpoints A and B
      const vVis = clamp((zoomT - 0.12) / 0.45, 0, 1);
      for (const pt of [[xA, yA], [xB, yB]]) {
        const vx = pt[0], vy = pt[1];
        ctx.fillStyle = INK_DEEP;
        ctx.globalAlpha = 0.85 * vVis;
        ctx.beginPath();
        ctx.arc(vx, vy, lerp(0.9, 3.0, detailT), 0, Math.PI * 2);
        ctx.fill();

        if (detailT > 0.08) {
          ctx.strokeStyle = colorMid;
          ctx.lineWidth = 0.65;
          ctx.globalAlpha = 0.42 * detailT;
          ctx.beginPath();
          ctx.arc(vx, vy, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = INK_MID;
          ctx.lineWidth = 0.48;
          ctx.globalAlpha = 0.25 * detailT;
          ctx.beginPath();
          ctx.arc(vx, vy, 13.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    if (didClip) ctx.restore();
    ctx.globalAlpha = 1;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cRect = canvas.getBoundingClientRect();
    const sRect = slot ? slot.getBoundingClientRect() : null;
    if (sRect && sRect.width > 0 && cRect.width > 0) {
      slotCx = sRect.left - cRect.left + sRect.width * 0.5;
      slotCy = sRect.top - cRect.top + sRect.height * 0.52;
      slotScale = Math.min(sRect.width, sRect.height) * 0.44;
      hasSlot = true;
    } else {
      hasSlot = false;
    }
    const styles = getComputedStyle(canvas);
    colorBright = styles.getPropertyValue("--teal").trim() || "#5CCBBE";
    colorMid = styles.getPropertyValue("--accent-hover").trim() || "#1E8C80";
    render(elapsed, motion.matches);
  }

  function frame(now) {
    let dt = 0;
    if (previousFrame !== undefined) {
      dt = Math.min((now - previousFrame) / 1000, 0.05);
      elapsed += dt;
      const pSmooth = 1 - Math.exp(-dt * 5);
      pointerX += (targetPX - pointerX) * pSmooth;
      pointerY += (targetPY - pointerY) * pSmooth;
    }
    previousFrame = now;
    render(elapsed, false);
    raf = requestAnimationFrame(frame);
  }

  function updateMotion() {
    if (motion.matches || !visible) {
      cancelAnimationFrame(raf);
      raf = undefined;
      previousFrame = undefined;
      if (motion.matches) render(0, true);
    } else if (raf === undefined) {
      render(elapsed, false);
      raf = requestAnimationFrame(frame);
    }
  }

  const hero = canvas.closest(".hero");
  if (hero) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      targetPX = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
      targetPY = clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1, -1, 1);
    });
    hero.addEventListener("pointerleave", () => {
      targetPX = 0;
      targetPY = 0;
    });
  }

  resize();
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (hero) ro.observe(hero);
    if (slot) ro.observe(slot);
  }
  motion.addEventListener("change", updateMotion);
  updateMotion();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(canvas);
  }
})();
