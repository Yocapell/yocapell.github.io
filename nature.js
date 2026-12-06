// ═════════════════════════════════════════════════════════════
//  Nature : arbres (chêne, bouleau, pin), buissons, herbe animée,
//  fleurs et rochers. Tout est instancié pour rester fluide.
// ═════════════════════════════════════════════════════════════
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function createNature(THREE, { scene, rand, terrainH, isMobile }) {
  // Carte d'herbe fauchée : 128×128 cases sur ±50 unités, 0 = intacte, 255 = rasée
  const CUT_N = 128, CUT_EXT = 50;
  const cutData = new Uint8Array(CUT_N * CUT_N);
  const cutTex = new THREE.DataTexture(cutData, CUT_N, CUT_N, THREE.RedFormat, THREE.UnsignedByteType);
  cutTex.magFilter = cutTex.minFilter = THREE.LinearFilter;
  cutTex.needsUpdate = true;
  const uniforms = { uTime: { value: 0 }, uDrone: { value: new THREE.Vector3(0, 99, 0) }, uCut: { value: cutTex } };

  // ── Bruit de valeur 3D (déterministe)
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const l = (a, b, t) => a + (b - a) * t;
    return l(
      l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
      l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
      w
    );
  }
  const fbm = (x, z) => noise(x, 0.5, z) * 0.6 + noise(x * 2.3, 1.7, z * 2.3) * 0.3 + noise(x * 5.1, 3.1, z * 5.1) * 0.1;

  function tex(w, h, draw, repeat) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  }

  // ── Textures
  // Grappe de feuilles (sur fond transparent)
  const leafTex = tex(256, 256, (c) => {
    for (let i = 0; i < 260; i++) {
      const a = rand() * Math.PI * 2, r = Math.pow(rand(), 0.7) * 108;
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      c.save();
      c.translate(x, y);
      c.rotate(rand() * Math.PI * 2);
      const L = 9 + rand() * 6;
      c.fillStyle = `hsl(${88 + rand() * 30}, ${38 + rand() * 22}%, ${30 + rand() * 26}%)`;
      c.beginPath();
      c.moveTo(-L, 0);
      c.quadraticCurveTo(0, -L * 0.55, L, 0);
      c.quadraticCurveTo(0, L * 0.55, -L, 0);
      c.fill();
      c.strokeStyle = 'rgba(20,30,10,0.25)';
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(-L * 0.8, 0); c.lineTo(L * 0.8, 0); c.stroke();
      c.restore();
    }
  });
  // Rameau d'aiguilles (le rameau part du bord gauche)
  const needleTex = tex(256, 128, (c, w, h) => {
    const cy = h / 2;
    for (let i = 0; i < 520; i++) {
      const t = rand();
      const x = 6 + t * (w - 14);
      const spread = (1 - t * 0.75) * (h * 0.46);
      const side = rand() > 0.5 ? 1 : -1;
      const len = spread * (0.45 + rand() * 0.55);
      c.strokeStyle = `hsl(${105 + rand() * 25}, ${30 + rand() * 20}%, ${16 + rand() * 22}%)`;
      c.lineWidth = 1.4 + rand();
      c.beginPath();
      c.moveTo(x, cy);
      c.lineTo(x + len * 0.55, cy + side * len);
      c.stroke();
    }
    c.strokeStyle = '#4a3a2a';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, cy); c.lineTo(w - 6, cy); c.stroke();
  });
  // Écorce
  const barkTex = tex(64, 256, (c, w, h) => {
    c.fillStyle = '#d8d2c8'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(40,30,20,${0.15 + rand() * 0.3})`;
      c.lineWidth = 1 + rand() * 2.5;
      const x = rand() * w;
      c.beginPath(); c.moveTo(x, rand() * h); c.lineTo(x + (rand() - 0.5) * 6, rand() * h); c.stroke();
    }
  }, [2, 1]);
  // Sol : herbe fine, touffes, un peu de terre
  const groundTex = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#dfe3cf'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      const x = rand() * w, y = rand() * h, r = 10 + rand() * 40;
      g.addColorStop(0, rand() > 0.75 ? 'rgba(150,120,80,0.16)' : `rgba(${rand() > 0.5 ? '255,255,230' : '60,80,30'},0.12)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
    }
    for (let i = 0; i < 9000; i++) {
      const x = rand() * w, y = rand() * h, a = -Math.PI / 2 + (rand() - 0.5) * 1.2, l = 3 + rand() * 6;
      c.strokeStyle = rand() > 0.5 ? `rgba(60,85,30,${0.12 + rand() * 0.2})` : `rgba(240,245,200,${0.1 + rand() * 0.18})`;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  }, [140, 140]);

  // ── Shaders : vent, souffle du drone, éclairage doux des feuillages
  const WIND_TREE = `
    { float sw = sin(uTime * 1.3 + mvPosition.x * 0.15 + mvPosition.z * 0.1);
      float k = max(position.y, 0.0);
      mvPosition.x += sw * 0.035 * k;
      mvPosition.z += cos(uTime * 1.1 + mvPosition.x * 0.12) * 0.025 * k;
      #ifdef LEAVES
      mvPosition.xyz += vec3(sin(uTime * 3.7 + position.x * 3.0 + position.z * 2.0), 0.0, cos(uTime * 3.1 + position.y * 2.0)) * 0.025 * k * 0.4;
      #endif
    }`;
  const WIND_GRASS = `
    { float gh = position.y;
      vec2 bp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      float cut = texture2D(uCut, bp / 100.0 + 0.5).r;
      float by = instanceMatrix[3][1];
      mvPosition.y = by + (mvPosition.y - by) * (1.0 - 0.93 * cut);
      gh *= 1.0 - 0.93 * cut;
      vCut = cut;
      float w = sin(uTime * 1.8 + bp.x * 0.25 + bp.y * 0.2) * 0.6 + sin(uTime * 3.1 + bp.x * 0.9 - bp.y * 0.7) * 0.25;
      mvPosition.x += w * gh * gh * 0.55;
      mvPosition.z += w * gh * gh * 0.25;
      vec2 dd = bp - uDrone.xz;
      float dl = length(dd);
      float f = (1.0 - smoothstep(0.3, 2.6, dl)) * (1.0 - smoothstep(2.6, 5.0, uDrone.y));
      mvPosition.xz += (dd / max(dl, 0.001)) * f * gh * (0.9 + 0.15 * sin(uTime * 30.0 + bp.x * 7.0));
      mvPosition.y -= f * gh * 0.35;
    }`;
  function patch(material, wind, defines = {}) {
    material.defines = { ...(material.defines || {}), ...defines };
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uniforms.uTime;
      sh.uniforms.uDrone = uniforms.uDrone;
      sh.uniforms.uCut = uniforms.uCut;
      sh.vertexShader = 'uniform float uTime;\nuniform vec3 uDrone;\nuniform sampler2D uCut;\nvarying float vCut;\n' + sh.vertexShader.replace(
        '#include <project_vertex>',
        THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', wind + '\nmvPosition = modelViewMatrix * mvPosition;')
      );
      // feuilles et herbe : même éclairage des deux côtés (normales « en boule »)
      // herbe fauchée : chaume plus clair et jaunâtre
      sh.fragmentShader = 'varying float vCut;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n#ifdef GRASS\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.74, 0.42), vCut * 0.75);\n#endif'
      );
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace(/normal\s*\*=\s*faceDirection;/g, '')
      );
    };
    material.customProgramCacheKey = () => wind.length + JSON.stringify(defines);
    return material;
  }

  const barkMat = patch(new THREE.MeshStandardMaterial({ map: barkTex, vertexColors: true, roughness: 1, metalness: 0 }), WIND_TREE);
  const leafMat = patch(new THREE.MeshStandardMaterial({ map: leafTex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 }), WIND_TREE, { LEAVES: 1 });
  const needleMat = patch(new THREE.MeshStandardMaterial({ map: needleTex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }), WIND_TREE, { LEAVES: 1 });

  // ── Géométrie
  const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  function finalize(g) {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    return g;
  }
  function branch(a, b, r0, r1, col) {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 7, 3, true);
    g.translate(0, len / 2, 0);
    _q.setFromUnitVectors(UP, _v.copy(b).sub(a).normalize());
    g.applyQuaternion(_q);
    g.translate(a.x, a.y, a.z);
    const out = finalize(g);
    const p = out.attributes.position, c = out.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = col(p.getX(i), y, p.getZ(i));
      c.setXYZ(i, k[0], k[1], k[2]);
    }
    out.computeVertexNormals();
    return out;
  }
  // Une carte de feuillage, normales tournées vers l'extérieur de la couronne
  function card(w, h, pos, rot, center, radius, shade, offsetX = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    if (offsetX) g.translate(offsetX, 0, 0);
    g.applyQuaternion(rot);
    g.translate(pos.x, pos.y, pos.z);
    const out = finalize(g);
    const p = out.attributes.position, n = out.attributes.normal, c = out.attributes.color;
    for (let i = 0; i < p.count; i++) {
      _v.set(p.getX(i), p.getY(i), p.getZ(i));
      _n.copy(_v).sub(center).divideScalar(radius);
      _n.y = _n.y * 0.8 + 0.35;
      _n.normalize();
      n.setXYZ(i, _n.x, _n.y, _n.z);
      const k = shade(_v, center, radius);
      c.setXYZ(i, k, k, k);
    }
    return out;
  }
  const randRot = () => _q.setFromEuler(new THREE.Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3)).clone();
  // Ombre douce : plus sombre vers l'intérieur et le bas de la couronne
  const crownShade = (v, c, r) => {
    const d = Math.min(1, v.distanceTo(c) / r);
    const up = THREE.MathUtils.clamp((v.y - c.y) / r * 0.5 + 0.5, 0, 1);
    return 0.45 + 0.35 * d + 0.3 * up;
  };

  function oak() {
    const H = 2.0 + rand() * 0.9;
    const barkCol = () => [0.55, 0.45, 0.38];
    const wood = [branch(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, H, 0), 0.26, 0.15, barkCol)];
    const center = new THREE.Vector3(0, H + 1.3, 0);
    const blobs = [];
    const nb = 5 + ((rand() * 3) | 0);
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2 + rand() * 0.6;
      const r = i === 0 ? 0 : 0.9 + rand() * 0.5;
      const b = new THREE.Vector3(Math.cos(a) * r, H + 0.9 + rand() * 1.3 + (i === 0 ? 0.6 : 0), Math.sin(a) * r);
      blobs.push([b, 0.85 + rand() * 0.45]);
      if (i) wood.push(branch(new THREE.Vector3(0, H * (0.75 + rand() * 0.2), 0), b, 0.11, 0.05, barkCol));
    }
    const leaves = [];
    for (const [b, br] of blobs) {
      for (let j = 0; j < 9; j++) {
        _v.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(br * Math.cbrt(rand()));
        leaves.push(card(1.25 + rand() * 0.5, 1.25 + rand() * 0.5, _v.clone().add(b), randRot(), center, 2.3, crownShade));
      }
    }
    return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves), mat: leafMat };
  }
  function birch() {
    const H = 3.6 + rand() * 1.0;
    const barkCol = (x, y, z) => (noise(x * 4, y * 3.5, z * 4) > 0.68 ? [0.18, 0.17, 0.16] : [0.95, 0.94, 0.9]);
    const wood = [branch(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3((rand() - 0.5) * 0.3, H + 1.2, (rand() - 0.5) * 0.3), 0.14, 0.05, barkCol)];
    const center = new THREE.Vector3(0, H + 0.6, 0);
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      wood.push(branch(new THREE.Vector3(0, H * (0.55 + i * 0.12), 0), new THREE.Vector3(Math.cos(a) * 0.9, H * (0.55 + i * 0.12) + 0.8, Math.sin(a) * 0.9), 0.05, 0.02, barkCol));
    }
    const leaves = [];
    for (let j = 0; j < 36; j++) {
      _v.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      _v.multiply(new THREE.Vector3(1.05, 1.8, 1.05)).multiplyScalar(Math.cbrt(rand()));
      leaves.push(card(0.9 + rand() * 0.35, 0.9 + rand() * 0.35, _v.clone().add(center), randRot(), center, 1.9, (v, c, r) => crownShade(v, c, r) * 1.08));
    }
    return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves), mat: leafMat };
  }
  function pine() {
    const H = 6.4 + rand() * 1.6;
    const wood = [branch(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, H, 0), 0.22, 0.04, () => [0.5, 0.4, 0.33])];
    const center = new THREE.Vector3(0, H * 0.45, 0);
    const leaves = [];
    const levels = 7;
    for (let l = 0; l < levels; l++) {
      const t = l / (levels - 1);
      const y = 1.3 + t * (H - 1.6);
      const len = 0.35 + 2.0 * Math.pow(1 - t, 1.1);
      const k = 5 + ((rand() * 2) | 0);
      for (let i = 0; i < k; i++) {
        const a = (i / k) * Math.PI * 2 + rand() * 0.5 + l * 0.7;
        for (const roll of [-0.45, 0.45]) {
          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + roll, 0, 0));
          const droop = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.3 - rand() * 0.2);
          const yaw = new THREE.Quaternion().setFromAxisAngle(UP, a);
          const rot = yaw.multiply(droop).multiply(q);
          leaves.push(card(len, len * 0.6, new THREE.Vector3(0, y, 0), rot, new THREE.Vector3(0, y - 0.6, 0), len + 0.4,
            (v) => 0.55 + 0.45 * Math.min(1, Math.hypot(v.x, v.z) / (len + 0.01)) * (0.85 + 0.15 * t), len / 2));
        }
      }
    }
    // pointe
    for (let i = 0; i < 2; i++) {
      const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * Math.PI / 2, Math.PI / 2));
      leaves.push(card(1.2, 0.5, new THREE.Vector3(0, H - 0.1, 0), rot, center, H, () => 1));
    }
    return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves), mat: needleMat };
  }
  function bush() {
    const center = new THREE.Vector3(0, 0.45, 0);
    const leaves = [];
    for (let j = 0; j < 20; j++) {
      _v.set(rand() - 0.5, (rand() - 0.2) * 0.6, rand() - 0.5).normalize().multiplyScalar(0.75 * Math.cbrt(rand()));
      _v.y = Math.max(_v.y, -0.3);
      leaves.push(card(0.8 + rand() * 0.3, 0.8 + rand() * 0.3, _v.clone().add(center), randRot(), center, 1, crownShade));
    }
    return { wood: null, leaves: mergeGeometries(leaves), mat: leafMat };
  }

  const SPECIES = { oak, birch, pine, bush };
  const TINTS = {
    oak: [0x9fbf6a, 0xb7c76a, 0x8db35e, 0xc9c46a],
    birch: [0xc3d77a, 0xd3dc80, 0xb5cf72],
    pine: [0x7d9a68, 0x8aa06e, 0x6f8c60],
    bush: [0x8fb05c, 0xa5b864, 0x7fa258],
  };
  const variants = {};
  for (const [name, fn] of Object.entries(SPECIES)) variants[name] = [0, 1, 2].map(() => ({ ...fn(), items: [] }));

  const d = new THREE.Object3D(), tc = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  // Hauteur du sommet et rayon de la couronne (à l'échelle 1), pour les oiseaux et les collisions
  for (const list of Object.values(variants)) for (const v of list) {
    v.leaves.computeBoundingBox();
    const b = v.leaves.boundingBox;
    v.top = b.max.y;
    v.crownY = (b.min.y + b.max.y) / 2;
    v.crownR = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) * 0.45;
  }
  const trees = [];
  function plant(species, x, z, s = 1, y = terrainH(x, z)) {
    const v = variants[species][(rand() * 3) | 0];
    const t = {
      species, v, x, y, z, s, sy: s * (0.92 + rand() * 0.16), r: rand() * Math.PI * 2,
      col: TINTS[species][(rand() * TINTS[species].length) | 0], refs: [], shake: 0, age: 0, cool: 0, ax: 0, az: 0,
    };
    v.items.push(t);
    trees.push(t);
    return t;
  }
  function treeMatrix(t, ax = 0, az = 0) {
    d.position.set(t.x, t.y, t.z);
    d.rotation.set(ax, t.r, az, 'YXZ');
    d.scale.set(t.s, t.sy, t.s);
    d.updateMatrix();
    return d.matrix;
  }
  let built = false;
  function finish() {
    if (built) return;
    built = true;
    for (const list of Object.values(variants)) {
      for (const v of list) {
        if (!v.items.length) continue;
        // seuls les arbres dans le champ des ombres du soleil en projettent
        const near = v.items.filter((t) => Math.max(Math.abs(t.x), Math.abs(t.z)) < 48);
        const far = v.items.filter((t) => Math.max(Math.abs(t.x), Math.abs(t.z)) >= 48);
        for (const [items, shadow] of [[near, true], [far, false]]) {
          if (!items.length) continue;
          const parts = [[v.leaves, v.mat, true]];
          if (v.wood) parts.push([v.wood, barkMat, false]);
          for (const [geo, m, tint] of parts) {
            const im = new THREE.InstancedMesh(geo, m, items.length);
            im.castShadow = shadow;
            im.receiveShadow = true;
            items.forEach((t, i) => {
              im.setMatrixAt(i, treeMatrix(t));
              if (tint) im.setColorAt(i, tc.setHex(t.col).lerp(white, 0.35));
              t.refs.push([im, i]);
            });
            im.computeBoundingSphere();
            scene.add(im);
          }
        }
      }
    }
    setupBirds();
  }
  // Centre et rayon de la couronne d'un arbre, en coordonnées monde
  const crownOf = (t) => [t.y + t.v.crownY * t.sy, t.v.crownR * t.s];
  function treeHit(p) {
    for (const t of trees) {
      if (Math.abs(p.x - t.x) > 3 || Math.abs(p.z - t.z) > 3) continue;
      const [cy, cr] = crownOf(t);
      const dy = (p.y - cy) * (t.species === 'pine' || t.species === 'birch' ? 0.6 : 1);
      if (Math.hypot(p.x - t.x, dy, p.z - t.z) < cr) return t;
    }
    return null;
  }
  // Secoue un arbre : il oscille, perd des feuilles et fait fuir les oiseaux
  function shakeTree(t, strength = 1) {
    t.shake = Math.max(t.shake, strength);
    t.age = 0;
    const a = rand() * Math.PI * 2;
    t.ax = Math.cos(a); t.az = Math.sin(a);
    const [cy, cr] = crownOf(t);
    const n = Math.round((t.species === 'bush' ? 5 : 14) * strength);
    const cols = t.species === 'pine' ? [0x5b6e3e, 0x7a6a40, 0x4d5f36] : t.species === 'birch' ? [0xc9d46a, 0xe2c84e, 0xa9c45a] : [0x7fa04a, 0xa9b84e, 0xd2a43c, 0x6f9442];
    for (let i = 0; i < n; i++) {
      const u = new THREE.Vector3((rand() - 0.5) * 2, (rand() - 0.5) * 1.4, (rand() - 0.5) * 2).multiplyScalar(cr * 0.7);
      emitBits(new THREE.Vector3(t.x + u.x, cy + u.y, t.z + u.z), 1, { color: cols[(rand() * cols.length) | 0], size: t.species === 'pine' ? 0.6 : 1, up: 0.5, spread: 0.8, life: 7 });
    }
    scare(t.x, t.z, 7);
  }

  // ── Petits débris : feuilles qui tombent en virevoltant, brins d'herbe coupés
  const BITS = isMobile ? 160 : 320;
  const bitMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.13), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }), BITS);
  bitMesh.frustumCulled = false;
  bitMesh.castShadow = false;
  const bits = Array.from({ length: BITS }, () => ({ live: false, p: new THREE.Vector3(), v: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3(), life: 0, age: 0, size: 1, rest: false }));
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < BITS; i++) { bitMesh.setMatrixAt(i, hidden); bitMesh.setColorAt(i, white); }
  scene.add(bitMesh);
  let bitCursor = 0;
  let floorAt = (x, z) => terrainH(x, z);
  function emitBits(pos, n, { color = 0x7fa04a, size = 1, up = 2, spread = 1.5, life = 5 } = {}) {
    for (let k = 0; k < n; k++) {
      const b = bits[bitCursor];
      bitCursor = (bitCursor + 1) % BITS;
      b.live = true; b.rest = false; b.age = 0; b.life = life * (0.7 + rand() * 0.6);
      b.size = size * (0.6 + rand() * 0.7);
      b.p.copy(pos);
      b.v.set((rand() - 0.5) * spread * 2, up * (0.5 + rand()), (rand() - 0.5) * spread * 2);
      b.rot.set(rand() * 6, rand() * 6, rand() * 6);
      b.spin.set((rand() - 0.5) * 8, (rand() - 0.5) * 8, (rand() - 0.5) * 8);
      bitMesh.setColorAt(bitCursor === 0 ? BITS - 1 : bitCursor - 1, tc.setHex(color).multiplyScalar(0.85 + rand() * 0.3));
    }
    bitMesh.instanceColor.needsUpdate = true;
  }
  function updateBits(t, dt) {
    let any = false;
    bits.forEach((b, i) => {
      if (!b.live) return;
      any = true;
      b.age += dt;
      if (!b.rest) {
        // chute freinée par l'air, avec un balancement de feuille morte
        b.v.y = Math.max(b.v.y - 6 * dt, -1.1);
        b.v.x += Math.sin(t * 3 + i) * 2.5 * dt;
        b.v.z += Math.cos(t * 2.3 + i * 1.7) * 2.5 * dt;
        b.v.x *= Math.exp(-1.5 * dt); b.v.z *= Math.exp(-1.5 * dt);
        b.p.addScaledVector(b.v, dt);
        b.rot.x += b.spin.x * dt; b.rot.y += b.spin.y * dt; b.rot.z += b.spin.z * dt;
        const f = floorAt(b.p.x, b.p.z) + 0.03;
        if (b.p.y < f) { b.p.y = f; b.rest = true; b.rot.x = -Math.PI / 2 + (rand() - 0.5) * 0.4; b.rot.z = 0; }
      }
      const fade = Math.min(1, (b.life - b.age) / 1.2);
      if (fade <= 0) { b.live = false; bitMesh.setMatrixAt(i, hidden); return; }
      d.position.copy(b.p);
      d.rotation.copy(b.rot);
      d.scale.setScalar(b.size * Math.max(0.01, fade));
      d.updateMatrix();
      bitMesh.setMatrixAt(i, d.matrix);
    });
    if (any) bitMesh.instanceMatrix.needsUpdate = true;
  }
  function updateTrees(t, dt, dronePos, droneSpeed) {
    for (const tr of trees) {
      if (tr.cool > 0) tr.cool -= dt;
      // le drone qui traverse une couronne la secoue (fort en boost)
      if (tr.cool <= 0 && tr.species !== 'bush' && Math.abs(dronePos.x - tr.x) < 3 && Math.abs(dronePos.z - tr.z) < 3) {
        const [cy, cr] = crownOf(tr);
        if (Math.hypot(dronePos.x - tr.x, dronePos.z - tr.z) < cr * 0.8 && Math.abs(dronePos.y - cy) < cr) {
          shakeTree(tr, droneSpeed > 7 ? 0.9 : 0.35);
          tr.cool = 1.2;
        }
      }
      if (tr.shake <= 0) continue;
      tr.age += dt;
      tr.shake *= Math.exp(-2.2 * dt);
      const a = Math.sin(tr.age * 16) * 0.09 * tr.shake;
      const m = tr.shake < 0.01 ? treeMatrix(tr) : treeMatrix(tr, a * tr.ax, a * tr.az);
      if (tr.shake < 0.01) tr.shake = 0;
      for (const [im, i] of tr.refs) { im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; }
    }
  }

  // ── Oiseaux : posés au sommet des arbres, ils s'envolent quand on approche
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x3b3a3c, roughness: 0.8, metalness: 0 });
  const birdMat2 = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8, metalness: 0 });
  const birds = [];
  let perches = [];
  function makeBird() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1, 0.85, 1.7), rand() > 0.5 ? birdMat : birdMat2);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), birdMat);
    head.position.set(0, 0.06, 0.13);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0a030 }));
    beak.position.set(0, 0.055, 0.2);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.1), birdMat);
    tail.position.set(0, 0.01, -0.17);
    const wings = [-1, 1].map((sd) => {
      const pivot = new THREE.Group();
      pivot.position.set(sd * 0.05, 0.03, 0);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.11), birdMat);
      w.position.x = sd * 0.11;
      pivot.add(w);
      g.add(pivot);
      return pivot;
    });
    g.add(body, head, beak, tail);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    return { g, wings, state: 'perch', perch: null, off: new THREE.Vector3(), v: new THREE.Vector3(), t: rand() * 10, idle: 4 + rand() * 20 };
  }
  function setupBirds() {
    perches = trees.filter((t) => t.species !== 'bush' && Math.max(Math.abs(t.x), Math.abs(t.z)) < 46);
    if (!perches.length) return;
    const flocks = isMobile ? 3 : 5;
    for (let f = 0; f < flocks; f++) {
      const p = perches[(rand() * perches.length) | 0];
      for (let i = 0; i < 4 + ((rand() * 3) | 0); i++) {
        const b = makeBird();
        land(b, p);
        b.g.position.copy(perchPos(b));
        birds.push(b);
      }
    }
  }
  const perchPos = (b) => new THREE.Vector3(b.perch.x, b.perch.y + b.perch.v.top * b.perch.sy - 0.15, b.perch.z).add(b.off);
  function land(b, p) {
    b.perch = p;
    b.state = 'fly';
    const a = rand() * Math.PI * 2, r = rand() * 0.5 * p.s;
    b.off.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
  function scare(x, z, radius) {
    // tout le groupe effrayé part ensemble vers un même arbre, loin de la menace
    let dest = null;
    for (const b of birds) {
      if (b.state !== 'perch' || Math.hypot(b.g.position.x - x, b.g.position.z - z) > radius) continue;
      if (!dest) {
        const far = perches.filter((p) => Math.hypot(p.x - x, p.z - z) > 12);
        const list = far.length ? far : perches;
        dest = list[(rand() * list.length) | 0];
      }
      land(b, dest);
      b.v.set((rand() - 0.5) * 2, 4 + rand() * 2, (rand() - 0.5) * 2);
    }
  }
  const _t = new THREE.Vector3(), _d = new THREE.Vector3();
  function updateBirds(t, dt, dronePos) {
    for (const b of birds) {
      b.t += dt;
      const g = b.g;
      if (b.state === 'perch') {
        if (Math.hypot(g.position.x - dronePos.x, g.position.z - dronePos.z) < 4 && Math.abs(g.position.y - dronePos.y) < 3.5) scare(g.position.x, g.position.z, 6);
        // petits mouvements de tête et sauts sur place
        b.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * 0.1));
        if (Math.sin(b.t * 1.3) > 0.97) g.rotation.y += dt * 4;
        b.idle -= dt;
        if (b.idle <= 0) { b.idle = 15 + rand() * 30; if (rand() > 0.6) scare(g.position.x, g.position.z, 0.1); }
        continue;
      }
      const target = perchPos(b);
      _d.copy(target).sub(g.position);
      const dist = _d.length(), flat = Math.hypot(_d.x, _d.z);
      _t.copy(_d).normalize().multiplyScalar(6.5);
      if (flat > 4) _t.y = (target.y + 5 - g.position.y) * 1.2; // vol en altitude, puis descente
      b.v.lerp(_t, 1 - Math.exp(-2.2 * dt));
      g.position.addScaledVector(b.v, dt);
      if (b.v.lengthSq() > 0.01) {
        const yaw = Math.atan2(b.v.x, b.v.z);
        g.rotation.set(-Math.atan2(b.v.y, Math.hypot(b.v.x, b.v.z)) * 0.6, yaw, 0, 'YXZ');
      }
      const flap = dist < 1.5 ? Math.sin(b.t * 30) * 0.9 : Math.sin(b.t * 22) * 0.8 + (b.v.y < -1 ? 0.6 : 0);
      b.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * flap));
      if (dist < 0.25) { b.state = 'perch'; g.position.copy(target); g.rotation.set(0, g.rotation.y, 0); }
    }
  }

  // ── Forêt autour de l'usine
  const HALF = 32;
  {
    const N = isMobile ? 220 : 400;
    let n = 0;
    for (let i = 0; i < 8000 && n < N; i++) {
      const a = rand() * Math.PI * 2, r = 36 + Math.pow(rand(), 1.4) * 95;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 1) continue;
      if (fbm(x * 0.05, z * 0.05) < 0.42) continue; // clairières
      const y = terrainH(x, z);
      if (y > 15) continue;
      const alt = y / 15, f = noise(x * 0.04, 9.1, z * 0.04);
      const sp = alt > 0.45 || f > 0.62 ? 'pine' : f < 0.36 ? 'birch' : rand() > 0.35 ? 'oak' : 'pine';
      plant(sp, x, z, 0.85 + rand() * 0.6, y);
      if (rand() > 0.7) plant('bush', x + (rand() - 0.5) * 4, z + (rand() - 0.5) * 4, 0.8 + rand() * 0.8);
      n++;
    }
  }

  // ── Rochers moussus
  function rockGeo() {
    let g = mergeVertices(new THREE.IcosahedronGeometry(1, 2).deleteAttribute('uv').deleteAttribute('normal'));
    const p = g.attributes.position;
    const o = rand() * 10;
    for (let i = 0; i < p.count; i++) {
      _v.set(p.getX(i), p.getY(i), p.getZ(i));
      const k = 0.75 + noise(_v.x * 1.6 + o, _v.y * 1.6, _v.z * 1.6) * 0.45 + noise(_v.x * 4 + o, _v.y * 4, _v.z * 4) * 0.12;
      _v.multiplyScalar(k);
      if (_v.y < -0.2) _v.y = -0.2 + (_v.y + 0.2) * 0.3;
      p.setXYZ(i, _v.x, _v.y, _v.z);
    }
    g.computeVertexNormals();
    const col = new Float32Array(p.count * 3), nn = g.attributes.normal;
    const stone = new THREE.Color(0x9a958b), moss = new THREE.Color(0x6f8a45), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const m = THREE.MathUtils.smoothstep(nn.getY(i) + (noise(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) - 0.5) * 0.6, 0.35, 0.8);
      cc.copy(stone).multiplyScalar(0.85 + noise(p.getX(i) * 6, p.getY(i) * 6, p.getZ(i) * 6) * 0.3).lerp(moss, m * 0.85);
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const rockVariants = [rockGeo(), rockGeo(), rockGeo()].map((geo) => ({ geo, items: [] }));
  function rock(x, z, s) { rockVariants[(rand() * 3) | 0].items.push([x, terrainH(x, z), z, s]); }
  for (let i = 0; i < 80; i++) {
    const a = rand() * Math.PI * 2, r = 36 + rand() * 90;
    rock(Math.cos(a) * r, Math.sin(a) * r, 0.6 + rand() * 2.2);
  }
  function finishRocks() {
    for (const v of rockVariants) {
      if (!v.items.length) continue;
      const im = new THREE.InstancedMesh(v.geo, rockMat, v.items.length);
      im.castShadow = im.receiveShadow = true;
      v.items.forEach(([x, y, z, s], i) => {
        d.position.set(x, y + s * 0.1, z);
        d.rotation.set(0, rand() * 6.3, 0);
        d.scale.set(s * (1 + rand() * 0.4), s * (0.6 + rand() * 0.3), s);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
      });
      scene.add(im);
    }
  }

  // ── Herbe : touffes de brins, colorées de la base (sombre) à la pointe (claire)
  function tuftGeo() {
    const pos = [], col = [];
    const base = new THREE.Color(0x40592a), tip = new THREE.Color(0xb4c46a), cc = new THREE.Color();
    for (let b = 0; b < 5; b++) {
      const a = rand() * Math.PI * 2, ox = (rand() - 0.5) * 0.3, oz = (rand() - 0.5) * 0.3;
      const h = 0.26 + rand() * 0.34, w = 0.035 + rand() * 0.025, lean = 0.08 + rand() * 0.16, la = rand() * Math.PI * 2;
      const dx = Math.cos(a), dz = Math.sin(a), lx = Math.cos(la) * lean, lz = Math.sin(la) * lean;
      const P = (t, side) => [ox + dx * w * (1 - t) * side + lx * t * t, h * t, oz + dz * w * (1 - t) * side + lz * t * t];
      const L0 = P(0, -1), R0 = P(0, 1), L1 = P(0.5, -1), R1 = P(0.5, 1), T = P(1, 0);
      const dry = rand() > 0.85 ? 0.35 : 0;
      for (const [v, t] of [[L0, 0], [R0, 0], [R1, 0.5], [L0, 0], [R1, 0.5], [L1, 0.5], [L1, 0.5], [R1, 0.5], [T, 1]]) {
        pos.push(...v);
        cc.copy(base).lerp(tip, t).lerp(new THREE.Color(0xc8b878), dry * t);
        col.push(cc.r, cc.g, cc.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return g;
  }
  const grassMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 }), WIND_GRASS, { GRASS: 1 });
  function grass(free, { count = isMobile ? 6000 : 15000, extent = 50 } = {}) {
    const geos = [tuftGeo(), tuftGeo(), tuftGeo()];
    const per = geos.map(() => []);
    for (let i = 0; i < count * 4 && per.reduce((a, b) => a + b.length, 0) < count; i++) {
      const x = (rand() - 0.5) * extent * 2, z = (rand() - 0.5) * extent * 2;
      const q = Math.max(Math.abs(x), Math.abs(z));
      // plus dense près de l'usine, en plaques plus loin
      if (q > HALF && rand() > 0.35) continue;
      const patchy = fbm(x * 0.09, z * 0.09);
      if (patchy < 0.32) continue;
      const y = terrainH(x, z);
      if (y > 8 || !free(x, z)) continue;
      per[(rand() * 3) | 0].push([x, y, z, 0.8 + patchy * 0.9 + rand() * 0.3]);
    }
    const tints = [0xffffff, 0xf0f4e0, 0xe4ecd0, 0xfff2d6].map((c) => new THREE.Color(c));
    geos.forEach((geo, gi) => {
      const items = per[gi];
      const im = new THREE.InstancedMesh(geo, grassMat, items.length);
      im.receiveShadow = true;
      im.castShadow = false;
      items.forEach(([x, y, z, s], i) => {
        d.position.set(x, y - 0.02, z);
        d.rotation.set(0, 0, 0);
        d.scale.set(s, s * (0.8 + rand() * 0.5), s);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
        im.setColorAt(i, tints[(rand() * tints.length) | 0]);
      });
      im.computeBoundingSphere();
      im.frustumCulled = false;
      scene.add(im);
    });
    // Fleurs des champs
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 }), isMobile ? 500 : 1400);
    const fcols = [0xf7f4ea, 0xf2d54a, 0xb48ad6, 0xf0f0f0, 0xe8a0b4].map((c) => new THREE.Color(c));
    let n = 0;
    for (let i = 0; i < 20000 && n < fl.count; i++) {
      const x = (rand() - 0.5) * extent * 2, z = (rand() - 0.5) * extent * 2;
      if (fbm(x * 0.13 + 7, z * 0.13) < 0.55 || !free(x, z) || terrainH(x, z) > 8) continue;
      d.position.set(x, terrainH(x, z) + 0.22 + rand() * 0.2, z);
      d.scale.setScalar(0.8 + rand() * 0.7);
      d.updateMatrix();
      fl.setMatrixAt(n, d.matrix);
      fl.setColorAt(n, fcols[(rand() * fcols.length) | 0]);
      n++;
    }
    fl.count = n;
    scene.add(fl);
  }

  // Couleur du terrain (multipliée par la texture d'herbe)
  function groundColor(x, z, h, out) {
    const n = fbm(x * 0.06, z * 0.06);
    out.setHex(0x6c8744).lerp(new THREE.Color(0x93a159), n * 0.9);
    const dirt = THREE.MathUtils.smoothstep(fbm(x * 0.11 + 3, z * 0.11), 0.68, 0.8);
    out.lerp(new THREE.Color(0x8d7d5c), dirt * 0.6);
    if (h > 12) out.lerp(new THREE.Color(0x8d877a), THREE.MathUtils.smoothstep(h, 12, 18));
    return out;
  }

  // Fauche l'herbe dans un rayon ; elle repousse en une trentaine de secondes
  function cut(x, z, r) {
    const cell = (CUT_EXT * 2) / CUT_N;
    const cx = (x + CUT_EXT) / cell, cz = (z + CUT_EXT) / cell, cr = r / cell;
    for (let j = Math.max(0, Math.floor(cz - cr)); j <= Math.min(CUT_N - 1, Math.ceil(cz + cr)); j++) {
      for (let i = Math.max(0, Math.floor(cx - cr)); i <= Math.min(CUT_N - 1, Math.ceil(cx + cr)); i++) {
        const dd = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / cr;
        if (dd >= 1) continue;
        const k = j * CUT_N + i;
        cutData[k] = Math.max(cutData[k], Math.round(255 * Math.min(1, (1 - dd) * 1.6)));
      }
    }
    cutTex.needsUpdate = true;
    cutDirty = true;
  }
  let cutDirty = false, regrowT = 0;
  function regrow(dt) {
    if (!cutDirty) return;
    regrowT += dt;
    if (regrowT < 0.25) return;
    regrowT = 0;
    let any = false;
    for (let k = 0; k < cutData.length; k++) if (cutData[k]) { cutData[k] = Math.max(0, cutData[k] - 2); any = true; }
    cutTex.needsUpdate = true;
    cutDirty = any;
  }

  // Le sol aussi garde la trace de la fauche (teinte de pelouse rase)
  function patchGround(material) {
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uCut = uniforms.uCut;
      sh.vertexShader = 'varying vec2 vGround;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = 'uniform sampler2D uCut;\nvarying vec2 vGround;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat gc = texture2D(uCut, vGround / 100.0 + 0.5).r;\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, 0.98, 0.7) + vec3(0.06, 0.05, 0.0), gc * 0.8);'
      );
    };
    material.customProgramCacheKey = () => 'ground-cut';
    return material;
  }

  return {
    plant, patchGround, rock, grass, groundColor, groundTex,
    finish() { finish(); finishRocks(); },
    trees, crownOf, treeHit, shakeTree, emitBits, scare,
    setFloor(fn) { floorAt = fn; },
    cut,
    update(t, dt, dronePos, droneSpeed = 0) {
      uniforms.uTime.value = t;
      uniforms.uDrone.value.copy(dronePos);
      updateTrees(t, dt, dronePos, droneSpeed);
      updateBits(t, dt);
      updateBirds(t, dt, dronePos);
      regrow(dt);
    },
  };
}
