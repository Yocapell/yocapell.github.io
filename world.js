// ═════════════════════════════════════════════════════════════
//  Monde 3D : une usine en plein jour au milieu d'un paysage naturel.
//  Chaque module se met en marche quand on le visite.
// ═════════════════════════════════════════════════════════════
import { createNature } from './nature.js';

export function createWorld(THREE, ui) {
  const { $, L, UI, ZONES, visited, openPanel, closePanel, closeCV, updateProgress, toast } = ui;
  const params = new URLSearchParams(location.search);
  const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;

  // ── Renderer / scène
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: params.has('shot') });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  $('#scene').appendChild(renderer.domElement);

  const FOG = 0xd6e2e8;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 80, 230);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);

  // Ciel en dégradé
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x4f8fcf) }, bottom: { value: new THREE.Color(0xe4ecef) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.8 + 0.04, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    })
  );
  scene.add(sky);

  scene.add(new THREE.HemisphereLight(0xd4e6ff, 0x6e6650, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
  sun.position.set(32, 48, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  // ── Helpers
  const C = {
    steel: 0x8b939d, steelDark: 0x4d545e, steelLight: 0xc3c9d0, panel: 0xdfe2e5,
    concrete: 0xb9b5ac, rubber: 0x2c3036, safety: 0xe8b21f, glass: 0x6d97b5, cardboard: 0xb48c5c,
  };
  const matCache = new Map();
  function mat(color, opts = {}) {
    const key = color + JSON.stringify(opts);
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.25, map: opts.transparent || 'map' in opts ? opts.map ?? null : grimeTex(), ...opts }));
    return matCache.get(key);
  }
  const glassMat = mat(C.glass, { roughness: 0.08, metalness: 0.6, map: null });
  function add(parent, geo, m, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geo, m instanceof THREE.Material ? m : mat(m));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cyl = (rt, rb, h, s = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
  const updaters = [];
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function canvasTex(w, h, draw, repeat) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    if (repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...repeat); }
    return tx;
  }
  // Béton : taches, mouchetis, fissures, joints de dalle
  function concreteDraw(base, seam) {
    return (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = rand() * w, y = rand() * h, r = 20 + rand() * 90;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rand() > 0.6 ? 'rgba(255,255,255,0.08)' : `rgba(60,55,45,${0.04 + rand() * 0.06})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '30,28,24'},${0.03 + rand() * 0.07})`;
        const sz = rand() < 0.9 ? 1 : 2 + rand() * 2;
        c.fillRect(rand() * w, rand() * h, sz, sz);
      }
      // traces d'huile
      for (let i = 0; i < 3; i++) {
        const x = rand() * w, y = rand() * h, r = 10 + rand() * 22;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(40,36,30,0.16)'); g.addColorStop(1, 'rgba(40,36,30,0)');
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 0.7, rand() * 3, 0, 7); c.fill();
      }
      // fissures fines
      c.strokeStyle = 'rgba(50,46,40,0.35)'; c.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        let x = rand() * w, y = rand() * h, a = rand() * 6.3;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 12; k++) { a += (rand() - 0.5) * 1.1; x += Math.cos(a) * 6; y += Math.sin(a) * 6; c.lineTo(x, y); }
        c.stroke();
      }
      // joints : sombres, avec un liseré clair
      c.strokeStyle = seam; c.lineWidth = 3;
      c.strokeRect(0, 0, w, h);
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(w / 2 + 2.5, 0); c.lineTo(w / 2 + 2.5, h); c.moveTo(0, h / 2 + 2.5); c.lineTo(w, h / 2 + 2.5); c.stroke();
    };
  }
  // Gravier : petits cailloux avec une ombre portée
  const gravelTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#a89c82'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = rand() * w, y = rand() * h, r = 1.2 + rand() * 2.8, a = rand() * 3;
      const l = 48 + rand() * 30, hue = 30 + rand() * 20;
      c.fillStyle = 'rgba(40,32,20,0.25)';
      c.beginPath(); c.ellipse(x + 0.8, y + 1, r, r * 0.75, a, 0, 7); c.fill();
      c.fillStyle = `hsl(${hue}, ${8 + rand() * 14}%, ${l}%)`;
      c.beginPath(); c.ellipse(x, y, r, r * 0.75, a, 0, 7); c.fill();
    }
  }, [1, 1]);
  // Usure : presque blanc, avec grain et coulures (multiplie la couleur des matériaux)
  let _grime;
  function grimeTex() {
    if (_grime) return _grime;
    _grime = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,38,34'},${0.03 + rand() * 0.05})`;
        c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
      for (let i = 0; i < 40; i++) {
        const x = rand() * w, y = rand() * h, l = 20 + rand() * 80;
        const g = c.createLinearGradient(0, y, 0, y + l);
        g.addColorStop(0, 'rgba(60,55,45,0.10)'); g.addColorStop(1, 'rgba(60,55,45,0)');
        c.fillStyle = g; c.fillRect(x, y, 1 + rand() * 3, l);
      }
      const g = c.createLinearGradient(0, h * 0.75, 0, h);
      g.addColorStop(0, 'rgba(70,60,45,0)'); g.addColorStop(1, 'rgba(70,60,45,0.12)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    _grime.flipY = false; // salissure vers le bas des faces verticales
    return _grime;
  }
  const slabTex = canvasTex(512, 512, concreteDraw('#bcb8ae', 'rgba(70,66,58,0.4)'), [3, 3]);
  const padTex = canvasTex(512, 512, concreteDraw('#d3cfc6', 'rgba(70,66,58,0.3)'), [2, 2]);
  const hazardDraw = (c, w, h) => {
    c.fillStyle = '#e8b21f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#25272b';
    for (let x = -h; x < w + h; x += 64) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 32, h); c.lineTo(x + 32 + h, 0); c.lineTo(x + h, 0); c.fill(); }
  };
  const hazardX = canvasTex(256, 64, hazardDraw, [12, 1]);
  const hazardZ = canvasTex(64, 256, (c, w, h) => { c.translate(w, 0); c.rotate(Math.PI / 2); hazardDraw(c, h, w); }, [1, 12]);

  // ── Terrain naturel autour de l'usine
  const HALF = 32; // demi-côté de la dalle
  function terrainH(x, z) {
    const q = Math.max(Math.abs(x), Math.abs(z));
    const ramp = smooth(HALF + 4, 120, q + Math.sin(x * 0.03) * 8 + Math.cos(z * 0.025) * 8);
    const n = Math.sin(x * 0.045) * Math.cos(z * 0.04) * 0.5 + Math.sin(x * 0.013 + 1.7) * Math.sin(z * 0.017 + 0.3) + Math.sin((x + z) * 0.09) * 0.15;
    return -0.05 + ramp * (5 + 16 * (n * 0.5 + 0.5)) + smooth(HALF - 2, HALF + 10, q) * Math.sin(x * 0.3) * Math.cos(z * 0.27) * 0.15;
  }
  const nature = createNature(THREE, { scene, rand, terrainH, isMobile });
  {
    const tg = new THREE.PlaneGeometry(480, 480, 200, 200);
    tg.rotateX(-Math.PI / 2);
    const p = tg.attributes.position;
    const col = new Float32Array(p.count * 3);
    const cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z);
      p.setY(i, h);
      nature.groundColor(x, z, h, cc);
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    tg.computeVertexNormals();
    const terrain = new THREE.Mesh(tg, nature.patchGround(new THREE.MeshStandardMaterial({ map: nature.groundTex, vertexColors: true, roughness: 1, metalness: 0 })));
    terrain.receiveShadow = true;
    scene.add(terrain);
  }
  // ── Vapeur (particules)
  const puffTex = canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  const puffs = [];
  for (let i = 0; i < 160; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xf4f6f8, transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false;
    scene.add(s);
    puffs.push({ s, age: 0, life: 1 });
  }
  function spawnPuff(pos, o = {}) {
    const p = puffs.find((q) => !q.s.visible);
    if (!p) return;
    p.s.position.copy(pos);
    p.s.visible = true;
    p.s.material.color.setHex(o.color ?? 0xf4f6f8);
    p.age = 0;
    p.life = o.life ?? 3 + rand() * 1.5;
    p.vx = o.vx ?? 0.5 + rand() * 0.3;
    p.vy = o.vy ?? 1.3;
    p.vz = o.vz ?? (rand() - 0.5) * 0.3;
    p.s0 = o.s0 ?? 0.6;
    p.s1 = o.s1 ?? 3;
    p.op = o.op ?? 0.55;
  }
  const _wp = new THREE.Vector3();
  const emitters = [];
  const shootables = []; // boîtes qu'on peut faire s'envoler d'un tir
  const slotOf = new Map(); // boîte de tapis -> [tableau, index]
  // Une place vide sur un tapis reçoit une caisse neuve quand elle repasse par la machine de départ
  function refill(arr, i, make) {
    const n = make();
    arr[i] = n;
    shootables.push(n);
    slotOf.set(n, [arr, i]);
    return n;
  }
  updaters.push((t, dt) => {
    for (const e of emitters) {
      if (e.k.power < 0.5) continue;
      e.acc += dt;
      if (e.acc > 0.35) {
        e.acc = 0;
        spawnPuff(e.obj.getWorldPosition(_wp));
      }
    }
    for (const p of puffs) {
      if (!p.s.visible) continue;
      p.age += dt;
      const u = p.age / p.life;
      if (u >= 1) { p.s.visible = false; continue; }
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(p.s0 + u * p.s1);
      p.s.material.opacity = p.op * (1 - u) * Math.min(1, u * 6);
    }
  });

  // ── Plan de l'usine (grille 3×3)
  const LAYOUT = {
    about: [0, 0],
    architecture: [-1, -17], ai: [-17, -11], devops: [16, -13],
    projects: [19, 3], skills: [-20, 7],
    journey: [-10, 18], contact: [12, 17],
  };
  const GATE = [0, 27];
  const colliders = [];
  const aprons = []; // fondations des modules (hauteur 0.22)

  // Contexte par module : peinture de la zone, voyants, état de marche (power 0 → 1)
  function makeCtx(color) {
    const c = new THREE.Color(color);
    const ctx = { color: c, power: 0, target: 0, lamps: [] };
    ctx.paint = (opts) => mat(color, { roughness: 0.5, metalness: 0.2, ...opts });
    ctx.lamp = () => {
      const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xff5a36, emissiveIntensity: 1 });
      ctx.lamps.push(m);
      return m;
    };
    ctx.steam = (obj) => emitters.push({ obj, k: ctx, acc: rand() });
    ctx.apply = (t) => {
      const on = ctx.power > 0.5;
      for (const m of ctx.lamps) {
        m.emissive.setHex(on ? 0x3ddc84 : 0xff5a36);
        m.emissiveIntensity = on ? 1.6 : 0.4 + (Math.sin(t * 3) > 0 ? 1 : 0);
      }
    };
    return ctx;
  }
  function lampAt(g, k, x, y, z) {
    add(g, Cyl(0.12, 0.12, 0.12, 8), C.steelDark, x, y - 0.1, z);
    const l = add(g, new THREE.SphereGeometry(0.13, 12, 8), k.lamp(), x, y + 0.04, z);
    l.castShadow = false;
    return l;
  }
  function fan(g, k, x, y, z, r = 0.6) {
    add(g, Cyl(r, r, 0.35, 20, true), mat(C.steelDark, { side: THREE.DoubleSide }), x, y, z);
    add(g, Cyl(r * 0.2, r * 0.2, 0.3, 8), C.steelDark, x, y, z);
    const blades = new THREE.Group();
    blades.position.set(x, y + 0.05, z);
    g.add(blades);
    for (let i = 0; i < 4; i++) {
      const b = add(blades, Box(r * 1.8, 0.03, 0.22), C.steel);
      b.rotation.y = (i * Math.PI) / 4;
      b.rotation.x = 0.25;
    }
    updaters.push((t, dt) => (blades.rotation.y += dt * (0.4 + 9 * k.power)));
  }
  function chimney(g, k, x, z, h, base = 0) {
    add(g, Cyl(0.28, 0.36, h, 14), C.steelLight, x, base + h / 2, z);
    add(g, Cyl(0.32, 0.32, 0.2, 14), k.paint(), x, base + h - 0.4, z);
    const top = new THREE.Object3D();
    top.position.set(x, base + h + 0.2, z);
    g.add(top);
    k.steam(top);
  }

  // ── Modules (y = 0 : dessus de la fondation)
  const BUILDERS = {
    about(g, k) {
      add(g, Box(7, 0.4, 5), C.concrete, 0, 0.2, 0);
      add(g, Box(6.4, 2.4, 4.4), C.panel, 0, 1.6, 0);
      add(g, Box(6.46, 0.9, 4.46), glassMat, 0, 1.75, 0);
      add(g, Box(6.47, 0.25, 4.47), k.paint(), 0, 2.72, 0);
      add(g, Box(5.4, 2.0, 3.6), C.panel, 0, 3.85, -0.2);
      add(g, Box(5.46, 0.7, 3.66), glassMat, 0, 3.95, -0.2);
      add(g, Box(5.8, 0.22, 4.0), C.steelDark, 0, 4.96, -0.2);
      for (const [x, z] of [[-3.2, -2.2], [3.2, -2.2], [-3.2, 2.2], [3.2, 2.2]]) add(g, Box(0.28, 2.8, 0.28), C.steelDark, x, 1.6, z);
      add(g, Box(1.3, 1.7, 0.08), C.steelDark, 0, 1.25, 2.22);
      add(g, Box(1.8, 0.12, 0.9), C.steelDark, 0, 2.15, 2.6);
      // Radar sur le toit
      add(g, Cyl(0.08, 0.1, 1.2, 8), C.steel, 1.8, 5.65, -0.8);
      const radar = new THREE.Group();
      radar.position.set(1.8, 6.3, -0.8);
      g.add(radar);
      add(radar, Box(1.8, 0.45, 0.08), C.steelLight, 0, 0, 0.1);
      add(radar, Box(0.2, 0.2, 0.4), C.steelDark, 0, 0, -0.1);
      add(g, Box(1.4, 0.9, 1.0), C.steel, -1.6, 5.5, -0.8);
      fan(g, k, -1.6, 6.05, -0.8, 0.4);
      lampAt(g, k, -2.6, 5.25, 1.6);
      updaters.push((t, dt) => (radar.rotation.y += dt * (0.3 + 1.5 * k.power)));
      return { height: 7, colliders: [[-1.8, 0, 2.6], [1.8, 0, 2.6]] };
    },

    architecture(g, k) {
      add(g, Box(5, 3.6, 5), C.panel, 0, 1.8, 0);
      for (let i = -2; i <= 2; i++)
        for (const s of [-1, 1]) {
          add(g, Box(0.12, 3.6, 0.12), C.steel, i * 1.1, 1.8, s * 2.52);
          add(g, Box(0.12, 3.6, 0.12), C.steel, s * 2.52, 1.8, i * 1.1);
        }
      add(g, Box(5.06, 0.45, 5.06), k.paint(), 0, 3.25, 0);
      add(g, Box(5.3, 0.22, 5.3), C.steelDark, 0, 3.7, 0);
      for (const x of [-1.5, 0, 1.5]) fan(g, k, x, 4.0, 0.3, 0.55);
      // Ports d'entrée / sortie sur les 4 faces
      for (let side = 0; side < 4; side++) {
        const a = (side * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a);
        const port = add(g, Box(1.6, 1.4, 0.5), C.steelDark, nx * 2.6, 1.2, nz * 2.6);
        port.rotation.y = a;
        const mouth = add(g, Box(1.2, 0.9, 0.05), mat(0x15181c), nx * 2.86, 1.15, nz * 2.86);
        mouth.rotation.y = a;
      }
      // Gros tuyaux
      for (const z of [-1.4, 1.4]) {
        add(g, Cyl(0.26, 0.26, 4.6, 14), C.steelLight, -2.9, 2.3, z);
        add(g, Cyl(0.32, 0.32, 0.18, 14), k.paint(), -2.9, 3.6, z);
      }
      lampAt(g, k, 2.3, 3.95, 2.3);
      return { height: 5.2, colliders: [[0, 0, 3.4]] };
    },

    ai(g, k) {
      // Cellule robotisée : 4 bras travaillent sur la même pièce
      add(g, Box(2.4, 1.0, 2.4), C.steelDark, 0, 0.5, 0);
      add(g, Box(2.5, 0.1, 2.5), C.steelLight, 0, 1.05, 0);
      const piece = add(g, Box(0.7, 0.5, 0.7), k.paint(), 0, 1.35, 0);
      const arms = [];
      [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]].forEach(([x, z], i) => {
        add(g, Cyl(0.45, 0.55, 0.4, 16), C.safety, x, 0.2, z);
        const turret = new THREE.Group();
        turret.position.set(x, 0.4, z);
        turret.rotation.y = Math.atan2(-x, -z);
        g.add(turret);
        add(turret, Cyl(0.33, 0.36, 0.45, 16), C.safety, 0, 0.22, 0);
        const shoulder = new THREE.Group();
        shoulder.position.y = 0.5;
        turret.add(shoulder);
        add(shoulder, new THREE.SphereGeometry(0.22, 12, 8), C.steelDark);
        add(shoulder, Box(0.26, 1.5, 0.26), C.safety, 0, 0.75, 0);
        const elbow = new THREE.Group();
        elbow.position.y = 1.5;
        shoulder.add(elbow);
        add(elbow, new THREE.SphereGeometry(0.18, 12, 8), C.steelDark);
        add(elbow, Box(0.2, 1.2, 0.2), C.safety, 0, 0.6, 0);
        add(elbow, Box(0.28, 0.2, 0.28), C.steelDark, 0, 1.25, 0);
        add(elbow, Box(0.06, 0.25, 0.12), k.paint(), 0.08, 1.45, 0);
        add(elbow, Box(0.06, 0.25, 0.12), k.paint(), -0.08, 1.45, 0);
        arms.push({ turret, shoulder, elbow, base: turret.rotation.y, i });
      });
      // Marquage au sol de la zone de sécurité
      for (const [w, d, x, z, tex] of [[6.4, 0.25, 0, 3.2, hazardX], [6.4, 0.25, 0, -3.2, hazardX], [0.25, 6.4, 3.2, 0, hazardZ], [0.25, 6.4, -3.2, 0, hazardZ]])
        add(g, Box(w, 0.02, d), new THREE.MeshStandardMaterial({ map: tex }), x, 0.01, z).castShadow = false;
      // Poste de contrôle
      add(g, Box(1.6, 2.2, 1.4), C.panel, 4.4, 1.1, -3.8);
      add(g, Box(1.62, 0.7, 1.42), glassMat, 4.4, 1.5, -3.8);
      add(g, Box(1.8, 0.15, 1.6), C.steelDark, 4.4, 2.28, -3.8);
      lampAt(g, k, 4.4, 2.5, -3.8);
      updaters.push((t) => {
        const p = k.power;
        arms.forEach(({ turret, shoulder, elbow, base, i }) => {
          turret.rotation.y = base + Math.sin(t * 0.8 + i * 1.7) * 0.45 * p;
          shoulder.rotation.x = 0.15 + p * (0.45 + Math.sin(t * 1.3 + i) * 0.25);
          elbow.rotation.x = 0.4 + p * (0.9 + Math.sin(t * 1.7 + i * 2) * 0.35);
        });
        piece.rotation.y = t * 0.6 * p;
      });
      return { height: 4.2, colliders: [[0, 0, 1.8], [-2.1, -2.1, 0.6], [2.1, -2.1, 0.6], [-2.1, 2.1, 0.6], [2.1, 2.1, 0.6], [4.4, -3.8, 1]] };
    },

    devops(g, k) {
      // Ligne : build → contrôle qualité → expédition
      const beltY = 0.95;
      add(g, Box(9.4, 0.22, 1.2), C.rubber, 0.2, beltY, 0);
      for (const z of [-0.65, 0.65]) add(g, Box(9.4, 0.25, 0.1), C.steel, 0.2, beltY + 0.05, z);
      for (let x = -4; x <= 4.4; x += 2) for (const z of [-0.5, 0.5]) add(g, Box(0.12, beltY, 0.12), C.steelDark, x, beltY / 2, z);
      // Machine de build
      add(g, Box(2.6, 2.8, 2.6), k.paint(), -3.6, 1.4, 0);
      add(g, Box(2.7, 0.3, 2.7), C.steelDark, -3.6, 2.95, 0);
      add(g, Box(0.1, 1.0, 1.0), mat(0x15181c), -2.27, 1.2, 0);
      chimney(g, k, -4.2, -0.6, 2.2, 3.1);
      fan(g, k, -3.1, 3.2, 0.6, 0.45);
      // Portique QA
      for (const z of [-1.05, 1.05]) add(g, Box(0.3, 2.8, 0.3), C.safety, 0.8, 1.4, z);
      add(g, Box(0.4, 0.35, 2.5), C.safety, 0.8, 2.9, 0);
      const scanner = add(g, Box(0.14, 0.1, 1.9), mat(0x15181c), 0.8, 2.2, 0);
      lampAt(g, k, 0.8, 3.2, 0);
      // Quai d'expédition : conteneurs
      const cont = [0x3d6f9e, 0x9e4a3d, 0x4d8a55, 0x8a7a3d];
      [[3.9, 0.6, -2.2, 0], [3.9, 0.6, 2.2, 1], [3.9, 1.8, -2.2, 2]].forEach(([x, y, z, ci]) => {
        add(g, Box(2.6, 1.15, 1.2), cont[ci], x, y, z);
        add(g, Box(2.62, 0.08, 1.22), C.steelDark, x, y + 0.58, z);
      });
      const makeCrate = () => add(g, Box(0.5, 0.5, 0.5), C.cardboard, 0, beltY + 0.36, 0);
      const crates = [];
      for (let i = 0; i < 5; i++) refill(crates, i, makeCrate);
      const prevU = [];
      updaters.push((t) => {
        const p = k.power;
        crates.forEach((c, i) => {
          const u = (t * 0.9 + i * 1.8) % 9;
          const wrapped = u < (prevU[i] ?? u);
          prevU[i] = u;
          if (!c) {
            if (!wrapped || p <= 0.5) return;
            c = refill(crates, i, makeCrate); // sort de la machine de build
          }
          c.position.x = -2.2 + u * (p > 0.5 ? 1 : 0) + (p > 0.5 ? 0 : i * 1.4);
          c.visible = c.position.x < 4.7;
        });
        scanner.position.y = 1.3 + (Math.sin(t * 3) * 0.5 + 0.5) * 1.2 * p + (1 - p) * 0.9;
      });
      return { height: 5.6, colliders: [[-3.6, 0, 1.9], [0.8, -1.05, 0.4], [0.8, 1.05, 0.4], [-1.2, 0, 0.7], [2.6, 0, 0.7], [3.9, -2.2, 1.2], [3.9, 2.2, 1.2]] };
    },

    projects(g, k) {
      // Hangar R&D
      const shell = new THREE.CylinderGeometry(2.7, 2.7, 5, 20, 1, true, Math.PI / 2, Math.PI);
      shell.rotateX(Math.PI / 2);
      add(g, shell, mat(C.steelLight, { side: THREE.DoubleSide }), -1.2, 0, -0.8);
      for (const z of [-3.2, -1.6, 0, 1.6]) {
        const rib = add(g, new THREE.TorusGeometry(2.74, 0.07, 6, 20, Math.PI), C.steelDark, -1.2, 0, z);
        rib.castShadow = false;
      }
      add(g, new THREE.CircleGeometry(2.7, 20, 0, Math.PI), mat(C.panel, { side: THREE.DoubleSide }), -1.2, 0, -3.3);
      add(g, Box(5.4, 0.04, 2.2), k.paint(), -1.2, 2.62, -0.8).rotation.z = 0;
      // Prototype sur plateau tournant
      const turn = new THREE.Group();
      turn.position.set(-1.2, 0, -0.6);
      g.add(turn);
      add(turn, Cyl(1.2, 1.2, 0.15, 24), C.steelDark, 0, 0.08, 0);
      add(turn, Box(1.5, 0.45, 0.9), k.paint(), 0, 0.6, 0);
      add(turn, Box(0.8, 0.35, 0.8), glassMat, -0.1, 1.0, 0);
      for (const [x, z] of [[-0.55, -0.5], [0.55, -0.5], [-0.55, 0.5], [0.55, 0.5]]) {
        const w = add(turn, Cyl(0.22, 0.22, 0.16, 14), C.rubber, x, 0.38, z);
        w.rotation.x = Math.PI / 2;
      }
      // Aire d'atterrissage + grue
      add(g, Cyl(1.8, 1.8, 0.1, 32), C.concrete, 3.4, 0.05, -2.2);
      add(g, new THREE.TorusGeometry(1.5, 0.08, 6, 40).rotateX(Math.PI / 2), C.safety, 3.4, 0.12, -2.2);
      for (const [w, d, dx] of [[0.14, 0.9, -0.35], [0.14, 0.9, 0.35], [0.7, 0.14, 0]]) add(g, Box(w, 0.03, d), 0xffffff, 3.4 + dx, 0.12, -2.2);
      add(g, Box(0.35, 5, 0.35), C.safety, 3.6, 2.5, 2.4);
      const jib = new THREE.Group();
      jib.position.set(3.6, 5, 2.4);
      g.add(jib);
      add(jib, Box(4, 0.3, 0.3), C.safety, -1.2, 0, 0);
      add(jib, Box(0.6, 0.5, 0.5), C.steelDark, 0.9, 0, 0);
      add(jib, Cyl(0.02, 0.02, 2.5, 4), C.steelDark, -2.6, -1.25, 0);
      add(jib, Box(0.4, 0.3, 0.4), C.steelDark, -2.6, -2.55, 0);
      lampAt(g, k, 1.2, 0.35, 1.6);
      updaters.push((t, dt) => {
        turn.rotation.y += dt * 0.6 * k.power;
        jib.rotation.y = Math.sin(t * 0.25) * 0.9 * k.power - 0.3;
      });
      return { height: 6, colliders: [[-2.6, -0.8, 1.6], [0.2, -0.8, 1.6], [-1.2, -2.6, 1.6], [3.6, 2.4, 0.5]] };
    },

    skills(g, k) {
      // Silos : chaque groupe de compétences se remplit quand le module démarre
      const spots = [[-3.9, -2.4, 4.8], [-1.3, -2.4, 5.4], [1.3, -2.4, 4.4], [3.9, -2.4, 5.0], [-2.6, 0.8, 3.6], [0, 0.8, 4.0], [2.6, 0.8, 3.4]];
      const fills = [];
      spots.forEach(([x, z, h], i) => {
        add(g, Cyl(0.95, 0.95, h, 24), C.steelLight, x, h / 2 + 0.3, z);
        add(g, new THREE.SphereGeometry(0.95, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), C.steelLight, x, h + 0.3, z);
        add(g, Cyl(1.0, 1.0, 0.18, 24), k.paint(), x, h * 0.82, z);
        for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) add(g, Box(0.12, 0.5, 0.12), C.steelDark, x + dx, 0.25, z + dz);
        // Jauge
        add(g, Box(0.24, h * 0.7, 0.05), mat(0x15181c), x, 0.6 + h * 0.35, z + 0.96);
        const f = add(g, Box(0.16, h * 0.7, 0.06), mat(0x3ddc84, { emissive: 0x2fb36a, emissiveIntensity: 0.6 }), x, 0.6, z + 0.97);
        f.geometry = f.geometry.clone().translate(0, (h * 0.7) / 2, 0);
        f.castShadow = false;
        fills.push({ f, i });
        // Échelle
        add(g, Box(0.04, h, 0.04), C.steelDark, x + 0.98, h / 2 + 0.3, z - 0.15);
        add(g, Box(0.04, h, 0.04), C.steelDark, x + 0.98, h / 2 + 0.3, z + 0.15);
      });
      add(g, Cyl(0.15, 0.15, 7.8, 8).rotateZ(Math.PI / 2), C.steel, 0, 5.3, -2.4);
      updaters.push(() => {
        const lit = k.power * (fills.length + 0.5);
        fills.forEach(({ f, i }) => f.scale.set(1, Math.max(0.02, Math.min(1, lit - i)), 1));
      });
      return { height: 6.5, colliders: spots.map(([x, z]) => [x, z, 1.05]) };
    },

    journey(g, k) {
      const steps = [['2018 · 42', 1.2], ['2021 · WEB WORLD', 2.4], ['2022 · HAULOGY', 3.6]];
      steps.forEach(([txt, h], i) => {
        const x = -3.2 + i * 3.2;
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, Box(0.16, h, 0.16), C.steelDark, x + dx, h / 2, dz);
        add(g, Box(2.4, 0.2, 2.4), C.steelLight, x, h, 0);
        add(g, Box(2.44, 0.14, 0.06), k.paint(), x, h + 0.02, 1.22);
        for (const [dx, dz, w, d] of [[0, -1.15, 2.4, 0.05], [-1.15, 0, 0.05, 2.4]]) add(g, Box(w, 0.06, d), C.safety, x + dx, h + 0.75, dz);
        for (const [dx, dz] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15]]) add(g, Box(0.05, 0.75, 0.05), C.safety, x + dx, h + 0.4, dz);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.44), new THREE.MeshStandardMaterial({ map: signTex(txt), roughness: 0.6 }));
        plate.position.set(x, h - 0.35, 1.22);
        g.add(plate);
        if (i < 2) {
          // escalier vers la plateforme suivante
          for (let s = 0; s < 6; s++) add(g, Box(0.5, 0.08, 1.0), C.steel, x + 1.35 + s * 0.11 * 2.3 / 1.1, h + (s + 1) * 0.2, 0.6);
        }
      });
      // Drapeau au sommet
      add(g, Cyl(0.04, 0.04, 2.2, 6), C.steel, 3.2 + 0.9, 3.6 + 1.2, -0.9);
      const flag = add(g, Box(0.9, 0.55, 0.03), k.paint(), 3.2 + 0.9 + 0.45, 3.6 + 2.0, -0.9);
      lampAt(g, k, -3.2 + 0.9, 1.45, -0.9);
      updaters.push((t) => (flag.rotation.y = Math.sin(t * 2) * 0.2));
      return { height: 6, colliders: [[-3.2, 0, 1.6], [0, 0, 1.6], [3.2, 0, 1.6]] };
    },

    contact(g, k) {
      add(g, Box(2.6, 0.5, 2.6), C.concrete, 0, 0.25, -1);
      const H = 8.5;
      const bands = [0xffffff, 0xc9402f];
      for (let s = 0; s < 6; s++) {
        const y0 = 0.5 + (s * H) / 6, w = 1.2 - (s / 6) * 0.7;
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, Box(0.1, H / 6, 0.1), bands[s % 2], (x * w) / 2, y0 + H / 12, (z * w) / 2 - 1);
        add(g, Box(w + 0.05, 0.06, w + 0.05), bands[s % 2], 0, y0 + H / 6, -1);
      }
      const dishG = new THREE.Group();
      dishG.position.set(0, 5.2, -1);
      g.add(dishG);
      const dish = add(dishG, new THREE.SphereGeometry(1.0, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3.2), mat(0xf2f2f2, { side: THREE.DoubleSide }), 0, 0, 0.55);
      dish.rotation.x = -Math.PI / 2;
      add(dishG, Cyl(0.04, 0.04, 0.8, 6).rotateX(Math.PI / 2), C.steelDark, 0, 0, 0.9);
      lampAt(g, k, 0, H + 0.75, -1);
      // Cabane radio
      add(g, Box(2.4, 2.0, 1.8), C.panel, 2.6, 1.0, 1.4);
      add(g, Box(2.6, 0.15, 2.0), k.paint(), 2.6, 2.07, 1.4);
      add(g, Box(0.7, 1.3, 0.05), C.steelDark, 2.2, 0.65, 2.31);
      add(g, Box(0.8, 0.5, 0.05), glassMat, 3.2, 1.2, 2.31);
      lampAt(g, k, 3.6, 2.3, 0.7);
      updaters.push((t, dt) => (dishG.rotation.y += dt * (0.1 + 0.5 * k.power)));
      return { height: 10, colliders: [[0, -1, 1.5], [2.6, 1.4, 1.4]] };
    },
  };

  function signTex(text, bg = '#f4f2ee', fg = '#1f252e') {
    return canvasTex(512, 108, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.fillStyle = fg; c.font = '700 46px "JetBrains Mono", ui-monospace, monospace';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 2);
    });
  }

  function labelTexture(title, status, color, on) {
    return canvasTex(1024, 210, (c, W) => {
      const font = (s, w = 700) => `${w} ${s}px "JetBrains Mono", ui-monospace, monospace`;
      c.font = font(62);
      const t1 = c.measureText(title).width;
      c.font = font(34, 500);
      const t2 = c.measureText(status).width + 40;
      const w = Math.min(W - 16, Math.max(t1, t2) + 100), x = (W - w) / 2, y = 12, h = 170;
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 6, y + 10, w, h);
      c.fillStyle = '#f7f5f1'; c.fillRect(x, y, w, h);
      c.fillStyle = color; c.fillRect(x, y, 16, h);
      c.textBaseline = 'middle';
      c.font = font(62); c.fillStyle = '#1f252e';
      c.fillText(title, x + 50, y + 62);
      c.font = font(34, 500);
      c.fillStyle = on ? '#2aa866' : '#c2563a';
      c.beginPath(); c.arc(x + 62, y + 124, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5d6673';
      c.fillText(status, x + 84, y + 126);
      // pied du panneau
      c.fillStyle = '#5d6673'; c.fillRect(W / 2 - 4, y + h, 8, 210 - y - h);
    });
  }

  // ── Construction des zones
  const apronMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.9 });
  const zones = ZONES.map((data) => {
    const [x, z] = LAYOUT[data.id] || [0, 0];
    const k = makeCtx(data.color);

    const g = new THREE.Group();
    g.position.set(x, 0.22, z);
    scene.add(g);
    const info = BUILDERS[data.id]?.(g, k) || (add(g, Box(3, 2.5, 3), k.paint(), 0, 1.25, 0), { height: 3, colliders: [[0, 0, 2.1]] });
    const cols = info.colliders.map(([lx, lz, r]) => ({ x: x + lx, z: z + lz, r }));
    colliders.push(...cols);

    // Fondation ajustée à l'emprise du bâtiment
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const c of cols) { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); z0 = Math.min(z0, c.z - c.r); z1 = Math.max(z1, c.z + c.r); }
    x0 -= 1; x1 += 1; z0 -= 1; z1 += 1;
    add(scene, Box(x1 - x0, 0.22, z1 - z0), apronMat, (x0 + x1) / 2, 0.11, (z0 + z1) / 2).castShadow = false;
    aprons.push([x0, x1, z0, z1]);

    // Marqueur d'arrivée : du côté qui fait face à la place, décalé de l'arrivée du convoyeur
    const trigger = new THREE.Vector3(0, 0, z1 + 1.9);
    if (x || z) {
      const dx = -x, dz = -z;
      if (Math.abs(dx) > Math.abs(dz)) trigger.set(dx > 0 ? x1 + 1.9 : x0 - 1.9, 0, z + 3.2);
      else trigger.set(x + (x >= 0 ? 3.2 : -3.2), 0, dz > 0 ? z1 + 1.9 : z0 - 1.9);
    }
    const tg = new THREE.Group();
    tg.position.set(trigger.x, 0.2, trigger.z);
    // Plateforme d'atterrissage (au-dessus de la place et des chemins)
    const padBase = add(scene, Cyl(1.95, 2.05, 0.18, 32), C.steelDark, trigger.x, 0.09, trigger.z);
    padBase.castShadow = false;
    add(scene, new THREE.TorusGeometry(1.75, 0.06, 6, 40).rotateX(Math.PI / 2), C.safety, trigger.x, 0.19, trigger.z).castShadow = false;
    scene.add(tg);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.42, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.6 }));
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: k.color, transparent: true, opacity: 0.35, roughness: 0.6 }));
    ring.receiveShadow = inner.receiveShadow = true;
    tg.add(ring, inner);

    const label = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    label.position.set(x, info.height + 2.0, z);
    label.scale.set(5.6, 1.15, 1);
    label.renderOrder = 10;
    scene.add(label);

    g.traverse((o) => (o.userData.zone = data.id));
    return { data, center: new THREE.Vector3(x, 0, z), cols, trigger, group: g, tg, inner, k, label, height: info.height, heat: 0, overload: 0, smokeT: 0 };
  });
  const zoneOf = (id) => zones.find((q) => q.data.id === id);

  const labelHooks = []; // autres panneaux à retraduire (benne)
  function refreshLabels() {
    labelHooks.forEach((f) => f());
    zones.forEach((z) => {
      const on = visited.has(z.data.id);
      z.label.material.map?.dispose();
      z.label.material.map = labelTexture(L(z.data.short).toUpperCase(), on ? L(UI.online) : L(UI.standby), z.data.color, on);
      z.label.material.needsUpdate = true;
    });
  }
  refreshLabels();
  document.fonts?.ready.then(refreshLabels);

  // ── Place centrale, chemins de gravier, portique
  const PLAZA = 9;
  add(scene, Cyl(PLAZA, PLAZA, 0.1, 64), new THREE.MeshStandardMaterial({ map: slabTex, roughness: 0.95, metalness: 0 }), 0, 0.05, 0).castShadow = false;
  const pathSegs = [];
  function pathTo(px, pz) {
    const a = new THREE.Vector3(px, 0, pz).setLength(PLAZA - 0.5), b = new THREE.Vector3(px, 0, pz);
    const l = a.distanceTo(b);
    if (l < 0.5) return;
    const gt = gravelTex.clone();
    gt.repeat.set(1, l / 2.2);
    gt.needsUpdate = true;
    const m = add(scene, Box(2.2, 0.06, l), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, metalness: 0 }), (a.x + b.x) / 2, 0.03, (a.z + b.z) / 2);
    m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    m.castShadow = false;
    pathSegs.push([a, b]);
  }
  zones.forEach((z) => z.data.id !== 'about' && pathTo(z.trigger.x, z.trigger.z));
  pathTo(GATE[0], GATE[1] - 1);
  {
    const [gx, gz] = GATE;
    for (const sx of [-3.2, 3.2]) {
      add(scene, Box(0.9, 4.4, 0.9), C.concrete, gx + sx, 2.2, gz);
      colliders.push({ x: gx + sx, z: gz, r: 0.8 });
    }
    add(scene, Box(7.4, 0.8, 0.9), C.safety, gx, 4.6, gz);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.6), new THREE.MeshStandardMaterial({ map: signTex('FACTORY · YC', '#e8b21f', '#1f252e') }));
    sign.position.set(gx, 4.6, gz + 0.46);
    scene.add(sign);
  }

  // ── Convoyeurs : du QG jusqu'au contact de chaque machine
  const hq = zones.find((z) => z.data.id === 'about');
  const isOn = (z) => z.k.power > 0.6;
  const belts = [];
  const beltSegs = [];
  const crateCols = [C.cardboard, 0x9a7b52, 0x6f8fa8, 0xa8a08e];
  const BY = 1.1;
  // point où la ligne centre→extérieur sort de l'emprise du bâtiment
  function exitPoint(zone, dx, dz) {
    for (let d = 0; d < 12; d += 0.1) {
      const px = zone.center.x + dx * d, pz = zone.center.z + dz * d;
      if (!zone.cols.some((c) => Math.hypot(px - c.x, pz - c.z) < c.r)) return new THREE.Vector3(px, 0, pz);
    }
    return zone.center.clone();
  }
  function hopper(at, ang) {
    const h = new THREE.Group();
    h.position.copy(at);
    h.rotation.y = ang;
    scene.add(h);
    add(h, Box(1.3, 1.5, 0.7), C.steelDark, 0, 0.95, 0);
    add(h, Box(1.0, 0.55, 0.05), mat(0x15181c), 0, BY + 0.25, 0.36);
    add(h, Box(1.4, 0.12, 0.8), C.safety, 0, 1.75, 0);
  }
  for (const z of zones) {
    if (z === hq) continue;
    const dir = z.center.clone().sub(hq.center).normalize();
    const a0 = exitPoint(hq, dir.x, dir.z).addScaledVector(dir, 0.35);
    const b0 = exitPoint(z, -dir.x, -dir.z).addScaledVector(dir, -0.35);
    const ang = Math.atan2(dir.x, dir.z);
    hopper(a0, ang);
    hopper(b0, ang + Math.PI);
    const a = a0.clone().addScaledVector(dir, 0.35), b = b0.clone().addScaledVector(dir, -0.35);
    const len = a.distanceTo(b);
    const gr = new THREE.Group();
    gr.position.copy(a).add(b).multiplyScalar(0.5);
    gr.rotation.y = ang;
    scene.add(gr);
    add(gr, Box(1.0, 0.16, len), C.rubber, 0, BY, 0);
    for (const sx of [-0.56, 0.56]) add(gr, Box(0.1, 0.3, len), C.steel, sx, BY + 0.05, 0);
    for (let zz = -len / 2 + 1.2; zz <= len / 2 - 1.2; zz += 2.4) for (const sx of [-0.45, 0.45]) add(gr, Box(0.1, BY, 0.1), C.steelDark, sx, BY / 2, zz);
    const pk = [];
    const make = () => add(gr, Box(0.45, 0.4, 0.45), crateCols[(rand() * crateCols.length) | 0], 0, BY + 0.28, 0);
    const n = Math.max(2, Math.round(len / 2.2));
    for (let i = 0; i < n; i++) refill(pk, i, make);
    belts.push({ z, len, pk, make, prev: [], run: 0, off: 0 });
    beltSegs.push([a, b]);
  }
  updaters.push((t, dt) => {
    for (const bl of belts) {
      const target = isOn(hq) && isOn(bl.z) ? 1 : 0;
      bl.run += (target - bl.run) * Math.min(1, dt * 1.5);
      bl.off += dt * 1.4 * bl.run;
      bl.pk.forEach((p, i) => {
        const u = (bl.off / bl.len + i / bl.pk.length) % 1;
        const wrapped = u < (bl.prev[i] ?? u);
        bl.prev[i] = u;
        if (!p) {
          if (!wrapped) return;
          p = refill(bl.pk, i, bl.make); // le QG envoie une caisse neuve
        }
        p.position.z = (u - 0.5) * (bl.len - 0.6);
        p.visible = bl.run > 0.05;
      });
    }
  });

  // ── Caisses dorées cachées
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b21f, metalness: 0.85, roughness: 0.25, emissive: 0x6b4a00, emissiveIntensity: 0.5 });
  const crateSpots = [[-20, 0.5], [-1, -26], [27, -24], [-27, 24], [26, -4], [7, 24]].map(([x, z]) => {
    for (let i = 0; i < 40 && colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.2); i++) { x *= 0.97; z *= 0.97; }
    return [x, z];
  });
  const crates = crateSpots.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 2.5, z);
    scene.add(g);
    const box = add(g, Box(0.7, 0.7, 0.7), goldMat);
    for (const [w, h, d] of [[0.74, 0.1, 0.74], [0.1, 0.74, 0.74], [0.74, 0.74, 0.1]]) add(g, Box(w, h, d), C.steelDark);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    shadow.position.set(x, 0.05, z);
    scene.add(shadow);
    return { g, box, shadow, x, z, taken: false, pop: 0 };
  });
  updaters.push((t, dt) => {
    crates.forEach((c, i) => {
      if (c.taken) {
        if (c.pop < 1) {
          c.pop = Math.min(1, c.pop + dt * 3);
          c.g.scale.setScalar(1 + c.pop * 0.8);
          c.g.position.y = 2.5 + c.pop * 1.5;
          c.g.visible = c.pop < 1;
          c.shadow.visible = false;
        }
        return;
      }
      c.g.rotation.y = t * 1.5 + i;
      c.g.position.y = 2.5 + Math.sin(t * 2 + i) * 0.2;
    });
  });

  // ── Quelques arbres et rochers entre les bâtiments
  {
    const distSeg = (px, pz, a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(px - (a.x + dx * t), pz - (a.z + dz * t));
    };
    const free = (x, z) =>
      Math.hypot(x, z) > PLAZA + 1.5 &&
      !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2.6) &&
      !zones.some((q) => Math.hypot(x - q.trigger.x, z - q.trigger.z) < 3) &&
      !pathSegs.some(([a, b]) => distSeg(x, z, a, b) < 2.2) &&
      !beltSegs.some(([a, b]) => distSeg(x, z, a, b) < 1.8) &&
      Math.abs(x - GATE[0]) + Math.abs(z - GATE[1]) > 6 &&
      !crateSpots.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3);
    let placed = 0;
    for (let i = 0; i < 900 && placed < 34; i++) {
      const x = (rand() - 0.5) * 58, z = (rand() - 0.5) * 58;
      if (!free(x, z)) continue;
      placed++;
      const s = 0.6 + rand() * 0.45;
      const r = rand();
      nature.plant(r < 0.45 ? 'oak' : r < 0.75 ? 'birch' : 'pine', x, z, s, 0);
      colliders.push({ x, z, r: 0.45 * s });
    }
    // Buissons et petits rochers le long des bâtiments
    for (let i = 0, b = 0; i < 900 && b < 46; i++) {
      const x = (rand() - 0.5) * 60, z = (rand() - 0.5) * 60;
      if (!free(x, z)) continue;
      b++;
      if (b % 4 === 0) nature.rock(x, z, 0.3 + rand() * 0.4);
      else nature.plant('bush', x, z, 0.7 + rand() * 0.6, 0);
    }
    // Herbe partout où il n'y a ni béton, ni gravier, ni plateforme
    const onApron = (x, z) => aprons.some(([x0, x1, z0, z1]) => x > x0 - 0.15 && x < x1 + 0.15 && z > z0 - 0.15 && z < z1 + 0.15);
    nature.grass((x, z) =>
      Math.hypot(x, z) > PLAZA + 0.25 &&
      !onApron(x, z) &&
      !zones.some((q) => Math.hypot(x - q.trigger.x, z - q.trigger.z) < 2.2) &&
      !pathSegs.some(([a, b]) => distSeg(x, z, a, b) < 1.25) &&
      !(Math.abs(x - GATE[0]) < 4.2 && Math.abs(z - GATE[1]) < 0.9));
    nature.setFloor(floorAt);
    nature.finish();
  }

  // ── Drone de maintenance
  const drone = new THREE.Group();
  const stunt = new THREE.Group(); // porte les figures (tonneau, looping, vrille)
  drone.add(stunt);
  const body = new THREE.Group();
  stunt.add(body);
  const shell = add(body, new THREE.SphereGeometry(0.45, 24, 14), mat(0xeef1f4, { metalness: 0.3, roughness: 0.35 }));
  shell.scale.y = 0.5;
  add(body, new THREE.TorusGeometry(0.46, 0.05, 8, 40).rotateX(Math.PI / 2), C.safety);
  add(body, Box(0.3, 0.12, 0.12), C.steelDark, 0, -0.18, 0.15);
  add(body, new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x3ddc84, emissiveIntensity: 1.5 }), 0, 0.05, 0.43);
  const rotors = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const arm = add(body, Box(0.95, 0.07, 0.12), C.steelDark, Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55);
    arm.rotation.y = -a;
    add(body, Cyl(0.07, 0.07, 0.14, 8), C.steelDark, Math.cos(a) * 1.0, 0.1, Math.sin(a) * 1.0);
    const r = new THREE.Mesh(Cyl(0.34, 0.34, 0.012, 24), new THREE.MeshBasicMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.35, depthWrite: false }));
    r.position.set(Math.cos(a) * 1.0, 0.18, Math.sin(a) * 1.0);
    body.add(r);
    rotors.push(r);
  }
  scene.add(drone);
  updaters.push((t, dt) => nature.update(t, dt, drone.position, Math.hypot(vel.x, vel.z)));

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8b21f }));
  marker.visible = false;
  scene.add(marker);

  // ── État de jeu
  drone.position.set(GATE[0], 0, GATE[1] - 7);
  drone.rotation.y = Math.PI;
  const vel = new THREE.Vector3();
  const keys = new Set();
  let route = [];
  let running = false;
  let playing = false;
  let activeZone = null;
  let stuckT = 0;
  let hoverY = 2.5, rotorRate = 40, rotorA = 0, trailT = 0;
  const lastPos = drone.position.clone();

  const W = { paused: false, refreshLabels, goTo, powerUp, trick: () => doTrick('cycle') };
  if (params.has('debug')) Object.assign(window, { __W: W, __drone: drone, __nature: nature, __zones: zones, __renderer: renderer, __scene: scene, __camera: camera });

  // Figures
  let trick = null;
  let lastSpace = 0;
  let tricksDone = 0;
  let cycleIdx = 0;
  const TRICKS = { roll: 0.7, loop: 1.0, spin: 0.8 };
  function doTrick(type) {
    if (!playing || W.paused) return;
    if (type === 'cycle') type = ['roll', 'loop', 'spin'][cycleIdx++ % 3];
    const upgrade = type === 'loop' && trick?.type === 'roll' && trick.t < 0.35;
    if (trick && !upgrade) return;
    trick = { type, t: 0, dur: TRICKS[type] };
    if (!upgrade) tricksDone++;
    const names = { roll: UI.trickRoll, loop: UI.trickLoop, spin: UI.trickSpin };
    popText(`${L(names[type])}  ×${tricksDone}`);
  }

  // Caisses dorées
  let cratesFound = 0;
  function collect(c) {
    c.taken = true;
    cratesFound++;
    for (let i = 0; i < 8; i++) spawnPuff(c.g.position, { life: 0.8, vx: (rand() - 0.5) * 3, vy: 1 + rand() * 2, vz: (rand() - 0.5) * 3, s0: 0.3, s1: 0.8, op: 0.8 });
    const el = $('#crate-text');
    el.hidden = false;
    el.textContent = `◆ ${cratesFound}/${crates.length}`;
    if (cratesFound === crates.length) {
      shell.material = goldMat;
      toast(L(UI.crateAll));
    } else toast(`◆ ${L(UI.crate)} ${cratesFound}/${crates.length}`);
  }

  function powerUp(id) {
    const z = zoneOf(id);
    if (z) z.k.target = 1;
    refreshLabels();
  }

  // Trajet automatique : rejoindre la place, en faire le tour, puis suivre le chemin de la cible
  function planRoute(dest) {
    const p = drone.position;
    if (p.distanceTo(dest) < 7) return [dest.clone()];
    const R = PLAZA - 1;
    const angOf = (v) => Math.atan2(v.x, v.z);
    const at = (a) => new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R);
    const a0 = angOf(p), a1 = angOf(dest);
    const pts = [at(a0)];
    let d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
    const steps = Math.ceil(Math.abs(d) / 0.5);
    for (let i = 1; i <= steps; i++) pts.push(at(a0 + (d * i) / steps));
    if (dest.length() > R) pts.push(dest.clone());
    else pts.push(dest.clone());
    return pts;
  }

  function goTo(id) {
    const z = zoneOf(id);
    if (!z) return;
    if (!playing) start();
    if (activeZone === z) { openPanel(z.data); return; }
    route = planRoute(z.trigger);
    running = true;
    marker.visible = false;
  }

  // ── Tir : projectiles avec visée assistée ; une boîte touchée s'envole et reste là où elle tombe
  const shotMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd34f, emissiveIntensity: 2.5 });
  const shots = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), shotMat);
    m.visible = false;
    scene.add(m);
    return { m, v: new THREE.Vector3(), life: 0 };
  });
  const loose = [], looseOf = new Map(), dying = [];
  const MAX_LOOSE = 160;
  let cooldown = 0, boomCount = 0;
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function isShown(o) { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }
  W.shoot = () => shoot();
  function shoot() {
    if (!playing || W.paused || cooldown > 0) return;
    cooldown = 0.18;
    const s = shots.find((q) => !q.m.visible);
    if (!s) return;
    const yaw = drone.rotation.y;
    const fwd = _a.set(Math.sin(yaw), 0, Math.cos(yaw));
    const origin = _b.copy(drone.position).addScaledVector(fwd, 0.6);
    origin.y -= 0.15;
    // visée assistée : la cible la plus proche dans un cône de ~35° devant le drone
    let best = null, bestScore = Infinity;
    const targets = [...shootables.filter((o) => !o.userData.flying && isShown(o) && o.scale.x > 0.9), ...crates.filter((c) => !c.taken).map((c) => c.g)];
    for (const o of targets) {
      const w = o.getWorldPosition(new THREE.Vector3());
      const d = w.clone().sub(origin);
      const flat = Math.hypot(d.x, d.z);
      if (flat > 20 || flat < 0.3) continue;
      const cos = (d.x * fwd.x + d.z * fwd.z) / flat;
      if (cos < 0.82) continue;
      const score = flat * (2 - cos);
      if (score < bestScore) { bestScore = score; best = w; }
    }
    // sinon : un arbre ou une machine juste devant
    if (!best) {
      const near = [];
      for (const t of nature.trees) if (t.species !== 'bush' && Math.abs(t.x - origin.x) < 14 && Math.abs(t.z - origin.z) < 14) near.push(new THREE.Vector3(t.x, nature.crownOf(t)[0], t.z));
      for (const z of zones) near.push(new THREE.Vector3(z.center.x, Math.min(z.height * 0.45, 2.2), z.center.z));
      for (const w of near) {
        const dx = w.x - origin.x, dz = w.z - origin.z, flat = Math.hypot(dx, dz);
        if (flat > 12 || flat < 0.5) continue;
        const cos = (dx * fwd.x + dz * fwd.z) / flat;
        if (cos < 0.9) continue;
        const score = flat * (2 - cos);
        if (score < bestScore) { bestScore = score; best = w; }
      }
    }
    // sans cible : vise le sol quelques mètres devant (pour faucher l'herbe)
    const dir = best ? best.sub(origin).normalize() : fwd.clone().multiplyScalar(9).setY(-origin.y).normalize();
    s.m.position.copy(origin);
    s.v.copy(dir).multiplyScalar(26);
    s.life = 1.0;
    s.m.visible = true;
    body.rotation.x -= 0.18; // petit recul
  }
  function floorAt(x, z) {
    for (const [x0, x1, z0, z1] of aprons) if (x > x0 && x < x1 && z > z0 && z < z1) return 0.22;
    return Math.hypot(x, z) < PLAZA ? 0.1 : 0;
  }
  function wake(e) {
    if (!e.sleep) return;
    e.sleep = false;
    // les boîtes posées dessus retombent aussi
    for (const q of loose) if (q.sleep && q.o.position.y > e.o.position.y + 0.2 && Math.hypot(q.o.position.x - e.o.position.x, q.o.position.z - e.o.position.z) < 0.5) wake(q);
  }
  let longPopUntil = 0;
  function popText(text, long = false) {
    // un message long (mauvaise idée) n'est pas écrasé par les petits messages du jeu
    const now = performance.now();
    if (!long && now < longPopUntil) return;
    if (long) longPopUntil = now + 3300;
    const pop = $('#trick-pop');
    pop.textContent = text;
    pop.classList.toggle('long', long);
    pop.classList.remove('show');
    void pop.offsetWidth;
    pop.classList.add('show');
  }
  function popup() {
    boomCount++;
    popText(`${L(UI.boom)}  ×${boomCount}`);
  }
  // Une caisse devient libre : elle quitte son tapis pour de bon (sa place reste vide)
  function detach(o) {
    const slot = slotOf.get(o);
    if (slot) {
      const [arr, i] = slot;
      arr[i] = null;
      slotOf.delete(o);
      scene.attach(o);
      o.visible = true;
    }
    let e = looseOf.get(o);
    if (!e) {
      e = { o, v: new THREE.Vector3(), w: new THREE.Vector3(), sleep: false, held: false, half: o.geometry.parameters.height / 2 };
      loose.push(e);
      looseOf.set(o, e);
      if (loose.length > MAX_LOOSE) {
        // au-delà de la limite, la plus ancienne disparaît en douceur
        const old = loose.splice(loose.findIndex((q) => q !== held), 1)[0];
        looseOf.delete(old.o);
        shootables.splice(shootables.indexOf(old.o), 1);
        dying.push(old.o);
      }
    }
    wake(e);
    e.sleep = false;
    return e;
  }
  function launch(o, dir, power = 1) {
    const e = detach(o);
    if (held === e) release(false);
    o.userData.flying = true;
    e.v.set(dir.x * 5 * power + (rand() - 0.5) * 2, (6 + rand() * 3) * power, dir.z * 5 * power + (rand() - 0.5) * 2);
    e.w.set((rand() - 0.5) * 14, (rand() - 0.5) * 14, (rand() - 0.5) * 14);
  }

  // ── Grappin : attraper une caisse sous le drone, la transporter, la lâcher
  let held = null;
  const cable = add(scene, Cyl(0.018, 0.018, 1, 6), C.rubber);
  const hook = add(scene, new THREE.TorusGeometry(0.09, 0.025, 6, 14), C.safety);
  cable.visible = hook.visible = false;
  W.grab = () => grab();
  function grab() {
    if (!playing || W.paused) return;
    if (held) return release(true);
    const dp = drone.position;
    let best = null, bd = 2.3;
    for (const o of shootables) {
      if (!isShown(o) || o.scale.x < 0.9) continue;
      const w = o.getWorldPosition(_a);
      const dd = Math.hypot(w.x - dp.x, w.z - dp.z);
      if (dd < bd && w.y < dp.y) { bd = dd; best = o; }
    }
    if (!best) return popText(L(UI.grabNone));
    held = detach(best);
    held.held = true;
    best.userData.flying = true;
    cable.visible = hook.visible = true;
    popText(L(UI.grabbed));
  }
  function release(soft) {
    const e = held;
    held = null;
    cable.visible = hook.visible = false;
    if (!e) return;
    e.held = false;
    e.o.userData.flying = true;
    if (soft) e.w.set((rand() - 0.5) * 3, (rand() - 0.5) * 2, (rand() - 0.5) * 3);
  }
  const _up = new THREE.Vector3(0, 1, 0);
  function updateHeld(dt) {
    const e = held, o = e.o, p = o.position, dp = drone.position;
    _c.set(dp.x, dp.y - 1.3, dp.z).sub(p);
    e.v.addScaledVector(_c, 45 * dt).multiplyScalar(Math.exp(-5 * dt));
    p.addScaledVector(e.v, dt);
    const f = floorAt(p.x, p.z) + e.half;
    if (p.y < f) { p.y = f; if (e.v.y < 0) e.v.y = 0; }
    // la caisse se balance au bout du câble
    o.rotation.x += (THREE.MathUtils.clamp(e.v.z * 0.08, -0.5, 0.5) - o.rotation.x) * Math.min(1, dt * 6);
    o.rotation.z += (THREE.MathUtils.clamp(-e.v.x * 0.08, -0.5, 0.5) - o.rotation.z) * Math.min(1, dt * 6);
    o.rotation.y += (drone.rotation.y - o.rotation.y) * Math.min(1, dt * 3);
    const top = _a.set(p.x, p.y + e.half + 0.08, p.z), from = _b.set(dp.x, dp.y - 0.2, dp.z);
    const len = Math.max(0.05, from.distanceTo(top));
    cable.position.copy(from).add(top).multiplyScalar(0.5);
    cable.scale.set(1, len, 1);
    cable.quaternion.setFromUnitVectors(_up, _c.copy(from).sub(top).normalize());
    hook.position.copy(top);
  }

  // ── Machines : trop de tirs et elles surchauffent, puis redémarrent toutes seules
  function sparks(pos, n = 6) {
    for (let i = 0; i < n; i++) spawnPuff(pos, { color: 0xffc640, life: 0.3 + rand() * 0.2, vx: (rand() - 0.5) * 6, vy: 1 + rand() * 4, vz: (rand() - 0.5) * 6, s0: 0.12, s1: 0.3, op: 1 });
  }
  function hitMachine(z, pos) {
    sparks(pos, 5);
    if (z.overload > 0) return;
    z.heat = Math.min(4, z.heat + 1);
    const h = Math.min(4, Math.round(z.heat));
    if (z.heat >= 3.4) {
      z.overload = 4.5;
      z.heat = 0;
      toast(L(UI.overload));
    } else popText(`${L(UI.heat)} ${'▮'.repeat(h)}${'▯'.repeat(4 - h)}`);
  }
  updaters.push((t, dt) => {
    for (const z of zones) {
      z.heat = Math.max(0, z.heat - dt * 0.35);
      if (z.overload <= 0) continue;
      z.overload -= dt;
      z.smokeT -= dt;
      if (z.smokeT <= 0) {
        z.smokeT = 0.09;
        const sp = _c.set(z.center.x + (rand() - 0.5) * 2.5, z.height + 0.4, z.center.z + (rand() - 0.5) * 2.5);
        spawnPuff(sp, { color: 0x3b3d40, life: 2.2 + rand(), vx: (rand() - 0.5) * 0.6 + 0.3, vy: 1.8, vz: (rand() - 0.5) * 0.6, s0: 0.7, s1: 3.2, op: 0.75 });
        if (rand() > 0.75) sparks(_c.set(z.center.x + (rand() - 0.5) * 3, 0.6 + rand() * z.height * 0.7, z.center.z + (rand() - 0.5) * 3), 3);
      }
      if (z.overload <= 0) {
        sparks(_c.set(z.center.x, z.height * 0.6, z.center.z), 12);
        popText(`${L(z.data.short ?? z.data.title)} · ${L(UI.rebooted)}`);
      }
    }
  });
  const segDist = (px, pz, a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - (a.x + dx * t), pz - (a.z + dz * t));
  };
  const onPath = (x, z) => pathSegs.some(([a, b]) => segDist(x, z, a, b) < 1.15);

  function hitTest(s) {
    // caisses dorées : un tir les ramasse
    for (const c of crates) {
      if (!c.taken && s.m.position.distanceTo(c.g.position) < 0.8) { s.m.visible = false; collect(c); return; }
    }
    for (const o of shootables) {
      if (!isShown(o) || o.scale.x < 0.9) continue;
      if (s.m.position.distanceTo(o.getWorldPosition(_a)) < 0.65) {
        s.m.visible = false;
        for (let i = 0; i < 5; i++) spawnPuff(_a, { life: 0.6, vx: (rand() - 0.5) * 2, vy: 1 + rand(), vz: (rand() - 0.5) * 2, s0: 0.2, s1: 0.7, op: 0.7 });
        launch(o, s.v.clone().normalize());
        popup();
        return;
      }
    }
    const sp = s.m.position;
    // arbres : secoués, ils perdent des feuilles et les oiseaux s'envolent
    const tr = nature.treeHit(sp);
    if (tr) { s.m.visible = false; nature.shakeTree(tr, 1); return; }
    // machines
    for (const z of zones) {
      if (sp.y > z.height + 0.3) continue;
      for (const c of z.cols) {
        if (Math.hypot(sp.x - c.x, sp.z - c.z) < c.r) { s.m.visible = false; hitMachine(z, sp); return; }
      }
    }
  }
  const _c = new THREE.Vector3();
  updaters.push((t, dt) => {
    cooldown = Math.max(0, cooldown - dt);
    for (const s of shots) {
      if (!s.m.visible) continue;
      s.life -= dt;
      // déplacement par petits pas : pas de traversée même à faible fréquence d'images
      const steps = Math.max(1, Math.ceil((s.v.length() * dt) / 0.25));
      for (let k = 0; k < steps && s.m.visible; k++) {
        s.m.position.addScaledVector(s.v, dt / steps);
        hitTest(s);
      }
      if (!s.m.visible) continue;
      const sp = s.m.position, fl = floorAt(sp.x, sp.z);
      if (s.life <= 0 || sp.y < fl + 0.05) {
        s.m.visible = false;
        if (sp.y < fl + 0.3) {
          if (fl < 0.05 && !onPath(sp.x, sp.z)) {
            // dans l'herbe : on fauche, les brins volent
            nature.cut(sp.x, sp.z, 1.6);
            nature.emitBits(sp, 14, { color: 0x86a04c, size: 0.7, up: 3, spread: 1.8, life: 4 });
          } else spawnPuff(sp, { color: fl < 0.05 ? 0xc8b896 : 0xf4f6f8, life: 0.5, vx: 0, vy: 0.6, vz: 0, s0: 0.2, s1: 0.8, op: 0.6 });
        }
        continue;
      }
    }
    for (let i = dying.length - 1; i >= 0; i--) {
      const o = dying[i];
      o.scale.setScalar(o.scale.x - dt * 2);
      if (o.scale.x <= 0.05) { o.removeFromParent(); dying.splice(i, 1); }
    }

    if (held) updateHeld(dt);
    // Souffle des rotors : le drone pousse les boîtes au sol, et les bouscule en boost
    const dp = drone.position, dSpd = Math.hypot(vel.x, vel.z);
    for (const e of loose) {
      if (e.held) continue;
      const p = e.o.position;
      const dx = p.x - dp.x, dz = p.z - dp.z, d = Math.hypot(dx, dz);
      if (d > 1.4 || p.y > 2.2) continue;
      wake(e);
      const push = (1.4 - d) * 9 * dt;
      if (d > 1e-3) { e.v.x += (dx / d) * push; e.v.z += (dz / d) * push; }
      if (dSpd > 7 && d < 0.9 && e.v.y <= 0.5) {
        e.v.x += vel.x * 0.6; e.v.z += vel.z * 0.6; e.v.y = 3 + rand() * 2;
        e.w.set((rand() - 0.5) * 10, (rand() - 0.5) * 6, (rand() - 0.5) * 10);
        e.o.userData.flying = true;
      }
    }

    for (const e of loose) {
      if (e.sleep || e.held) continue;
      const o = e.o, p = o.position, h = e.half;
      e.v.y -= 20 * dt;
      p.addScaledVector(e.v, dt);
      o.rotation.x += e.w.x * dt; o.rotation.y += e.w.y * dt; o.rotation.z += e.w.z * dt;
      // bâtiments, arbres : la boîte rebondit dessus
      for (const c of colliders) {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + 0.25;
        if (d < min && d > 1e-5) {
          const nx = dx / d, nz = dz / d;
          p.x = c.x + nx * min; p.z = c.z + nz * min;
          const vn = e.v.x * nx + e.v.z * nz;
          if (vn < 0) { e.v.x -= 1.5 * vn * nx; e.v.z -= 1.5 * vn * nz; }
        }
      }
      if (Math.abs(p.x) > HALF - 1) { p.x = Math.sign(p.x) * (HALF - 1); e.v.x *= -0.4; }
      if (Math.abs(p.z) > HALF - 1) { p.z = Math.sign(p.z) * (HALF - 1); e.v.z *= -0.4; }
      // sol, ou dessus d'une autre boîte : on peut faire des piles
      let f = floorAt(p.x, p.z) + h;
      for (const q of loose) {
        if (q === e) continue;
        const qp = q.o.position, top = qp.y + q.half;
        if (top <= p.y - h + 0.15 && Math.abs(qp.x - p.x) < 0.42 && Math.abs(qp.z - p.z) < 0.42) f = Math.max(f, top + h);
        else if (Math.abs(qp.y - p.y) < 0.3) {
          // les boîtes côte à côte se repoussent
          const dx = p.x - qp.x, dz = p.z - qp.z, d = Math.hypot(dx, dz);
          if (d < 0.46 && d > 1e-4) {
            const k = (0.46 - d) / 2 / d;
            p.x += dx * k; p.z += dz * k; qp.x -= dx * k; qp.z -= dz * k;
            if (q.sleep && e.v.lengthSq() > 1) { wake(q); q.v.x -= e.v.x * 0.4; q.v.z -= e.v.z * 0.4; }
          }
        }
      }
      // percute une boîte sur un tapis en plein vol : réaction en chaîne
      if (o.userData.flying && e.v.lengthSq() > 30) {
        for (const s of shootables) {
          if (s === o || s.userData.flying || s.scale.x < 0.9 || looseOf.get(s)?.sleep === false || !isShown(s)) continue;
          if (s.getWorldPosition(_c).distanceTo(p) < 0.55) { launch(s, _c.copy(e.v).normalize(), 0.75); popup(); e.v.multiplyScalar(0.5); break; }
        }
      }
      if (p.y < f) {
        p.y = f;
        if (e.v.y < -2.5) {
          e.v.y *= -0.35; e.v.x *= 0.7; e.v.z *= 0.7; e.w.multiplyScalar(0.6);
        } else {
          e.v.y = 0;
          const fr = Math.exp(-5 * dt);
          e.v.x *= fr; e.v.z *= fr;
          e.w.multiplyScalar(Math.exp(-8 * dt));
          // se pose à plat
          o.rotation.x += (Math.round(o.rotation.x / Math.PI) * Math.PI - o.rotation.x) * Math.min(1, dt * 10);
          o.rotation.z += (Math.round(o.rotation.z / Math.PI) * Math.PI - o.rotation.z) * Math.min(1, dt * 10);
          o.userData.flying = false;
          if (Math.hypot(e.v.x, e.v.z) < 0.05 && e.w.lengthSq() < 0.05) {
            o.rotation.x = Math.round(o.rotation.x / Math.PI) * Math.PI;
            o.rotation.z = Math.round(o.rotation.z / Math.PI) * Math.PI;
            e.v.set(0, 0, 0);
            e.sleep = true;
          }
        }
      } else if (p.y > f + 0.05) o.userData.flying = true;
    }
  });

  // ── Benne à mauvaises idées : les caisses qu'on y dépose sont recyclées
  const bin = (() => {
    // Place libre sur la place du QG : l'angle le plus éloigné des tapis et des chemins
    const used = [...zones.filter((z) => z !== hq).map((z) => Math.atan2(z.center.x, z.center.z)), ...zones.filter((z) => z !== hq).map((z) => Math.atan2(z.trigger.x, z.trigger.z)), Math.atan2(GATE[0], GATE[1]), Math.atan2(hq.trigger.x, hq.trigger.z)];
    const gap = (a) => Math.min(...used.map((u) => Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u)))));
    let ang = 0, best = -1;
    for (let a = -Math.PI; a < Math.PI; a += 0.02) if (gap(a) > best) { best = gap(a); ang = a; }
    const R = 6.9, bx = Math.sin(ang) * R, bz = Math.cos(ang) * R;
    const W = 2.6, D = 1.6, H = 1.2, base = 0.1, top = base + H;
    const g = new THREE.Group();
    g.position.set(bx, base, bz);
    g.rotation.y = ang; // la face avant regarde vers l'extérieur de la place
    scene.add(g);
    const body = mat(0x4d6b47, { roughness: 0.55, metalness: 0.35 });
    add(g, Box(W - 0.2, 0.12, D - 0.2), C.steelDark, 0, 0.18, 0);
    for (const sx of [-1, 1]) add(g, Box(0.1, H, D), body, sx * (W / 2 - 0.05), H / 2 + 0.05, 0);
    for (const sz of [-1, 1]) add(g, Box(W, H, 0.1), body, 0, H / 2 + 0.05, sz * (D / 2 - 0.05));
    // rebord, bande de sécurité, roues, couvercles ouverts
    for (const sz of [-1, 1]) add(g, Box(W + 0.08, 0.1, 0.16), C.steelDark, 0, H + 0.05, sz * (D / 2 - 0.05));
    for (const sx of [-1, 1]) add(g, Box(0.16, 0.1, D + 0.08), C.steelDark, sx * (W / 2 - 0.05), H + 0.05, 0);
    const stripe = hazardX.clone();
    stripe.repeat.set(3, 1);
    stripe.needsUpdate = true;
    add(g, Box(W + 0.02, 0.22, 0.02), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }), 0, H - 0.25, D / 2 + 0.01);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, Cyl(0.09, 0.09, 0.08, 10).rotateZ(Math.PI / 2), C.rubber, x * (W / 2 - 0.3), 0.02, z * (D / 2 - 0.15));
    for (const sx of [-1, 1]) {
      const lid = new THREE.Group();
      lid.position.set(sx * W / 4, H + 0.1, -D / 2);
      lid.rotation.x = -1.95;
      g.add(lid);
      add(lid, Box(W / 2 - 0.04, 0.05, D), C.rubber, 0, 0, D / 2);
    }
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    label.position.set(bx, 3.3, bz);
    label.scale.set(4.8, 0.98, 1);
    label.renderOrder = 10;
    scene.add(label);
    const cos = Math.cos(-ang), sin = Math.sin(-ang);
    // coordonnées locales de la benne (x le long, z en profondeur)
    const local = (p) => [(p.x - bx) * cos + (p.z - bz) * sin, -(p.x - bx) * sin + (p.z - bz) * cos];
    const toWorld = (lx, lz, p) => { p.x = bx + lx * cos - lz * sin; p.z = bz + lx * sin + lz * cos; };
    return { g, label, W, D, top, local, toWorld, ang, x: bx, z: bz, count: 0, order: [] };
  })();
  if (params.has('debug')) window.__bin = bin;
  labelHooks.push(() => {
    if (bin.count) $('#bin-text').textContent = `${bin.count} ${L(bin.count === 1 ? UI.binShort1 : UI.binShort)}`;
    bin.label.material.map?.dispose();
    bin.label.material.map = labelTexture(L(UI.binTitle).toUpperCase(), `${bin.count} ${L(bin.count === 1 ? UI.binCount1 : UI.binCount)}`, '#4d6b47', true);
    bin.label.material.needsUpdate = true;
  });
  refreshLabels();

  function nextIdea() {
    if (!bin.order.length) {
      bin.order = UI.badIdeas.map((_, i) => i);
      for (let i = bin.order.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [bin.order[i], bin.order[j]] = [bin.order[j], bin.order[i]]; }
    }
    return L(UI.badIdeas[bin.order.pop()]);
  }
  function recycle(e) {
    const i = loose.indexOf(e);
    if (i >= 0) loose.splice(i, 1);
    looseOf.delete(e.o);
    const k = shootables.indexOf(e.o);
    if (k >= 0) shootables.splice(k, 1);
    dying.push(e.o);
    for (let n = 0; n < 6; n++) spawnPuff(_c.set(bin.x + (rand() - 0.5) * 1.6, bin.top, bin.z + (rand() - 0.5) * 1.6), { color: 0xd9d4c4, life: 0.9, vx: (rand() - 0.5) * 1.5, vy: 1.5 + rand(), vz: (rand() - 0.5) * 1.5, s0: 0.3, s1: 1.1, op: 0.75 });
    bin.count++;
    popText(`« ${nextIdea()} »`, true);
    const el = $('#bin-text');
    el.hidden = false;
    labelHooks.forEach((f) => f());
  }
  updaters.push((t, dt) => {
    const hw = bin.W / 2 - 0.1, hd = bin.D / 2 - 0.1;
    for (let i = loose.length - 1; i >= 0; i--) {
      const e = loose[i];
      if (e.held) continue;
      const p = e.o.position, h = e.half;
      if (Math.abs(p.x - bin.x) > 3 || Math.abs(p.z - bin.z) > 3 || p.y > bin.top + 0.4) { e.inBin = 0; continue; }
      const [lx, lz] = bin.local(p);
      const inside = Math.abs(lx) < hw && Math.abs(lz) < hd;
      if (inside && p.y < bin.top + 0.15) {
        // tombée dedans : elle reste entre les parois, puis part au recyclage
        wake(e);
        const cx = THREE.MathUtils.clamp(lx, -hw + h, hw - h), cz = THREE.MathUtils.clamp(lz, -hd + h, hd - h);
        if (cx !== lx || cz !== lz) { bin.toWorld(cx, cz, p); e.v.x *= -0.3; e.v.z *= -0.3; }
        e.inBin = (e.inBin || 0) + dt;
        if (e.inBin > 0.6) recycle(e);
      } else if (p.y < bin.top - 0.05 && Math.abs(lx) < bin.W / 2 + h && Math.abs(lz) < bin.D / 2 + h) {
        // contre une paroi, de l'extérieur : elle rebondit
        const px = bin.W / 2 + h - Math.abs(lx), pz = bin.D / 2 + h - Math.abs(lz);
        const nx = px < pz ? Math.sign(lx) * (bin.W / 2 + h) : lx, nz = px < pz ? lz : Math.sign(lz) * (bin.D / 2 + h);
        bin.toWorld(nx, nz, p);
        e.v.x *= -0.4; e.v.z *= -0.4;
      }
    }
  });

  // ── Entrées
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input,textarea')) return;
    if (e.code === 'Escape') {
      if ($('#cv').classList.contains('open')) return closeCV();
      if (ui.currentPanel) { closePanel(); return; }
    }
    if ((e.code === 'KeyE' || e.code === 'Enter') && playing && activeZone && !ui.currentPanel && document.activeElement === document.body) {
      openPanel(activeZone.data);
      return;
    }
    if (e.code === 'KeyG' && playing && !W.paused && !e.target.closest?.('#panel,#cv')) {
      e.preventDefault();
      if (!e.repeat) grab();
      return;
    }
    if (e.code === 'KeyF' && playing && !W.paused && !e.target.closest?.('#panel,#cv')) {
      e.preventDefault();
      shoot();
      return;
    }
    if ((e.code === 'Space' || e.code === 'KeyR') && playing && !W.paused && !e.target.closest?.('#panel,#cv')) {
      e.preventDefault();
      if (e.repeat) return;
      document.activeElement?.blur?.();
      if (e.code === 'KeyR') return doTrick('spin');
      const now = performance.now();
      doTrick(now - lastSpace < 300 ? 'loop' : 'roll');
      lastSpace = now;
      return;
    }
    if (MOVE[e.code] || e.code.startsWith('Shift')) {
      if (!playing || W.paused) return;
      if (MOVE[e.code]) e.preventDefault();
      keys.add(e.code);
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const clickables = zones.map((z) => z.group);
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!playing) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(clickables, true)[0];
    if (hit?.object.userData.zone) return goTo(hit.object.userData.zone);
    const pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(groundPlane, pt)) return;
    pt.x = THREE.MathUtils.clamp(pt.x, -HALF + 1, HALF - 1);
    pt.z = THREE.MathUtils.clamp(pt.z, -HALF + 1, HALF - 1);
    route = [pt];
    running = false;
    marker.position.set(pt.x, 0.35, pt.z);
    marker.visible = true;
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!playing || isMobile) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    renderer.domElement.style.cursor = ray.intersectObjects(clickables, true).length ? 'pointer' : 'crosshair';
  });

  $('#panel-close').onclick = () => closePanel();
  $('#trick-btn').onclick = () => doTrick('cycle');
  $('#shoot-btn').onclick = () => shoot();
  $('#grab-btn').onclick = () => grab();
  $('#open-hint').onclick = () => activeZone && openPanel(activeZone.data);

  function start() {
    if (playing) return;
    playing = true;
    $('#intro').classList.add('hidden');
    ['#hud', '#nav', '#hint', '#trick-btn', '#shoot-btn', '#grab-btn'].forEach((s) => $(s).classList.remove('hidden'));
    setTimeout(() => ($('#intro').style.display = 'none'), 600);
  }
  const startBtn = $('#start-btn');
  startBtn.disabled = false;
  startBtn.textContent = L(UI.explore);
  startBtn.onclick = start;
  startBtn.focus({ preventScroll: true });

  // ── Caméra (molette = zoom)
  const camTarget = drone.position.clone();
  const lookShift = new THREE.Vector3();
  let zoom = 1;
  function camOffset() {
    const portrait = innerWidth / innerHeight < 1;
    const f = portrait ? 1.6 : innerWidth < 1000 ? 1.2 : 1;
    return new THREE.Vector3(0, 24 * f, 21 * f).multiplyScalar(zoom);
  }
  let CAM = camOffset();
  addEventListener('wheel', (e) => {
    if (!playing || e.target.closest?.('#panel,#cv,#nav')) return;
    zoom = THREE.MathUtils.clamp(zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.5, 1.8);
    CAM = camOffset();
  }, { passive: true });
  let introA = 0.5;

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    CAM = camOffset();
  });

  // ── Boucle
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (W.paused) return;

    for (const z of zones) {
      const target = z.overload > 0 ? 0 : z.k.target;
      z.k.power += (target - z.k.power) * Math.min(1, dt * (z.overload > 0 ? 4 : 1.2));
      z.k.apply(t);
    }
    updaters.forEach((u) => u(t, dt));

    // Déplacement
    const input = new THREE.Vector3();
    for (const kc of keys) if (MOVE[kc]) { input.x += MOVE[kc][0]; input.z += MOVE[kc][1]; }
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const desired = new THREE.Vector3();
    let speed = boost ? 12 : 7.5;
    if (input.lengthSq() > 0) {
      route = [];
      marker.visible = false;
      desired.copy(input.normalize());
    } else if (route.length) {
      const wpt = route[0];
      tmp.set(wpt.x - drone.position.x, 0, wpt.z - drone.position.z);
      const d = tmp.length();
      const last = route.length === 1;
      if (d < (last ? 0.2 : 0.8)) {
        route.shift();
        if (!route.length) { marker.visible = false; running = false; }
      } else {
        desired.copy(tmp.normalize());
        if (last && d < 1.5) desired.multiplyScalar(Math.max(d / 1.5, 0.25));
      }
      if (running) speed = 12;
    }
    vel.lerp(desired.multiplyScalar(speed), 1 - Math.exp(-8 * dt));
    const p = drone.position;
    p.addScaledVector(vel, dt);
    for (const c of colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + 0.7;
      if (d < min && d > 1e-5) { p.x = c.x + (dx / d) * min; p.z = c.z + (dz / d) * min; }
    }
    p.x = THREE.MathUtils.clamp(p.x, -HALF + 1, HALF - 1);
    p.z = THREE.MathUtils.clamp(p.z, -HALF + 1, HALF - 1);
    if (route.length) {
      stuckT = p.distanceTo(lastPos) < 0.015 ? stuckT + dt : 0;
      if (stuckT > 0.5) { route.shift(); stuckT = 0; if (!route.length) marker.visible = false; }
    }
    lastPos.copy(p);

    // Vol : cap, inclinaison, rotors
    const spd = Math.hypot(vel.x, vel.z);
    if (spd > 0.2) {
      let dRot = Math.atan2(vel.x, vel.z) - drone.rotation.y;
      dRot = Math.atan2(Math.sin(dRot), Math.cos(dRot));
      drone.rotation.y += dRot * (1 - Math.exp(-8 * dt));
    }
    // Atterrissage doux sur le marqueur de la zone active
    const landed = !!activeZone && !trick && spd < 1 && Math.hypot(p.x - activeZone.trigger.x, p.z - activeZone.trigger.z) < 0.9;
    hoverY += ((landed ? 0.75 : 2.5) - hoverY) * (1 - Math.exp(-3 * dt));
    drone.position.y = hoverY + Math.sin(t * 2.2) * 0.08 * Math.min(1, (hoverY - 0.75) / 1.75 + 0.05);
    const boosting = boost && spd > 8;
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, Math.min(spd / 12, 1) * (boosting ? 0.5 : 0.28), 1 - Math.exp(-6 * dt));
    rotorRate += ((landed ? 5 : boosting ? 60 : 40) - rotorRate) * (1 - Math.exp(-2.5 * dt));
    rotorA += rotorRate * dt;
    rotors.forEach((r, i) => (r.rotation.y = rotorA * (i % 2 ? 1 : -1)));
    // Traînée de vapeur en boost
    if (boosting) {
      trailT += dt;
      if (trailT > 0.04) {
        trailT = 0;
        _wp.copy(p).addScaledVector(vel, -0.09);
        _wp.y = drone.position.y - 0.1;
        spawnPuff(_wp, { life: 1.1, vx: 0, vy: 0.25, vz: 0, s0: 0.5, s1: 1.6, op: 0.7 });
      }
    }
    // Figures
    if (trick) {
      trick.t += dt;
      const u = Math.min(1, trick.t / trick.dur);
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      stunt.rotation.set(0, 0, 0);
      stunt.position.y = 0;
      if (trick.type === 'roll') { stunt.rotation.z = e * Math.PI * 2; stunt.position.y = Math.sin(u * Math.PI) * 0.4; }
      if (trick.type === 'loop') { stunt.rotation.x = -e * Math.PI * 2; stunt.position.y = Math.sin(u * Math.PI) * 1.8; }
      if (trick.type === 'spin') { stunt.rotation.y = e * Math.PI * 4; stunt.position.y = Math.sin(u * Math.PI) * 0.9; }
      if (u >= 1) { trick = null; stunt.rotation.set(0, 0, 0); stunt.position.y = 0; }
    }
    // Ramassage des caisses dorées
    for (const c of crates) if (!c.taken && Math.hypot(p.x - c.x, p.z - c.z) < 1.3) collect(c);

    // Zones
    let found = null;
    for (const z of zones) if (Math.abs(p.x - z.trigger.x) < 1.4 && Math.abs(p.z - z.trigger.z) < 1.4) found = z;
    if (found !== activeZone) {
      activeZone = found;
      if (found) openPanel(found.data);
      else if (ui.currentPanel) closePanel();
    }
    const showHint = playing && activeZone && !ui.currentPanel;
    $('#open-hint').classList.toggle('hidden', !showHint);
    if (showHint) {
      $('#open-hint').style.setProperty('--c', activeZone.data.color);
      $('#open-hint').textContent = `${L(UI.open)} · ${L(activeZone.data.short)}  [E]`;
    }
    zones.forEach((z) => {
      const on = z === activeZone;
      z.tg.rotation.y = t * (on ? 1.2 : 0.3);
      z.inner.material.opacity = 0.25 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.25 + (on ? 0.3 : 0);
    });
    if (marker.visible) marker.rotation.y = t * 2;

    // Caméra
    if (!playing) {
      introA += dt * 0.05;
      tmp.set(Math.sin(introA) * 52, 30, Math.cos(introA) * 52);
      camera.position.lerp(tmp, 1 - Math.exp(-2 * dt));
      camera.lookAt(0, 0, 0);
    } else {
      const portrait = innerWidth <= 760;
      lookShift.set(ui.currentPanel && !portrait ? 5 : 0, 0, ui.currentPanel && portrait ? 7 : 0);
      tmp.set(p.x, 0, p.z).add(lookShift);
      camTarget.lerp(tmp, 1 - Math.exp(-5 * dt));
      camera.position.lerp(tmp.copy(camTarget).add(CAM), 1 - Math.exp(-4 * dt));
      camera.lookAt(camTarget.x, camTarget.y + 0.8, camTarget.z);
    }
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  camera.position.set(Math.sin(introA) * 52, 30, Math.cos(introA) * 52);
  camera.lookAt(0, 0, 0);
  tick();

  if (params.has('play')) start();
  if (params.has('allon')) {
    ZONES.forEach((z) => { visited.add(z.id); zoneOf(z.id).k.target = 1; });
    refreshLabels();
    updateProgress();
  }
  if (params.has('zoom')) { zoom = +params.get('zoom') || 1; CAM = camOffset(); }
  if (params.has('at') && zoneOf(params.get('at'))) {
    // aperçu : place le drone devant un module, sans ouvrir le panneau
    const z = zoneOf(params.get('at'));
    drone.position.set(z.trigger.x, 0, z.trigger.z + 3);
    camTarget.copy(drone.position);
    camera.position.copy(drone.position).add(CAM);
  }
  return W;
}
