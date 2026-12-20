/* ==========================================================================
   宋器茶录 · Photorealistic Song Ceramics Viewer
   Native three@0.169.0 only. No external textures / models.

   Realism pipeline
   - Studio IBL: virtual photo studio (softboxes, warm bounce, cool skylight,
     black flags) baked with PMREMGenerator -> scene.environment
   - Thick-wall lathe body (unglazed clay) + separate offset glaze shell with
     per-angle drips and a rolled glaze bead at the glaze line
   - 1024² procedural Albedo / Roughness / Normal maps (hare's fur, crackle,
     carved lotus, bowstring ribs, throwing rings, orange-peel)
   - Baked cavity AO in UV space (IBL has no self occlusion otherwise)
   - Hand-thrown asymmetry: ovality, wobble, rim waviness, throwing ridges
   - Layered contact shadow + soft key-light cast shadow on a transparent canvas
   ========================================================================== */

import * as THREE from "./vendor/three.module.min.js";

const TAU = Math.PI * 2;
const TEX = 1024;

/* -------------------------------------------------------------------------- */
/* math / noise helpers                                                        */
/* -------------------------------------------------------------------------- */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h =
    Math.imul(ix | 0, 374761393) ^
    Math.imul(iy | 0, 668265263) ^
    Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** value noise, periodic in x with integer period px */
function vnoise(x, y, px, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const X0 = ((x0 % px) + px) % px;
  const X1 = (X0 + 1) % px;
  const a = hash2(X0, y0, seed);
  const b = hash2(X1, y0, seed);
  const c = hash2(X0, y0 + 1, seed);
  const d = hash2(X1, y0 + 1, seed);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

/** fbm in uv space, periodic in u */
function fbm(u, v, fu, fv, oct, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1;
  for (let o = 0; o < oct; o++) {
    const pu = Math.max(1, Math.round(fu * f));
    sum += amp * vnoise(u * pu, v * fv * f, pu, seed + o * 131);
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

/** jittered-grid Worley: returns (F2 - F1) in cell units, periodic in u */
function makeCellField(nx, ny, seed, jitter = 0.92) {
  const rnd = mulberry32(seed);
  const pts = new Float32Array(nx * ny * 2);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 2;
      pts[k] = i + 0.5 + (rnd() - 0.5) * jitter;
      pts[k + 1] = j + 0.5 + (rnd() - 0.5) * jitter;
    }
  }
  return (u, v) => {
    const x = u * nx;
    const y = v * ny;
    const ci = Math.floor(x);
    const cj = Math.floor(y);
    let d1 = 1e9;
    let d2 = 1e9;
    for (let dj = -1; dj <= 1; dj++) {
      const jj = cj + dj;
      if (jj < 0 || jj >= ny) continue;
      for (let di = -1; di <= 1; di++) {
        let ii = ci + di;
        let off = 0;
        if (ii < 0) {
          ii += nx;
          off = -nx;
        } else if (ii >= nx) {
          ii -= nx;
          off = nx;
        }
        const k = (jj * nx + ii) * 2;
        const dx = pts[k] + off - x;
        const dy = pts[k + 1] - y;
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    return Math.sqrt(d2) - Math.sqrt(d1);
  };
}

/* -------------------------------------------------------------------------- */
/* vessel specifications (units ≈ 6.5 cm)                                      */
/* -------------------------------------------------------------------------- */

const VESSELS = {
  jian: {
    seed: 1307,
    // closed CCW profile: underside -> outer wall -> rim -> inner wall -> axis
    ctrl: [
      [0, 0.045], [0.27, 0.045], [0.305, 0.012], [0.33, 0], [0.4, 0], [0.425, 0.02],
      [0.43, 0.11], [0.47, 0.15], [0.62, 0.26], [0.82, 0.46], [1.0, 0.7], [1.13, 0.95],
      [1.2, 1.12], [1.185, 1.2], [1.215, 1.29], [1.24, 1.355], [1.228, 1.378], [1.205, 1.37],
      [1.185, 1.31], [1.155, 1.235], [1.145, 1.17], [1.135, 1.12], [1.07, 0.95], [0.94, 0.71],
      [0.76, 0.48], [0.52, 0.3], [0.26, 0.215], [0, 0.2],
    ],
    spacing: 0.0075,
    footR: 0.43,
    glazeY: 0.3,
    glazeThickness: 0.013,
    drip: 0.085,
    bead: 1.1,
    organic: { oval: 0.009, wob: 0.006, rings: 0.0014, ringFreq: 72, rimWave: 0.007 },
    foam: { level: 0.99 },
    innerAO: [0.5, 1.1],
    elevation: 0.62,
    azimuth: 0.55,
    normalScale: 0.55,
    clayNormal: 0.9,
    glazeMat: {
      clearcoat: 1,
      clearcoatRoughness: 0.035,
      clearcoatNormalScale: 0.18,
      ior: 1.52,
      envMapIntensity: 1.25,
      iridescence: 0.16,
      iridescenceIOR: 1.62,
      iridescenceThicknessRange: [180, 460],
    },
  },
  ru: {
    seed: 2203,
    ctrl: [
      [0, 0.05], [0.4, 0.05], [0.44, 0.015], [0.47, 0], [0.555, 0], [0.585, 0.03], [0.59, 0.15],
      [0.63, 0.2], [0.8, 0.34], [0.98, 0.56], [1.12, 0.82], [1.2, 1.03], [1.235, 1.15],
      [1.228, 1.178], [1.205, 1.175], [1.175, 1.12], [1.1, 0.92], [0.96, 0.64], [0.78, 0.42],
      [0.52, 0.285], [0.26, 0.255], [0, 0.25],
    ],
    spacing: 0.0075,
    footR: 0.585,
    glazeY: 0.018,
    glazeThickness: 0.011,
    drip: 0,
    bead: 0.5,
    lotus: true,
    organic: { oval: 0.007, wob: 0.005, rings: 0.0008, ringFreq: 64, rimWave: 0.005 },
    innerAO: [0.5, 1.0],
    elevation: 0.5,
    azimuth: 0.35,
    normalScale: 0.45,
    clayNormal: 0.7,
    glazeMat: {
      clearcoat: 0.6,
      clearcoatRoughness: 0.16,
      clearcoatNormalScale: 0.12,
      ior: 1.52,
      envMapIntensity: 1.0,
      sheen: 0.35,
      sheenColor: "#d4e6e0",
      sheenRoughness: 0.55,
    },
  },
  ding: {
    seed: 3109,
    ctrl: [
      [0, 0.05], [0.3, 0.05], [0.335, 0.015], [0.36, 0], [0.44, 0], [0.465, 0.025], [0.465, 0.11],
      [0.52, 0.16], [0.68, 0.34], [0.78, 0.58], [0.8, 0.82], [0.745, 1.05], [0.57, 1.24],
      [0.37, 1.36], [0.275, 1.46], [0.252, 1.62], [0.27, 1.82], [0.335, 1.98], [0.4, 2.06],
      [0.41, 2.085], [0.398, 2.098], [0.385, 2.09], [0.37, 2.055], [0.31, 1.975], [0.235, 1.82],
      [0.217, 1.62], [0.235, 1.47], [0.32, 1.35], [0.52, 1.205], [0.69, 1.03], [0.745, 0.82],
      [0.725, 0.58], [0.625, 0.35], [0.45, 0.2], [0.22, 0.17], [0, 0.165],
    ],
    spacing: 0.0075,
    footR: 0.465,
    glazeY: 0.03,
    glazeThickness: 0.007,
    drip: 0.035,
    bead: 0.8,
    ewer: true,
    organic: { oval: 0.006, wob: 0.004, rings: 0.0004, ringFreq: 80, rimWave: 0.004 },
    innerAO: [0.85, 0.35],
    elevation: 0.17,
    azimuth: 0.32,
    normalScale: 1.1,
    clayNormal: 0.5,
    glazeMat: {
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      clearcoatNormalScale: 0.35,
      ior: 1.5,
      envMapIntensity: 1.05,
      sheen: 0.12,
      sheenColor: "#fff3df",
      sheenRoughness: 0.5,
    },
  },
  longquan: {
    seed: 4421,
    ctrl: [
      [0, 0.06], [0.3, 0.06], [0.335, 0.02], [0.36, 0], [0.43, 0], [0.45, 0.03], [0.45, 0.1],
      [0.5, 0.16], [0.64, 0.42], [0.72, 0.76], [0.735, 0.98], [0.685, 1.16], [0.52, 1.3],
      [0.33, 1.4], [0.272, 1.55], [0.262, 1.8], [0.272, 2.0], [0.33, 2.12], [0.38, 2.19],
      [0.385, 2.215], [0.372, 2.228], [0.355, 2.215], [0.335, 2.17], [0.285, 2.1], [0.205, 1.99],
      [0.198, 1.8], [0.21, 1.55], [0.26, 1.39], [0.46, 1.255], [0.63, 1.12], [0.675, 0.98],
      [0.66, 0.76], [0.58, 0.44], [0.42, 0.22], [0.2, 0.18], [0, 0.175],
    ],
    spacing: 0.006,
    footR: 0.45,
    glazeY: 0.04,
    glazeThickness: 0.017,
    drip: 0.02,
    bead: 1.0,
    ribs: { ys: [1.3, 1.52, 1.72, 1.92], amp: 0.015, w: 0.014 },
    organic: { oval: 0.007, wob: 0.005, rings: 0.0007, ringFreq: 70, rimWave: 0.004 },
    innerAO: [0.9, 0.3],
    elevation: 0.13,
    azimuth: 0.4,
    normalScale: 0.4,
    clayNormal: 0.6,
    glazeMat: {
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      clearcoatNormalScale: 0.12,
      ior: 1.52,
      envMapIntensity: 1.2,
      sheen: 0.22,
      sheenColor: "#a9cfc1",
      sheenRoughness: 0.4,
    },
  },
};

const CLAY = {
  jian: { base: [52, 38, 31], light: [104, 80, 62], dark: [22, 16, 13] },
  ru: { base: [186, 177, 163], light: [212, 205, 193], dark: [138, 130, 118] },
  ding: { base: [234, 229, 218], light: [248, 245, 238], dark: [196, 190, 178] },
  longquan: { base: [212, 204, 190], light: [232, 226, 214], dark: [168, 158, 144] },
};

/* -------------------------------------------------------------------------- */
/* profile                                                                     */
/* -------------------------------------------------------------------------- */

function buildProfile(spec, spacing) {
  const curve = new THREE.CatmullRomCurve3(
    spec.ctrl.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "centripetal"
  );
  const count = Math.max(48, Math.ceil(curve.getLength() / spacing));
  const pts = curve.getSpacedPoints(count).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const n = pts.length;
  pts[0].x = 0;
  pts[n - 1].x = 0;

  let rimIdx = 0;
  for (let i = 1; i < n; i++) if (pts[i].y > pts[rimIdx].y) rimIdx = i;

  if (spec.ribs) {
    for (let i = 0; i < rimIdx; i++) {
      const p = pts[i];
      let add = 0;
      for (const ry of spec.ribs.ys) add += spec.ribs.amp * Math.exp(-(((p.y - ry) / spec.ribs.w) ** 2));
      p.x += add;
    }
  }

  const s = new Float32Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + pts[i].distanceTo(pts[i - 1]);
  const L = s[n - 1];

  // outward normals for a CCW polygon: (ty, -tx)
  const nx = new Float32Array(n);
  const ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const tx = b.x - a.x;
    const ty = b.y - a.y;
    const l = Math.hypot(tx, ty) || 1;
    nx[i] = ty / l;
    ny[i] = -tx / l;
  }
  nx[0] = 0;
  ny[0] = -1;
  nx[n - 1] = 0;
  ny[n - 1] = 1;

  let gs = rimIdx;
  for (let i = 0; i < rimIdx; i++) {
    if (pts[i].x >= spec.footR - 0.012 && pts[i].y >= spec.glazeY) {
      gs = i;
      break;
    }
  }

  let rSum = 0;
  let maxR = 0;
  for (const p of pts) {
    rSum += p.x;
    maxR = Math.max(maxR, p.x);
  }
  const rMean = Math.max(0.2, rSum / n);

  return {
    pts, s, nx, ny, n, L, rimIdx, gs,
    sRim: s[rimIdx],
    sGs: s[gs],
    H: pts[rimIdx].y,
    maxR,
    aspect: L / (TAU * rMean),
  };
}

function sampleProfile(prof, sv) {
  const { s, pts, nx, ny, n } = prof;
  if (sv <= 0) return { x: pts[0].x, y: pts[0].y, nx: nx[0], ny: ny[0], i: 0 };
  if (sv >= prof.L) return { x: pts[n - 1].x, y: pts[n - 1].y, nx: nx[n - 1], ny: ny[n - 1], i: n - 1 };
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid] <= sv) lo = mid;
    else hi = mid;
  }
  const t = (sv - s[lo]) / Math.max(1e-9, s[hi] - s[lo]);
  let ux = lerp(nx[lo], nx[hi], t);
  let uy = lerp(ny[lo], ny[hi], t);
  const l = Math.hypot(ux, uy) || 1;
  ux /= l;
  uy /= l;
  return {
    x: lerp(pts[lo].x, pts[hi].x, t),
    y: lerp(pts[lo].y, pts[hi].y, t),
    nx: ux,
    ny: uy,
    i: lo,
  };
}

function innerRadiusAt(prof, y) {
  const { pts, rimIdx, n } = prof;
  for (let i = rimIdx; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (a.y >= y && b.y <= y) {
      const t = (a.y - y) / Math.max(1e-9, a.y - b.y);
      return lerp(a.x, b.x, t);
    }
  }
  return 0.5;
}

function rowInfo(prof, H) {
  const y = new Float32Array(H);
  const x = new Float32Array(H);
  const s = new Float32Array(H);
  const side = new Uint8Array(H);
  for (let r = 0; r < H; r++) {
    const sv = ((r + 0.5) / H) * prof.L;
    const q = sampleProfile(prof, sv);
    y[r] = q.y;
    x[r] = q.x;
    s[r] = sv;
    side[r] = q.i < prof.rimIdx ? 0 : 1;
  }
  return { y, x, s, side, H };
}

function rowForY(ri, y, side) {
  let best = 0;
  let bd = 1e9;
  for (let r = 0; r < ri.H; r++) {
    if (ri.side[r] !== side) continue;
    const d = Math.abs(ri.y[r] - y);
    if (d < bd) {
      bd = d;
      best = r;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/* hand-thrown deformation                                                     */
/* -------------------------------------------------------------------------- */

function makeDeform(spec, H) {
  const rnd = mulberry32(spec.seed + 77);
  const p1 = rnd() * TAU;
  const p2 = rnd() * TAU;
  const p3 = rnd() * TAU;
  const o = spec.organic;
  return (r, y, th) => {
    const t = clamp(y / H, 0, 1.15);
    const k = 1 + o.oval * Math.cos(2 * (th - p1)) * t + o.wob * Math.sin(3 * th + p2) * t * t;
    let rr = r * k;
    rr +=
      o.rings *
      Math.sin(y * o.ringFreq + 0.9 * Math.sin(th * 2 + p3)) *
      smooth(0.06, 0.18, r) *
      smooth(0.1, 0.28, t);
    let yy = y + o.rimWave * Math.sin(2 * th + p3) * smooth(0.82, 1.0, t);
    if (spec.lotus) {
      const b = Math.pow(Math.abs(Math.cos(5 * th)), 0.65);
      rr *= 1 + 0.05 * smooth(0.32, 1.1, y) * (b - 0.72);
      yy += 0.055 * smooth(0.98, 1.18, y) * (b - 0.55);
    }
    return [rr, yy];
  };
}

/* -------------------------------------------------------------------------- */
/* geometry builders                                                           */
/* -------------------------------------------------------------------------- */

function buildLathe(rows, segments, phiLength, pointAt, vAt, deform) {
  const cols = segments + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  for (let i = 0; i < cols; i++) {
    const th = (i / segments) * phiLength;
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    for (let j = 0; j < rows; j++) {
      const p = pointAt(j, th);
      let r = p[0];
      let y = p[1];
      if (deform) {
        const d = deform(r, y, th);
        r = d[0];
        y = d[1];
      }
      const k = i * rows + j;
      pos[k * 3] = r * sn;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = r * cs;
      uv[k * 2] = th / TAU;
      uv[k * 2 + 1] = vAt(j);
    }
  }
  const idx = [];
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j;
      const b = a + rows;
      const c = b + 1;
      const d = a + 1;
      idx.push(a, b, d, c, d, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  if (Math.abs(phiLength - TAU) < 1e-5) {
    const nrm = geo.attributes.normal;
    for (let j = 0; j < rows; j++) {
      const a = j;
      const b = segments * rows + j;
      const x = nrm.getX(a) + nrm.getX(b);
      const y = nrm.getY(a) + nrm.getY(b);
      const z = nrm.getZ(a) + nrm.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      nrm.setXYZ(a, x / l, y / l, z / l);
      nrm.setXYZ(b, x / l, y / l, z / l);
    }
    nrm.needsUpdate = true;
  }
  return geo;
}

function buildSectionCap(prof, theta, deform) {
  const shape = new THREE.Shape(prof.pts.map((p) => new THREE.Vector2(p.x, p.y)));
  const src = new THREE.ShapeGeometry(shape);
  const pos = src.attributes.position;
  const sn = Math.sin(theta);
  const cs = Math.cos(theta);
  for (let i = 0; i < pos.count; i++) {
    const d = deform(pos.getX(i), pos.getY(i), theta);
    pos.setXYZ(i, d[0] * sn, d[1], d[0] * cs);
  }
  pos.needsUpdate = true;
  src.computeVertexNormals();
  return src;
}

function taperedTube(curve, segs, radial, radiusFn) {
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position;
  const P = new THREE.Vector3();
  const V = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, P);
    const rr = radiusFn(t);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      V.fromBufferAttribute(pos, k).sub(P).multiplyScalar(rr).add(P);
      pos.setXYZ(k, V.x, V.y, V.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function strapTube(curve, segs, radial, wide, thin) {
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position;
  const P = new THREE.Vector3();
  const V = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, P);
    const N = geo.normals[i];
    const B = geo.binormals[i];
    const bWide = Math.abs(B.z) >= Math.abs(N.z);
    const taper = 1 - 0.18 * Math.sin(Math.PI * t);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      V.fromBufferAttribute(pos, k).sub(P);
      const a = V.dot(N);
      const b = V.dot(B);
      const sa = bWide ? thin : wide * taper;
      const sb = bWide ? wide * taper : thin;
      V.copy(N).multiplyScalar(a * sa).addScaledVector(B, b * sb).add(P);
      pos.setXYZ(k, V.x, V.y, V.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildEwerAttachments(lowRes) {
  const spoutCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.55, 0.93, 0),
      new THREE.Vector3(0.8, 1.04, 0),
      new THREE.Vector3(0.99, 1.24, 0),
      new THREE.Vector3(1.1, 1.5, 0),
      new THREE.Vector3(1.165, 1.75, 0),
    ],
    false,
    "centripetal"
  );
  const spout = taperedTube(spoutCurve, lowRes ? 20 : 72, lowRes ? 10 : 28, (t) =>
    lerp(0.088, 0.043, Math.pow(t, 0.8)) + 0.009 * smooth(0.93, 1, t)
  );

  // 执柄两端精准嵌入外壁与内壁之间（绝不穿透内壁导致穿模）
  const handleCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.255, 1.7, 0),
      new THREE.Vector3(-0.46, 1.74, 0),
      new THREE.Vector3(-0.71, 1.62, 0),
      new THREE.Vector3(-0.865, 1.36, 0),
      new THREE.Vector3(-0.88, 1.1, 0),
      new THREE.Vector3(-0.835, 0.92, 0),
      new THREE.Vector3(-0.785, 0.84, 0),
    ],
    false,
    "centripetal"
  );
  const handle = strapTube(handleCurve, lowRes ? 24 : 80, lowRes ? 8 : 24, 0.072, 0.032);

  const end = spoutCurve.getPointAt(1);
  const tan = spoutCurve.getTangentAt(1);
  return { spout, handle, spoutEnd: end, spoutTangent: tan };
}

/* -------------------------------------------------------------------------- */
/* textures                                                                    */
/* -------------------------------------------------------------------------- */

function dataTexture(data, w, h, { srgb = false, repeatV = false, aniso = 8 } = {}) {
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = repeatV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = aniso;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormal(h, W, H, strength) {
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const x0 = (x - 1 + W) % W;
      const x1 = (x + 1) % W;
      const dx = (h[y * W + x1] - h[y * W + x0]) * strength;
      const dy = (h[y1 * W + x] - h[y0 * W + x]) * strength;
      const l = Math.hypot(dx, dy, 1);
      const k = (y * W + x) * 4;
      out[k] = (-dx / l * 0.5 + 0.5) * 255;
      out[k + 1] = (-dy / l * 0.5 + 0.5) * 255;
      out[k + 2] = (1 / l * 0.5 + 0.5) * 255;
      out[k + 3] = 255;
    }
  }
  return out;
}

function newCanvas(W, H) {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  return { cv, ctx };
}

/** feature layers drawn with Canvas2D, read back as RGBA intensities */
function drawFeatures(kiln, spec, prof, ri, W, H) {
  if (kiln !== "jian" && kiln !== "ding") return null;
  const { ctx } = newCanvas(W, H);
  ctx.globalCompositeOperation = "lighter";
  const rnd = mulberry32(spec.seed + 9);
  const rimRow = (prof.sRim / prof.L) * H;

  const drawWrapped = (fn) => {
    for (const off of [-W, 0, W]) fn(off);
  };

  if (kiln === "jian") {
    const gsRow = (prof.sGs / prof.L) * H;
    const innerBottomRow = H - 10;
    const streak = (x0, y0, len, dir) => {
      const red = rnd() < 0.62;
      const a = 0.12 + rnd() * 0.42;
      const w = 0.5 + rnd() * 1.4;
      const steps = Math.max(2, Math.floor(len / 7));
      const drift = [];
      let dx = 0;
      for (let k = 0; k <= steps; k++) {
        drift.push(dx);
        dx += (rnd() - 0.5) * 0.9;
      }
      const y1 = y0 + dir * len;
      const ch = red ? "255,0,0" : "0,255,0";
      const grad = ctx.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, `rgba(${ch},${a * 0.35})`);
      grad.addColorStop(0.2, `rgba(${ch},${a})`);
      grad.addColorStop(1, `rgba(${ch},0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = w;
      drawWrapped((off) => {
        const xs = x0 + off;
        if (xs < -20 || xs > W + 20) return;
        ctx.beginPath();
        ctx.moveTo(xs, y0);
        for (let k = 1; k <= steps; k++) ctx.lineTo(xs + drift[k], y0 + (dir * len * k) / steps);
        ctx.stroke();
      });
    };
    const outerSpan = rimRow - gsRow;
    for (let i = 0; i < 2800; i++) {
      streak(rnd() * W, rimRow - rnd() * 10, outerSpan * (0.12 + 0.88 * Math.pow(rnd(), 0.8)), -1);
    }
    const innerSpan = Math.max(20, innerBottomRow - rimRow);
    for (let i = 0; i < 2800; i++) {
      streak(rnd() * W, rimRow + rnd() * 10, innerSpan * (0.2 + 0.8 * rnd()), 1);
    }
  }

  if (kiln === "ding") {
    // tear marks (泪痕): thick glaze runs, G channel
    for (let i = 0; i < 70; i++) {
      const x0 = rnd() * W;
      const y0 = rowForY(ri, 0.45 + rnd() * 1.2, 0);
      const len = 30 + rnd() * 110;
      const w = 2.5 + rnd() * 5;
      const grad = ctx.createLinearGradient(0, y0, 0, y0 - len);
      grad.addColorStop(0, "rgba(0,255,0,0)");
      grad.addColorStop(1, `rgba(0,255,0,${0.35 + rnd() * 0.3})`);
      ctx.strokeStyle = grad;
      ctx.fillStyle = "rgba(0,255,0,0.35)";
      ctx.lineWidth = w;
      drawWrapped((off) => {
        const xs = x0 + off;
        if (xs < -20 || xs > W + 20) return;
        ctx.beginPath();
        ctx.moveTo(xs, y0);
        ctx.lineTo(xs + (rnd() - 0.5) * 2, y0 - len);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(xs, y0 - len, w * 0.75, w * 1.1, 0, 0, TAU);
        ctx.fill();
      });
    }
    // carved lotus (刻花莲瓣), B channel
    ctx.filter = "blur(1.1px)";
    ctx.strokeStyle = "rgba(0,0,255,1)";
    const rB = rowForY(ri, 0.34, 0);
    const rT = rowForY(ri, 1.0, 0);
    const rT2 = rowForY(ri, 0.8, 0);
    const petals = 10;
    const w = W / petals;
    const petal = (cx, top, lw) => {
      const hgt = top - rB;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx, rB);
      ctx.bezierCurveTo(cx - w * 0.62, rB + hgt * 0.25, cx - w * 0.36, top - hgt * 0.1, cx, top);
      ctx.bezierCurveTo(cx + w * 0.36, top - hgt * 0.1, cx + w * 0.62, rB + hgt * 0.25, cx, rB);
      ctx.stroke();
      ctx.lineWidth = lw * 0.38;
      ctx.beginPath();
      ctx.moveTo(cx, rB + 8);
      ctx.lineTo(cx, top - 16);
      ctx.moveTo(cx, rB + hgt * 0.3);
      ctx.quadraticCurveTo(cx - w * 0.14, rB + hgt * 0.5, cx - w * 0.2, rB + hgt * 0.7);
      ctx.moveTo(cx, rB + hgt * 0.3);
      ctx.quadraticCurveTo(cx + w * 0.14, rB + hgt * 0.5, cx + w * 0.2, rB + hgt * 0.7);
      ctx.stroke();
    };
    for (let k = 0; k < petals; k++) {
      drawWrapped((off) => {
        petal(k * w + off, rT2, 3.2);
        petal((k + 0.5) * w + off, rT, 4.6);
      });
    }
    ctx.filter = "none";
  }

  return ctx.getImageData(0, 0, W, H).data;
}

function genGlazeMaps(kiln, spec, prof, aniso) {
  const W = TEX;
  const H = TEX;
  const ri = rowInfo(prof, H);
  const feat = drawFeatures(kiln, spec, prof, ri, W, H);
  const color = new Uint8Array(W * H * 4);
  const rough = new Uint8Array(W * H * 4);
  const height = new Float32Array(W * H);
  const seed = spec.seed;
  const fvA = Math.max(1, prof.aspect);

  let crackA = null;
  let crackB = null;
  if (kiln === "ru") {
    crackA = makeCellField(26, Math.max(6, Math.round(26 * prof.aspect)), seed + 1);
    crackB = makeCellField(66, Math.max(10, Math.round(66 * prof.aspect)), seed + 2);
  }
  const ribs = spec.ribs ? spec.ribs.ys : [];
  const c = new Float32Array(3);
  const set = (a) => {
    c[0] = a[0];
    c[1] = a[1];
    c[2] = a[2];
  };
  const mix = (a, t) => {
    if (t <= 0) return;
    t = Math.min(1, t);
    c[0] += (a[0] - c[0]) * t;
    c[1] += (a[1] - c[1]) * t;
    c[2] += (a[2] - c[2]) * t;
  };
  const mul = (k) => {
    c[0] *= k;
    c[1] *= k;
    c[2] *= k;
  };

  for (let r = 0; r < H; r++) {
    const y = ri.y[r];
    const side = ri.side[r];
    const sv = ri.s[r];
    const v = (r + 0.5) / H;
    const dRim = Math.abs(sv - prof.sRim);
    const rimT = 1 - smooth(0.012, 0.07, dRim);
    const dEdge = sv - prof.sGs;
    const pool = side === 0 ? 1 - smooth(0, 0.1, dEdge) : 0;

    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const i = r * W + x;
      const k = i * 4;
      const n1 = fbm(u, v, 7, 7 * fvA, 3, seed);
      const peel = vnoise(u * 190, v * 190 * fvA, 190, seed + 50);
      let ro = 0.2;
      let h = 0;

      if (kiln === "jian") {
        const fr = feat[k] / 255;
        const fg = feat[k + 1] / 255;
        set([22, 16, 13]);
        mul(0.82 + 0.36 * n1);
        mix([140, 88, 53], fr * 0.9);
        mix([152, 158, 168], fg * 0.72);
        mix([108, 64, 37], rimT * 0.92);
        mix([10, 10, 14], pool * 0.85);
        if (side === 1) mix([12, 11, 13], smooth(0.9, 0.35, y) * 0.6);
        ro = 0.085 + 0.05 * peel + 0.05 * (fr + fg) + 0.22 * rimT - 0.035 * pool;
        h = 0.32 * peel + 0.22 * Math.sin(y * 150 + n1 * 5) + 0.55 * (fr + fg) + 0.25 * rimT * peel + 0.6 * pool;
      } else if (kiln === "ru") {
        set([137, 171, 164]);
        mix([120, 154, 149], (1 - smooth(0.25, 1.0, y)) * 0.65);
        mul(0.955 + 0.09 * n1);
        mix([178, 191, 181], rimT * 0.65);
        const wu = u + 0.006 * (n1 - 0.5);
        const wv = v + 0.006 * (fbm(u, v, 9, 9 * fvA, 2, seed + 7) - 0.5);
        const ca = 1 - smooth(0.0, 0.06, crackA(wu, wv));
        const cb = 1 - smooth(0.0, 0.085, crackB(wu, wv));
        mix([96, 112, 100], ca * 0.42);
        mix([150, 140, 112], ca * 0.12);
        mix([112, 132, 124], cb * 0.24);
        ro = 0.26 + 0.05 * peel + 0.05 * ca + 0.04 * rimT;
        h = 0.1 * peel - 0.32 * ca - 0.12 * cb + 0.02 * Math.sin(y * 120);
      } else if (kiln === "ding") {
        const ft = feat[k + 1] / 255;
        const fc = feat[k + 2] / 255;
        set([237, 230, 216]);
        mul(0.982 + 0.034 * n1);
        mix([222, 214, 188], ft * 0.6);
        mix([212, 203, 178], fc * 0.62);
        mix([226, 216, 196], rimT * 0.4);
        ro = 0.125 + 0.04 * peel + 0.03 * ft + 0.04 * rimT;
        h = 0.08 * peel - 1.0 * fc + 0.35 * ft + 0.035 * Math.sin(y * 160 + n1 * 4);
      } else {
        set([84, 126, 116]);
        mix([68, 108, 98], (1 - smooth(0.2, 1.15, y)) * 0.55);
        mul(0.95 + 0.1 * n1);
        let crest = 0;
        if (side === 0) for (const ry of ribs) crest += Math.exp(-(((y - ry) / 0.0085) ** 2));
        mix([152, 184, 170], crest * 0.78);
        mix([140, 172, 158], rimT * 0.6);
        mix([56, 90, 82], pool * 0.6);
        ro = 0.08 + 0.04 * peel - 0.02 * pool + 0.03 * crest;
        h = 0.08 * peel + 0.06 * Math.sin(y * 120 + n1 * 4) + 0.5 * pool;
      }

      color[k] = clamp(c[0], 0, 255);
      color[k + 1] = clamp(c[1], 0, 255);
      color[k + 2] = clamp(c[2], 0, 255);
      color[k + 3] = 255;
      const rv = clamp(ro, 0.02, 1) * 255;
      rough[k] = rv;
      rough[k + 1] = rv;
      rough[k + 2] = rv;
      rough[k + 3] = 255;
      height[i] = h;
    }
  }

  const strength = kiln === "ding" ? 3.2 : 2.6;
  return {
    color: dataTexture(color, W, H, { srgb: true, aniso }),
    rough: dataTexture(rough, W, H, { aniso }),
    normal: dataTexture(heightToNormal(height, W, H, strength), W, H, { aniso }),
  };
}

function genClayMaps(kiln, spec, prof, plain, aniso) {
  const W = 512;
  const H = 512;
  const ri = plain ? null : rowInfo(prof, H);
  const pal = CLAY[kiln];
  const seed = spec.seed + (plain ? 300 : 200);
  const color = new Uint8Array(W * H * 4);
  const rough = new Uint8Array(W * H * 4);
  const height = new Float32Array(W * H);
  const c = [0, 0, 0];
  const mix = (a, t) => {
    t = clamp(t, 0, 1);
    c[0] += (a[0] - c[0]) * t;
    c[1] += (a[1] - c[1]) * t;
    c[2] += (a[2] - c[2]) * t;
  };

  for (let r = 0; r < H; r++) {
    const v = (r + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const i = r * W + x;
      const k = i * 4;
      const n = fbm(u, v, 10, 10, 3, seed);
      const g = hash2(x, r, seed);
      const kk = 0.88 + 0.24 * n;
      c[0] = pal.base[0] * kk;
      c[1] = pal.base[1] * kk;
      c[2] = pal.base[2] * kk;
      if (g > 0.982) mix(pal.light, 0.75);
      else if (g < 0.022) mix(pal.dark, 0.75);
      if (kiln === "jian") mix([90, 54, 34], 0.4 * smooth(0.42, 0.8, n));
      if (!plain) {
        const side = ri.side[r];
        const sv = ri.s[r];
        if (kiln === "longquan" && side === 0 && sv < prof.sGs + 0.01) {
          const b = Math.exp(-Math.max(0, prof.sGs - sv) / 0.07);
          mix([192, 106, 62], b * 0.78 * (0.7 + 0.6 * n));
        }
        if (kiln === "ru" && side === 0 && sv < prof.sGs + 0.01) {
          mix([170, 150, 128], 0.25 * n);
        }
      }
      color[k] = clamp(c[0], 0, 255);
      color[k + 1] = clamp(c[1], 0, 255);
      color[k + 2] = clamp(c[2], 0, 255);
      color[k + 3] = 255;
      const ro = clamp(0.87 + 0.09 * (n - 0.5) + (g > 0.982 ? 0.04 : 0), 0, 1) * 255;
      rough[k] = ro;
      rough[k + 1] = ro;
      rough[k + 2] = ro;
      rough[k + 3] = 255;
      height[i] = n * 0.7 + (g > 0.97 ? 0.55 : 0) - (g < 0.03 ? 0.45 : 0);
    }
  }
  return {
    color: dataTexture(color, W, H, { srgb: true, repeatV: plain, aniso }),
    rough: dataTexture(rough, W, H, { repeatV: plain, aniso }),
    normal: dataTexture(heightToNormal(height, W, H, 2.2), W, H, { repeatV: plain, aniso }),
  };
}

function genAOMap(spec, prof) {
  const W = 4;
  const H = 512;
  const ri = rowInfo(prof, H);
  const data = new Uint8Array(W * H * 4);
  for (let r = 0; r < H; r++) {
    const y = ri.y[r];
    let ao = 1;
    if (ri.side[r] === 0) {
      ao *= 1 - 0.36 * (1 - smooth(0, 0.26, y));
      if (ri.x[r] < spec.footR - 0.03 && y < 0.1) ao *= 0.55;
    } else {
      const depth = prof.H - y;
      ao *= 1 - spec.innerAO[0] * smooth(0.0, spec.innerAO[1], depth);
    }
    const val = clamp(ao, 0, 1) * 255;
    for (let x = 0; x < W; x++) {
      const k = (r * W + x) * 4;
      data[k] = val;
      data[k + 1] = val;
      data[k + 2] = val;
      data[k + 3] = 255;
    }
  }
  return dataTexture(data, W, H);
}

function genFoamMaps(spec, aniso) {
  const W = 512;
  const H = 512;
  const seed = spec.seed + 500;
  const cellA = makeCellField(120, 20, seed);
  const cellB = makeCellField(260, 42, seed + 1);
  const color = new Uint8Array(W * H * 4);
  const rough = new Uint8Array(W * H * 4);
  const height = new Float32Array(W * H);
  const ao = new Uint8Array(4 * H * 4);
  for (let r = 0; r < H; r++) {
    const v = (r + 0.5) / H;
    const edge = smooth(0.84, 1.0, v);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const i = r * W + x;
      const k = i * 4;
      const n = fbm(u, v, 9, 3, 3, seed);
      const eA = cellA(u, v);
      const eB = cellB(u, v);
      const wall = Math.max(1 - smooth(0, 0.16, eA), 0.6 * (1 - smooth(0, 0.14, eB)));
      const dome = smooth(0, 0.55, eA) * 0.7 + smooth(0, 0.5, eB) * 0.3;
      let R = 242;
      let G = 237;
      let B = 223;
      const tint = edge * 0.75 + 0.1 * n;
      R = lerp(R, 214, tint);
      G = lerp(G, 208, tint);
      B = lerp(B, 178, tint);
      const shade = 0.965 + 0.05 * n + 0.02 * wall - 0.02 * dome;
      color[k] = clamp(R * shade, 0, 255);
      color[k + 1] = clamp(G * shade, 0, 255);
      color[k + 2] = clamp(B * shade, 0, 255);
      color[k + 3] = 255;
      const ro = clamp(0.62 + 0.25 * wall - 0.1 * dome, 0, 1) * 255;
      rough[k] = ro;
      rough[k + 1] = ro;
      rough[k + 2] = ro;
      rough[k + 3] = 255;
      height[i] = dome * 0.9 + n * 0.2;
    }
    const a = clamp(1 - 0.32 * smooth(0.86, 1.0, v), 0, 1) * 255;
    for (let x = 0; x < 4; x++) {
      const k = (r * 4 + x) * 4;
      ao[k] = a;
      ao[k + 1] = a;
      ao[k + 2] = a;
      ao[k + 3] = 255;
    }
  }
  return {
    color: dataTexture(color, W, H, { srgb: true, aniso }),
    rough: dataTexture(rough, W, H, { aniso }),
    normal: dataTexture(heightToNormal(height, W, H, 2.4), W, H, { aniso }),
    ao: dataTexture(ao, 4, H),
  };
}

function radialAlphaTexture(stops) {
  const S = 256;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function softboxTexture() {
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.6, "#f4f4f4");
  g.addColorStop(0.86, "#8a8a8a");
  g.addColorStop(1, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* studio IBL                                                                  */
/* -------------------------------------------------------------------------- */

export function buildStudioEnvironment(renderer) {
  const env = new THREE.Scene();
  const disposables = [];

  const R = 30;
  const sphereGeo = new THREE.SphereGeometry(R, 64, 32);
  const pos = sphereGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0.96, 0.98, 0.97);
  const hor = new THREE.Color(0.56, 0.61, 0.6);
  const floor = new THREE.Color(0.17, 0.19, 0.18);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / R;
    if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.6));
    else c.copy(hor).lerp(floor, Math.pow(-y, 0.4));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  sphereGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sphereMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  env.add(new THREE.Mesh(sphereGeo, sphereMat));
  disposables.push(sphereGeo, sphereMat);

  const sbTex = softboxTexture();
  disposables.push(sbTex);
  const panel = (w, h, p, rgb, intensity, useMap = true) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(rgb[0], rgb[1], rgb[2]).multiplyScalar(intensity),
      map: useMap ? sbTex : null,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p[0], p[1], p[2]);
    m.lookAt(0, 0.6, 0);
    env.add(m);
    disposables.push(geo, mat);
  };

  panel(10, 10, [0, 13, 1.5], [1, 1, 1], 3.0); // large overhead softbox
  panel(2.8, 11, [-9.5, 4, 5.5], [1, 0.985, 0.96], 7.5); // key strip softbox
  panel(7, 6, [10, 2, 3.5], [1, 0.86, 0.7], 1.6); // warm window bounce card
  panel(9, 5, [2, 6.5, -11], [0.72, 0.85, 1.0], 1.9); // cool skylight fill
  panel(1.6, 9, [6.5, 3.5, -7.5], [1, 1, 1], 4.2); // rim kicker strip
  panel(6, 10, [10.5, 3.5, -3.5], [0, 0, 0], 1, false); // negative fill flag
  panel(5, 9, [-6.5, 2.5, -9], [0.01, 0.01, 0.01], 1, false); // negative fill flag
  panel(4, 6, [-10, 1.5, -1], [0.02, 0.02, 0.02], 1, false); // side flag

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.025);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return rt;
}

/* -------------------------------------------------------------------------- */
/* viewer                                                                      */
/* -------------------------------------------------------------------------- */

export class Vessel3DViewer {
  constructor(container) {
    this.container = container;
    this.kilnId = "jian";
    this.viewMode = "glaze";

    this._profiles = {};
    this._materials = {};
    this._visible = true;
    this._disposed = false;

    this.az = VESSELS.jian.azimuth;
    this.el = VESSELS.jian.elevation;
    this.scrollAz = 0;
    this.targetScrollAz = 0;
    this.velAz = 0;
    this.velEl = 0;
    this.goalAz = null;
    this.goalEl = null;
    this.zoom = 1;
    this.targetZoom = 1;
    this.fitDist = 6;
    this.target = new THREE.Vector3(0, 0.6, 0);
    this.targetGoal = this.target.clone();
    this.envRot = 0;
    this.targetEnvRot = 0;
    this.dragging = false;
    this.pointers = new Map();
    this.lastInteract = -1e9;
    this.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._extent = { maxR: 1.25, minY: 0, maxY: 1.4 };

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (err) {
      container.insertAdjacentHTML(
        "beforeend",
        '<p style="position:absolute;inset:auto 0 45% 0;text-align:center;color:#677774;font-size:.85rem">当前浏览器不支持 WebGL，无法显示三维器物</p>'
      );
      return;
    }

    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.98;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.style.display = "block";
    container.appendChild(r.domElement);
    this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);

    this.envRT = buildStudioEnvironment(r);
    this.scene.environment = this.envRT.texture;

    // key light aligned with the key strip softbox; casts the soft shadow
    this.keyBase = new THREE.Vector3(-4.4, 5.6, 3.6);
    this.keyLight = new THREE.DirectionalLight(0xfff5e8, 1.25);
    this.keyLight.position.copy(this.keyBase);
    this.keyLight.target.position.set(0, 0.6, 0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    const sc = this.keyLight.shadow.camera;
    sc.left = -2.8;
    sc.right = 2.8;
    sc.top = 2.8;
    sc.bottom = -2.8;
    sc.near = 1;
    sc.far = 18;
    this.keyLight.shadow.bias = -0.00025;
    this.keyLight.shadow.normalBias = 0.018;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight, this.keyLight.target);

    this._buildGround();

    this.vesselRoot = new THREE.Group();
    this.scene.add(this.vesselRoot);

    this.wireMat = new THREE.MeshBasicMaterial({
      color: "#2f5a52",
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    this.ghostMat = new THREE.MeshBasicMaterial({
      color: "#eef3f1",
      transparent: true,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    this._bindEvents();
    this._resize();
    this.loadVessel("jian");

    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    r.setAnimationLoop(this._loop);
  }

  /* ---------------- public API ---------------- */

  loadVessel(kilnId) {
    if (!this.renderer || !VESSELS[kilnId]) return;
    this.kilnId = kilnId;
    const spec = VESSELS[kilnId];
    if (this.viewMode !== "section") {
      this.goalAz = this.az + wrapAngle(spec.azimuth - this.az);
      this.goalEl = spec.elevation;
    }
    this.targetZoom = 1;
    this._rebuild();
  }

  setViewMode(mode) {
    if (!this.renderer) return;
    if (!["glaze", "wireframe", "section"].includes(mode)) return;
    this.viewMode = mode;
    if (mode === "section") {
      // cut plane faces -X: swing the camera round to look into the cutaway
      this.goalAz = this.az + wrapAngle(-Math.PI / 2 + 0.5 - this.az);
      this.goalEl = 0.28;
    } else {
      const spec = VESSELS[this.kilnId];
      this.goalAz = this.az + wrapAngle(spec.azimuth - this.az);
      this.goalEl = spec.elevation;
    }
    this._rebuild();
  }

  setLightAngle(deg) {
    // slider default is 42°, which maps to the designed studio orientation
    this.targetEnvRot = THREE.MathUtils.degToRad(Number(deg) - 42);
    this.lastInteract = performance.now();
  }

  setScrollProgress(p) {
    // 随页面滚动平滑偏转视角，不与用户手动拖拽冲突
    this.targetScrollAz = (p - 0.5) * 0.72;
  }

  setCameraPreset(preset) {
    if (!this.renderer) return;
    const spec = VESSELS[this.kilnId];
    this.lastInteract = performance.now();
    if (preset === "foot") {
      this.goalAz = this.az + wrapAngle(spec.azimuth + 0.4 - this.az);
      this.goalEl = -0.04;
      this.targetZoom = 0.88;
    } else if (preset === "rim") {
      this.goalAz = this.az + wrapAngle(spec.azimuth - this.az);
      this.goalEl = 1.08;
      this.targetZoom = 0.9;
    } else {
      this.goalAz = this.az + wrapAngle(spec.azimuth - this.az);
      this.goalEl = spec.elevation;
      this.targetZoom = 1;
    }
  }

  dispose() {
    this._disposed = true;
    if (!this.renderer) return;
    this.renderer.setAnimationLoop(null);
    this._ro?.disconnect();
    this._io?.disconnect();
    this._clearVessel();
    Object.values(this._materials).forEach((set) =>
      Object.values(set).forEach((m) => {
        ["map", "roughnessMap", "normalMap", "aoMap"].forEach((k) => m[k]?.dispose());
        m.dispose();
      })
    );
    this.envRT.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /* ---------------- scene construction ---------------- */

  _buildGround() {
    const plane = new THREE.PlaneGeometry(14, 14);
    plane.rotateX(-Math.PI / 2);
    this.shadowCatcher = new THREE.Mesh(
      plane,
      new THREE.ShadowMaterial({ color: 0x1b2725, opacity: 0.2, transparent: true, depthWrite: false })
    );
    this.shadowCatcher.position.y = -0.002;
    this.shadowCatcher.receiveShadow = true;
    // hard projected key shadow looked like CG and clipped the canvas; rely on
    // layered contact occlusion instead (self-shadowing stays enabled)
    this.shadowCatcher.visible = false;
    this._useCatcher = false;
    this.scene.add(this.shadowCatcher);

    const disc = new THREE.PlaneGeometry(1, 1);
    disc.rotateX(-Math.PI / 2);
    const tint = new THREE.Color("#2d2720");

    this.contactWide = new THREE.Mesh(
      disc,
      new THREE.MeshBasicMaterial({
        color: tint,
        map: radialAlphaTexture([[0, 0.38], [0.3, 0.26], [0.55, 0.12], [0.8, 0.03], [1, 0]]),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    this.contactWide.position.y = -0.0012;
    this.contactWide.renderOrder = 1;

    this.contactCore = new THREE.Mesh(
      disc,
      new THREE.MeshBasicMaterial({
        color: tint,
        map: radialAlphaTexture([[0, 0.92], [0.45, 0.8], [0.62, 0.32], [0.8, 0.06], [1, 0]]),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    this.contactCore.position.y = -0.0006;
    this.contactCore.renderOrder = 2;

    this.scene.add(this.contactWide, this.contactCore);
  }

  _profile(kilnId, lowRes) {
    const key = kilnId + (lowRes ? ":low" : ":high");
    if (!this._profiles[key]) {
      const spec = VESSELS[kilnId];
      this._profiles[key] = buildProfile(spec, lowRes ? 0.05 : spec.spacing);
    }
    return this._profiles[key];
  }

  _materialSet(kilnId) {
    if (this._materials[kilnId]) return this._materials[kilnId];
    const spec = VESSELS[kilnId];
    const prof = this._profile(kilnId, false);
    const aniso = this.aniso;
    const gm = genGlazeMaps(kilnId, spec, prof, aniso);
    const ao = genAOMap(spec, prof);
    const cm = genClayMaps(kilnId, spec, prof, false, aniso);
    const cap = genClayMaps(kilnId, spec, prof, true, aniso);
    const p = spec.glazeMat;

    const glaze = new THREE.MeshPhysicalMaterial({
      map: gm.color,
      roughnessMap: gm.rough,
      roughness: 1,
      metalness: 0,
      normalMap: gm.normal,
      normalScale: new THREE.Vector2(spec.normalScale, spec.normalScale),
      aoMap: ao,
      aoMapIntensity: 1,
      clearcoat: p.clearcoat,
      clearcoatRoughness: p.clearcoatRoughness,
      ior: p.ior,
      specularIntensity: 1,
      envMapIntensity: p.envMapIntensity,
    });
    if (p.clearcoat > 0) {
      glaze.clearcoatNormalMap = gm.normal;
      glaze.clearcoatNormalScale = new THREE.Vector2(p.clearcoatNormalScale, p.clearcoatNormalScale);
    }
    if (p.sheen) {
      glaze.sheen = p.sheen;
      glaze.sheenColor = new THREE.Color(p.sheenColor);
      glaze.sheenRoughness = p.sheenRoughness;
    }
    if (p.iridescence) {
      glaze.iridescence = p.iridescence;
      glaze.iridescenceIOR = p.iridescenceIOR;
      glaze.iridescenceThicknessRange = p.iridescenceThicknessRange;
    }

    const clay = new THREE.MeshPhysicalMaterial({
      map: cm.color,
      roughnessMap: cm.rough,
      roughness: 1,
      metalness: 0,
      normalMap: cm.normal,
      normalScale: new THREE.Vector2(spec.clayNormal, spec.clayNormal),
      aoMap: ao,
      clearcoat: 0,
      envMapIntensity: 0.85,
    });

    const capMat = new THREE.MeshStandardMaterial({
      map: cap.color,
      roughnessMap: cap.rough,
      roughness: 1,
      normalMap: cap.normal,
      normalScale: new THREE.Vector2(0.6, 0.6),
      side: THREE.DoubleSide,
      envMapIntensity: 0.8,
    });

    const set = { glaze, clay, cap: capMat };

    if (spec.foam) {
      const fm = genFoamMaps(spec, aniso);
      set.foam = new THREE.MeshPhysicalMaterial({
        map: fm.color,
        roughnessMap: fm.rough,
        roughness: 1,
        normalMap: fm.normal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        aoMap: fm.ao,
        sheen: 0.55,
        sheenColor: new THREE.Color("#ffffff"),
        sheenRoughness: 0.8,
        envMapIntensity: 0.9,
      });
    }
    if (spec.ewer) {
      set.attach = new THREE.MeshPhysicalMaterial({
        color: "#ece5d6",
        roughness: 0.15,
        clearcoat: p.clearcoat,
        clearcoatRoughness: p.clearcoatRoughness,
        ior: p.ior,
        sheen: p.sheen || 0,
        sheenColor: new THREE.Color(p.sheenColor || "#ffffff"),
        envMapIntensity: p.envMapIntensity,
      });
      set.spoutHole = new THREE.MeshStandardMaterial({ color: "#4a443a", roughness: 1 });
    }
    this._materials[kilnId] = set;
    return set;
  }

  _clearVessel() {
    while (this.vesselRoot.children.length) {
      const obj = this.vesselRoot.children.pop();
      obj.traverse((o) => o.geometry?.dispose());
    }
  }

  _rebuild() {
    this._clearVessel();
    const spec = VESSELS[this.kilnId];
    const mode = this.viewMode;
    const group = new THREE.Group();

    if (mode === "wireframe") {
      const prof = this._profile(this.kilnId, true);
      const deform = makeDeform(spec, prof.H);
      const geo = buildLathe(
        prof.n, 48, TAU,
        (j) => [prof.pts[j].x, prof.pts[j].y],
        (j) => prof.s[j] / prof.L,
        deform
      );
      const ghost = new THREE.Mesh(geo, this.ghostMat);
      const wire = new THREE.Mesh(geo, this.wireMat);
      wire.renderOrder = 3;
      group.add(ghost, wire);
      if (spec.ewer) {
        const at = buildEwerAttachments(true);
        group.add(new THREE.Mesh(at.handle, this.ghostMat));
        const w = new THREE.Mesh(at.handle, this.wireMat);
        w.renderOrder = 3;
        group.add(w);
      }
      this.contactCore.material.opacity = 0.45;
      this.contactWide.material.opacity = 0.45;
      this.shadowCatcher.visible = false;
    } else {
      const prof = this._profile(this.kilnId, false);
      const mats = this._materialSet(this.kilnId);
      const deform = makeDeform(spec, prof.H);
      const section = mode === "section";
      const phi = section ? Math.PI : TAU;
      const seg = section ? 96 : 176;

      const body = new THREE.Mesh(
        buildLathe(
          prof.n, seg, phi,
          (j) => [prof.pts[j].x, prof.pts[j].y],
          (j) => prof.s[j] / prof.L,
          deform
        ),
        mats.clay
      );

      const seedDrip = spec.seed + 31;
      const drip = (th) => {
        if (!spec.drip) return 0;
        const u = th / TAU;
        const a = vnoise(u * 18, 3.3, 18, seedDrip);
        const b = vnoise(u * 47, 7.1, 47, seedDrip + 3);
        return spec.drip * (0.22 + 0.78 * Math.pow(a, 2.2)) * (0.7 + 0.6 * b);
      };
      const gsI = prof.gs;
      const glazeRows = prof.n - gsI;
      const glazePointAt = (j, th) => {
        const sk = prof.s[gsI + j];
        const e = sk - prof.sGs;
        const w = 1 - smooth(0, 0.2, e);
        const q = sampleProfile(prof, Math.max(0, sk - drip(th) * w));
        const taper = 0.15 + 0.85 * smooth(0, 0.016, e);
        const bead = 1 + spec.bead * Math.exp(-(((e - 0.022) / 0.013) ** 2));
        const t = spec.glazeThickness * taper * bead;
        return [Math.max(0, q.x + q.nx * t), q.y + q.ny * t];
      };
      const glaze = new THREE.Mesh(
        buildLathe(glazeRows, seg, phi, glazePointAt, (j) => prof.s[gsI + j] / prof.L, deform),
        mats.glaze
      );

      for (const m of [body, glaze]) {
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
      }

      if (section) {
        for (const th of [0, Math.PI]) {
          const cap = new THREE.Mesh(buildSectionCap(prof, th, deform), mats.cap);
          cap.receiveShadow = true;
          group.add(cap);
        }
      }

      if (spec.ewer && !section) {
        const at = buildEwerAttachments(false);
        const m = new THREE.Mesh(at.handle, mats.attach);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
      }

      this.contactCore.material.opacity = 1;
      this.contactWide.material.opacity = 1;
      this.shadowCatcher.visible = this._useCatcher;
    }

    this.vesselRoot.add(group);

    // shadows + framing
    const prof = this._profile(this.kilnId, false);
    let maxR = prof.maxR;
    if (spec.ewer) maxR = Math.max(maxR, 0.98);
    this.contactCore.scale.setScalar(spec.footR * 2 * 1.55);
    this.contactWide.scale.setScalar(prof.maxR * 2 * 1.45);
    const box = new THREE.Box3().setFromObject(group);
    this._extent = {
      maxR: Math.max(maxR, Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z)),
      minY: Math.min(0, box.min.y),
      maxY: box.max.y,
    };
    this._refit();
  }

  _refit() {
    const e = this._extent;
    const cy = (e.minY + e.maxY) * 0.48;
    this.targetGoal.set(0, cy, 0);
    const halfH = (e.maxY - e.minY) * 0.5 * 1.06;
    let R = Math.hypot(e.maxR * 1.05, halfH);
    R = Math.max(R, Math.hypot(e.maxR * 1.25, cy));
    const aspect = this.camera.aspect || 1;
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const t = Math.min(tanV, tanV * aspect);
    this.fitDist = (R / Math.sin(Math.atan(t))) * 1.04;
  }

  /* ---------------- interaction ---------------- */

  _bindEvents() {
    const el = this.renderer.domElement;
    el.style.touchAction = "none";
    this.container.style.userSelect = "none";
    this.container.style.webkitUserSelect = "none";

    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.goalAz = null;
      this.goalEl = null;
      this.velAz = 0;
      this.velEl = 0;
      this.lastInteract = performance.now();
    });

    el.addEventListener("pointermove", (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      if (this.pointers.size === 1) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        this.velAz = -dx * 0.0062;
        this.velEl = dy * 0.0042;
        this.az += this.velAz;
        this.el += this.velEl;
      } else if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        const before = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        prev.x = e.clientX;
        prev.y = e.clientY;
        const after = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (before > 0 && after > 0) {
          this.targetZoom = clamp(this.targetZoom * (before / after), 0.55, 1.7);
        }
      }
      prev.x = e.clientX;
      prev.y = e.clientY;
      this.lastInteract = performance.now();
    });

    const end = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) this.dragging = false;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);

    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.targetZoom = clamp(this.targetZoom * Math.exp(e.deltaY * 0.0011), 0.55, 1.7);
        this.lastInteract = performance.now();
      },
      { passive: false }
    );

    this._ro = new ResizeObserver(() => {
      window.requestAnimationFrame(() => this._resize());
    });
    this._ro.observe(this.container);

    if ("IntersectionObserver" in window) {
      this._io = new IntersectionObserver((entries) => {
        this._visible = entries.some((en) => en.isIntersecting);
      });
      this._io.observe(this.container);
    }
  }

  _resize() {
    if (this._disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._refit();
  }

  /* ---------------- frame loop ---------------- */

  _loop() {
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this._visible) return;
    const now = performance.now();
    const f = 1 - Math.exp(-dt * 6.5);

    if (!this.dragging) {
      this.az += this.velAz;
      this.el += this.velEl;
      const decay = Math.pow(0.9, dt * 60);
      this.velAz *= decay;
      this.velEl *= decay;
      if (this.goalAz !== null) {
        const d = this.goalAz - this.az;
        this.az += d * f * 0.8;
        if (Math.abs(d) < 0.002) this.goalAz = null;
      }
      if (this.goalEl !== null) {
        const d = this.goalEl - this.el;
        this.el += d * f * 0.8;
        if (Math.abs(d) < 0.002) this.goalEl = null;
      }
      if (
        this.autoRotate &&
        this.viewMode !== "section" &&
        this.goalAz === null &&
        now - this.lastInteract > 5000
      ) {
        this.az += dt * 0.14;
      }
    }
    this.el = clamp(this.el, -0.06, 1.25);
    this.zoom += (this.targetZoom - this.zoom) * f;
    this.target.lerp(this.targetGoal, f);

    this.envRot += (this.targetEnvRot - this.envRot) * f;
    this.scene.environmentRotation.y = this.envRot;
    this.keyLight.position.copy(this.keyBase).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.envRot);

    const d = this.fitDist * this.zoom;
    this.scrollAz += (this.targetScrollAz - this.scrollAz) * f;
    const totalAz = this.az + this.scrollAz;
    const ce = Math.cos(this.el);
    this.camera.position.set(
      this.target.x + d * Math.sin(totalAz) * ce,
      this.target.y + d * Math.sin(this.el),
      this.target.z + d * Math.cos(totalAz) * ce
    );
    this.camera.lookAt(this.target);
    this.renderer.render(this.scene, this.camera);
  }
}

/* -------------------------------------------------------------------------- */
/* shared photorealistic Jian bowl builder for the 3D Diancha experience       */
/* -------------------------------------------------------------------------- */

export function createDianchaJianAssembly(aniso = 8) {
  const spec = VESSELS.jian;
  const prof = buildProfile(spec, spec.spacing);
  const deform = makeDeform(spec, prof.H);
  const gm = genGlazeMaps("jian", spec, prof, aniso);
  const ao = genAOMap(spec, prof);
  const cm = genClayMaps("jian", spec, prof, false, aniso);
  const fm = genFoamMaps(spec, aniso);
  const p = spec.glazeMat;

  const glazeMat = new THREE.MeshPhysicalMaterial({
    map: gm.color,
    roughnessMap: gm.rough,
    roughness: 1,
    metalness: 0,
    normalMap: gm.normal,
    normalScale: new THREE.Vector2(spec.normalScale, spec.normalScale),
    aoMap: ao,
    aoMapIntensity: 1,
    clearcoat: p.clearcoat,
    clearcoatRoughness: p.clearcoatRoughness,
    clearcoatNormalMap: gm.normal,
    clearcoatNormalScale: new THREE.Vector2(p.clearcoatNormalScale, p.clearcoatNormalScale),
    ior: p.ior,
    specularIntensity: 1,
    envMapIntensity: p.envMapIntensity,
    iridescence: p.iridescence,
    iridescenceIOR: p.iridescenceIOR,
    iridescenceThicknessRange: p.iridescenceThicknessRange,
  });

  const clayMat = new THREE.MeshPhysicalMaterial({
    map: cm.color,
    roughnessMap: cm.rough,
    roughness: 1,
    metalness: 0,
    normalMap: cm.normal,
    normalScale: new THREE.Vector2(spec.clayNormal, spec.clayNormal),
    aoMap: ao,
    clearcoat: 0,
    envMapIntensity: 0.85,
  });

  const foamMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#525847"),
    map: fm.color,
    roughnessMap: fm.rough,
    roughness: 1,
    normalMap: fm.normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: fm.ao,
    sheen: 0.6,
    sheenColor: new THREE.Color("#ffffff"),
    sheenRoughness: 0.78,
    envMapIntensity: 0.92,
  });

  const seg = 144;
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    buildLathe(prof.n, seg, TAU, (j) => [prof.pts[j].x, prof.pts[j].y], (j) => prof.s[j] / prof.L, deform),
    clayMat
  );

  const gsI = prof.gs;
  const glazeRows = prof.n - gsI;
  const glazePointAt = (j) => {
    const sk = prof.s[gsI + j];
    const e = sk - prof.sGs;
    const q = sampleProfile(prof, sk);
    const taper = 0.15 + 0.85 * smooth(0, 0.016, e);
    const bead = 1 + spec.bead * Math.exp(-(((e - 0.022) / 0.013) ** 2));
    const t = spec.glazeThickness * taper * bead;
    return [Math.max(0, q.x + q.nx * t), q.y + q.ny * t];
  };
  const glaze = new THREE.Mesh(
    buildLathe(glazeRows, seg, TAU, glazePointAt, (j) => prof.s[gsI + j] / prof.L, deform),
    glazeMat
  );

  // 动态茶汤/沫饽面（位于参考高度 1.0，运行时通过 scale/position 随七汤进度自然升高贴壁）
  const baseY = 0.98;
  const baseR = innerRadiusAt(prof, baseY) - spec.glazeThickness * 0.6;
  const rows = 36;
  const foamPoint = (j) => {
    const t = 1 - j / (rows - 1);
    const y = 0.012 * (1 - t * t) + 0.022 * Math.pow(smooth(0.8, 1, t), 1.5);
    return [t * baseR, y];
  };
  const foamGeo = buildLathe(rows, seg, TAU, foamPoint, (j) => 1 - j / (rows - 1), null);
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.position.y = 0.42;

  // 柔和接触阴影
  const disc = new THREE.PlaneGeometry(1, 1);
  disc.rotateX(-Math.PI / 2);
  const tint = new THREE.Color("#2d2720");
  const shadowWide = new THREE.Mesh(
    disc,
    new THREE.MeshBasicMaterial({
      color: tint,
      map: radialAlphaTexture([[0, 0.36], [0.32, 0.22], [0.62, 0.08], [1, 0]]),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  shadowWide.scale.setScalar(prof.maxR * 2.55);
  shadowWide.position.y = -0.0012;

  const shadowCore = new THREE.Mesh(
    disc,
    new THREE.MeshBasicMaterial({
      color: tint,
      map: radialAlphaTexture([[0, 0.9], [0.48, 0.72], [0.68, 0.25], [1, 0]]),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  shadowCore.scale.setScalar(spec.footR * 3.1);
  shadowCore.position.y = -0.0006;

  group.add(shadowWide, shadowCore, body, glaze, foamMesh);

  return {
    group,
    foamMesh,
    foamMat,
    prof,
    baseR,
    innerRadiusAt: (y) => innerRadiusAt(prof, y) - spec.glazeThickness * 0.6,
  };
}
