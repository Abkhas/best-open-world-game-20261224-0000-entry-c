/* RINGWARDEN — world-build.js
   Raises the city of Vessal in true 3D: four stone ring platforms over
   canals, 12 districts of instanced houses whose windows light or go
   blue-dark, 24 landmark silhouettes, 32 swinging bridges, 8 brass crank
   stations, market stalls, lamps, trees and festival bunting, under a
   dusk sky with hills on the horizon. Each ring is one THREE.Group so
   ring-rotation.js can turn streets, bridges and signs together. */
'use strict';

RW.mat = function mat(color, opts) {
  return new THREE.MeshStandardMaterial(Object.assign(
    { color: color, roughness: 0.85, metalness: 0.04 }, opts || {}));
};

/* Canvas window texture: warm lit windows, or the blue-dark cut-off look. */
RW.windowTexture = function windowTexture(lit) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = lit ? '#f7ecd2' : '#8d99b4'; g.fillRect(0, 0, 128, 192);
  g.fillStyle = lit ? 'rgba(180,140,90,0.35)' : 'rgba(40,55,85,0.4)';
  for (let i = 0; i < 26; i++) g.fillRect(RW.rand() * 128, RW.rand() * 192, 14, 3);
  for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
    const x = 8 + col * 24, y = 10 + row * 26;
    const on = lit ? RW.rand() < 0.78 : RW.rand() < 0.07;
    g.fillStyle = '#5a4632'; g.fillRect(x - 2, y - 2, 15, 19);
    g.fillStyle = on ? (RW.rand() < 0.5 ? '#ffca6a' : '#ffb84d') : (lit ? '#7d8aa5' : '#2c3a58');
    g.fillRect(x, y, 11, 15);
    g.fillStyle = 'rgba(90,70,50,0.9)'; g.fillRect(x + 5, y, 1.6, 15);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
RW.texLit = null; RW.texDark = null;

/* District name sign texture (moon badge when the district is dark). */
RW.signTexture = function signTexture(name, lit) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const g = cv.getContext('2d');
  g.fillStyle = lit ? '#3a2a16' : '#1d2a47'; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = lit ? '#e8b860' : '#7d9cc9'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 88);
  g.fillStyle = lit ? '#ffe9b0' : '#bcd2f5';
  g.font = '800 44px Trebuchet MS, Verdana, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText((lit ? '✦ ' : '☾ ') + name.toUpperCase(), 256, 50);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

RW.box = function box(w, h, d, material, x, y, z, parent, shadow) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
  if (parent) parent.add(m);
  return m;
};
RW.cyl = function cyl(rt, rb, h, seg, material, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
};
RW.cone = function cone(r, h, seg, material, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true;
  if (parent) parent.add(m);
  return m;
};

/* Smooth ground height: plaza, four ring decks, canal dips, outer shore.
   The warden and trams ride this; bridges sit a touch above the dips. */
RW.groundHeightAt = function groundHeightAt(x, z) {
  const r = Math.hypot(x, z);
  const stops = [[0, RW.CENTER_HEIGHT], [RW.CENTER_RADIUS, RW.CENTER_HEIGHT]];
  RW.RINGS.forEach(function (ring) {
    stops.push([ring.radius - RW.RING_HALF, ring.height]);
    stops.push([ring.radius + RW.RING_HALF, ring.height]);
  });
  stops.push([104, 0.55], [130, 0.0], [400, 0.0]);
  for (let i = 1; i < stops.length; i++) {
    if (r <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i];
      const t = RW.clamp((r - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
      const s = t * t * (3 - 2 * t);
      return RW.lerp(a[1], b[1], s);
    }
  }
  return 0;
};

RW.buildSky = function buildSky(scene) {
  const skyGeo = new THREE.SphereGeometry(420, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x33507f) },
      mid: { value: new THREE.Color(0x8fb0d8) },
      low: { value: new THREE.Color(0xffb36b) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low;' +
      'void main(){ float h=normalize(vP).y; vec3 c=h>0.22?mix(mid,top,smoothstep(0.22,0.75,h))' +
      ':mix(low,mid,smoothstep(-0.06,0.22,h)); gl_FragColor=vec4(c,1.0); }',
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  scene.fog = new THREE.Fog(0xd9b48c, 150, 420);

  /* Low festival sun, west-northwest, with a soft glow sprite. */
  const sunCv = document.createElement('canvas'); sunCv.width = sunCv.height = 128;
  const sg = sunCv.getContext('2d');
  const grad = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,244,200,1)'); grad.addColorStop(0.35, 'rgba(255,205,120,0.85)');
  grad.addColorStop(1, 'rgba(255,170,90,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
  const sunTex = new THREE.CanvasTexture(sunCv);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, depthWrite: false, fog: false }));
  sun.position.set(-300, 92, -190); sun.scale.set(150, 150, 1); scene.add(sun);

  /* Dusk clouds: flattened pink-white clusters that drift slowly. */
  RW.clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf6d9c8, roughness: 1, flatShading: true, emissive: 0x8a5a44, emissiveIntensity: 0.25 });
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(RW.rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(RW.randRange(6, 13), 8, 6), cloudMat);
      s.position.set(p * RW.randRange(6, 10) - puffs * 4, RW.randRange(-1.5, 1.5), RW.randRange(-3, 3));
      s.scale.y = 0.38; cloud.add(s);
    }
    const a = RW.rand() * Math.PI * 2, r = RW.randRange(190, 330);
    cloud.position.set(Math.cos(a) * r, RW.randRange(62, 105), Math.sin(a) * r);
    scene.add(cloud); RW.clouds.push(cloud);
  }

  /* Horizon hills and far peaks: the world continues past the Outer Ring. */
  const hillMats = [RW.mat(0x5d7d5a, { flatShading: true }), RW.mat(0x6d7d8c, { flatShading: true }),
    RW.mat(0x7d6d8c, { flatShading: true })];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2 + RW.randRange(-0.05, 0.05);
    const r = RW.randRange(165, 250), h = RW.randRange(16, 44);
    const hill = RW.cone(RW.randRange(26, 52), h, 7, RW.pick(hillMats),
      Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r, scene);
    hill.rotation.y = RW.rand() * Math.PI;
    if (h > 34) RW.cone(hill.geometry.parameters.radius * 0.34, h * 0.3, 7,
      RW.mat(0xf4ecdc, { flatShading: true }), hill.position.x, h * 0.85 - 2, hill.position.z, scene);
  }
};

/* One landmark silhouette by kind, standing on its ring at its home angle. */
RW.buildLandmark = function buildLandmark(lm, parent) {
  const ring = RW.RINGS[lm.ring];
  const g = new THREE.Group();
  const pos = RW.polar(ring.radius + 5.6, lm.angle, ring.height);
  g.position.copy(pos); g.rotation.y = -lm.angle + Math.PI / 2;
  const stone = RW.mat(0xe6d7b4), dark = RW.mat(0x4a4238), brass = RW.mat(0xc9973f, { metalness: 0.55, roughness: 0.35 });
  const accent = RW.mat([0xb84a32, 0x3f8f7a, 0x51779e, 0xd98a3d][lm.ring]);
  const T = lm.tall;
  RW.cyl(2.6, 3.0, 0.7, 10, stone, 0, 0.35, 0, g);
  if (lm.kind === 'vault') {
    RW.box(5.4, T * 0.62, 4.6, stone, 0, T * 0.31 + 0.6, 0, g);
    const door = RW.box(2.4, 4.4, 0.3, RW.mat(0x2c2418, { metalness: 0.4 }), 0, 2.8, -2.35, g);
    door.castShadow = false;
    RW.cone(4.4, 3.2, 4, accent, 0, T * 0.62 + 2.2, 0, g).rotation.y = Math.PI / 4;
    RW.cyl(0.16, 0.16, 3.4, 6, brass, 0, T * 0.62 + 4.6, 0, g);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10),
      RW.mat(0xffca6a, { emissive: 0xff9a3d, emissiveIntensity: 0.9 }));
    orb.position.y = T * 0.62 + 6.4; g.add(orb);
  } else if (lm.kind === 'tower' || lm.kind === 'spire' || lm.kind === 'lighthouse') {
    RW.cyl(1.5, 2.1, T * 0.78, 10, lm.kind === 'lighthouse' ? RW.mat(0xf2ead6) : stone, 0, T * 0.39 + 0.6, 0, g);
    if (lm.kind === 'lighthouse') {
      RW.cyl(1.62, 1.78, T * 0.2, 10, accent, 0, T * 0.42, 0, g);
      RW.cyl(1.1, 1.1, 1.5, 8, RW.mat(0xffd97a, { emissive: 0xffb84d, emissiveIntensity: 1.4 }), 0, T * 0.86, 0, g);
    } else {
      const clock = RW.cyl(1.15, 1.15, 0.24, 20, RW.mat(0xfff6da, { emissive: 0xffca6a, emissiveIntensity: 0.55 }), 0, T * 0.72, -1.55, g);
      clock.rotation.x = Math.PI / 2;
    }
    RW.cone(2.2, T * 0.3, 10, accent, 0, T * 0.93, 0, g);
  } else if (lm.kind === 'dome' || lm.kind === 'observatory') {
    RW.cyl(2.7, 3.0, T * 0.45, 12, stone, 0, T * 0.22 + 0.6, 0, g);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      lm.kind === 'observatory' ? RW.mat(0x46648c, { metalness: 0.3 }) : accent);
    dome.position.y = T * 0.45 + 0.6; dome.castShadow = true; g.add(dome);
    if (lm.kind === 'observatory') {
      const scope = RW.cyl(0.42, 0.55, 4.6, 8, brass, 1.4, T * 0.62, 0, g);
      scope.rotation.z = -0.8;
    } else RW.cyl(0.12, 0.12, 2.6, 6, brass, 0, T * 0.45 + 3.6, 0, g);
  } else if (lm.kind === 'arch') {
    RW.box(1.1, T * 0.72, 1.1, stone, -2.5, T * 0.36 + 0.6, 0, g);
    RW.box(1.1, T * 0.72, 1.1, stone, 2.5, T * 0.36 + 0.6, 0, g);
    RW.box(6.6, 1.3, 1.5, accent, 0, T * 0.72 + 1.2, 0, g);
    const bell = RW.cone(0.8, 1.3, 10, brass, 0, T * 0.72 - 0.4, 0, g);
    bell.rotation.x = Math.PI;
  } else if (lm.kind === 'fountain') {
    RW.cyl(3.1, 3.4, 0.9, 14, stone, 0, 1.0, 0, g);
    RW.cyl(2.8, 2.8, 0.25, 14, RW.mat(0x3f9db8, { roughness: 0.25, metalness: 0.1 }), 0, 1.45, 0, g);
    RW.cyl(0.4, 0.6, T * 0.55, 8, stone, 0, T * 0.28 + 1, 0, g);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10),
      RW.mat(0x9fe0f0, { emissive: 0x3f9db8, emissiveIntensity: 0.5, roughness: 0.2 }));
    orb.position.y = T * 0.55 + 1.6; g.add(orb);
  } else if (lm.kind === 'mill') {
    RW.cyl(1.9, 2.6, T * 0.7, 10, stone, 0, T * 0.35 + 0.6, 0, g);
    RW.cone(2.5, 2.4, 10, accent, 0, T * 0.7 + 1.8, 0, g);
    const sails = new THREE.Group(); sails.position.set(0, T * 0.68, -2.1); g.add(sails);
    for (let i = 0; i < 4; i++) {
      const blade = RW.box(0.85, 4.6, 0.12, RW.mat(0xf6ecd4), 0, 2.3, 0, sails);
      const holder = new THREE.Group(); holder.rotation.z = i * Math.PI / 2;
      sails.remove(blade); holder.add(blade); sails.add(holder);
    }
    g.userData.sails = sails;
  } else if (lm.kind === 'crane') {
    RW.box(1.0, T * 0.8, 1.0, dark, -1.6, T * 0.4 + 0.6, 0, g);
    RW.box(1.0, T * 0.8, 1.0, dark, 1.6, T * 0.4 + 0.6, 0, g);
    const jib = RW.box(9.5, 0.55, 0.55, accent, -1.2, T * 0.82, 0, g); jib.rotation.z = 0.1;
    RW.cyl(0.05, 0.05, 4.4, 4, dark, -5.4, T * 0.82 - 2.2, 0, g);
    RW.box(1.5, 1.5, 1.5, RW.mat(0xb08954), -5.4, T * 0.82 - 5.1, 0, g);
  } else if (lm.kind === 'stack') {
    RW.cyl(1.15, 1.7, T * 0.92, 12, RW.mat(0xa85838), 0, T * 0.46 + 0.6, 0, g);
    RW.cyl(1.3, 1.3, 0.8, 12, dark, 0, T * 0.94, 0, g);
    g.userData.smokeAt = new THREE.Vector3(0, T * 0.98 + 0.6, 0);
  } else if (lm.kind === 'theatre') {
    RW.box(7.2, T * 0.55, 4.4, stone, 0, T * 0.27 + 0.6, 0, g);
    for (let i = -2; i <= 2; i++) RW.cyl(0.34, 0.34, T * 0.5, 8, RW.mat(0xf6ecd4), i * 1.5, T * 0.25 + 0.6, -2.5, g);
    const ped = RW.cone(4.6, 2.2, 4, accent, 0, T * 0.55 + 1.7, 0, g);
    ped.rotation.y = Math.PI / 4; ped.scale.z = 0.55;
    RW.box(4.6, 1.0, 0.2, RW.mat(0xffca6a, { emissive: 0xff9a3d, emissiveIntensity: 0.8 }), 0, T * 0.55 + 0.2, -2.45, g);
  } else { /* statue */
    RW.box(2.2, 2.6, 2.2, stone, 0, 1.9, 0, g);
    RW.cyl(0.55, 0.95, T * 0.5, 8, brass, 0, 3.2 + T * 0.25, 0, g);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), brass);
    head.position.y = 3.6 + T * 0.5; head.castShadow = true; g.add(head);
    const arm = RW.cyl(0.2, 0.2, 3.4, 6, brass, 1.5, 3.4 + T * 0.42, 0, g); arm.rotation.z = -0.9;
  }
  parent.add(g);
  lm.object = g;
  lm.worldPos = function () { return g.getWorldPosition(new THREE.Vector3()); };
  return g;
};

/* A bridge from one ring outward across the canal. It belongs to the inner
   ring's group, so when that ring turns the bridge swings with it. */
RW.buildBridge = function buildBridge(fromRadius, fromHeight, toRadius, toHeight, angle, parent) {
  const g = new THREE.Group();
  const midR = (fromRadius + toRadius) / 2, len = Math.abs(toRadius - fromRadius) + 3;
  const midY = (fromHeight + toHeight) / 2 + 0.55;
  g.position.copy(RW.polar(midR, angle, midY));
  g.rotation.y = -angle;
  const stone = RW.mat(0xd9c9a4), trim = RW.mat(0xb84a32), wood = RW.mat(0x8a6742);
  const deck = RW.box(len, 0.55, 4.6, stone, 0, 0, 0, g);
  deck.rotation.z = Math.atan2(fromHeight - toHeight, len) * (toRadius > fromRadius ? 1 : -1);
  [-2.15, 2.15].forEach(function (side) {
    const rail = RW.box(len, 0.85, 0.32, trim, 0, 0.72, side, g);
    rail.rotation.z = deck.rotation.z;
    for (let i = -2; i <= 2; i++) RW.box(0.3, 1.15, 0.3, wood, i * len / 5, 0.55, side, g);
  });
  [-0.75, 0.75].forEach(function (side) { /* tram rails across the bridge */
    const rail = RW.box(len, 0.1, 0.14, RW.mat(0x8f97a5, { metalness: 0.7, roughness: 0.3 }), 0, 0.36, side, g);
    rail.rotation.z = deck.rotation.z;
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(len * 0.36, 0.42, 8, 20, Math.PI), stone);
  arch.position.y = -0.4; arch.rotation.z = Math.PI; arch.castShadow = true; g.add(arch);
  parent.add(g);
  return g;
};

/* A brass crank station: big wheel the warden turns, posts, sign, and the
   glowing motion arc that appears while its ring is turning. */
RW.buildCrank = function buildCrank(crank, parent) {
  const ring = RW.RINGS[crank.ring];
  const g = new THREE.Group();
  g.position.copy(RW.polar(ring.radius - 4.6, crank.angle, ring.height));
  g.rotation.y = -crank.angle;
  const brass = RW.mat(0xc9973f, { metalness: 0.6, roughness: 0.32 });
  const iron = RW.mat(0x3c414d, { metalness: 0.5, roughness: 0.45 });
  RW.box(2.6, 0.5, 2.6, RW.mat(0xd9c9a4), 0, 0.25, 0, g);
  RW.box(0.42, 2.5, 0.42, iron, -1.05, 1.45, 0, g);
  RW.box(0.42, 2.5, 0.42, iron, 1.05, 1.45, 0, g);
  const wheel = new THREE.Group(); wheel.position.set(0, 2.55, 0); g.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.17, 10, 28), brass);
  rim.castShadow = true; wheel.add(rim);
  for (let i = 0; i < 4; i++) {
    const spoke = RW.cyl(0.09, 0.09, 3.0, 6, brass, 0, 0, 0, wheel);
    spoke.rotation.z = i * Math.PI / 4;
  }
  RW.cyl(0.34, 0.34, 0.6, 10, iron, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
  const grip = RW.cyl(0.13, 0.13, 0.85, 8, RW.mat(0xb84a32), 1.55, 0, 0.45, wheel);
  grip.rotation.x = Math.PI / 2;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8),
    RW.mat(0xffd97a, { emissive: 0xffb84d, emissiveIntensity: 1.6 }));
  lamp.position.set(0, 4.5, 0); g.add(lamp);
  RW.cyl(0.07, 0.07, 1.1, 6, iron, 0, 3.95, 0, g);
  parent.add(g);
  crank.object = g; crank.wheel = wheel;
  crank.worldPos = function () { return g.getWorldPosition(new THREE.Vector3()); };
  return g;
};

RW.buildCity = function buildCity(scene) {
  RW.texLit = RW.windowTexture(true);
  RW.texDark = RW.windowTexture(false);
  const city = new THREE.Group(); scene.add(city);
  RW.ringGroups = []; RW.districtState = {}; RW.colliders = [];
  RW.flags = []; RW.lampGlows = []; RW.smokeStacks = [];

  /* Outer ground, canal water, shore. */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 48),
    RW.mat(0x7d9a58, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.25; ground.receiveShadow = true; city.add(ground);
  const water = new THREE.Mesh(new THREE.CircleGeometry(106, 64),
    new THREE.MeshStandardMaterial({ color: 0x2e7d9e, roughness: 0.18, metalness: 0.25,
      emissive: 0x14425e, emissiveIntensity: 0.55 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.32; city.add(water);
  RW.water = water;
  const shore = new THREE.Mesh(new THREE.RingGeometry(98.5, 112, 64), RW.mat(0xd8c49c));
  shore.rotation.x = -Math.PI / 2; shore.position.y = 0.62; shore.receiveShadow = true; city.add(shore);

  /* Festival plaza + Clock Spire at the centre (the bell everyone races). */
  const plaza = RW.cyl(RW.CENTER_RADIUS, RW.CENTER_RADIUS + 1.2, RW.CENTER_HEIGHT + 1, 40,
    RW.mat(0xdcc9a2), 0, (RW.CENTER_HEIGHT - 1) / 2, 0, city);
  plaza.receiveShadow = true;
  const plazaTop = new THREE.Mesh(new THREE.CircleGeometry(RW.CENTER_RADIUS, 40), RW.mat(0xe8d9b4));
  plazaTop.rotation.x = -Math.PI / 2; plazaTop.position.y = RW.CENTER_HEIGHT + 0.02;
  plazaTop.receiveShadow = true; city.add(plazaTop);
  const spire = new THREE.Group(); spire.position.y = RW.CENTER_HEIGHT; city.add(spire);
  RW.cyl(3.4, 4.4, 9, 12, RW.mat(0xe6d7b4), 0, 4.5, 0, spire);
  RW.cyl(2.5, 3.2, 8, 12, RW.mat(0xf0dfba), 0, 13, 0, spire);
  const clockFace = RW.cyl(2.0, 2.0, 0.3, 24, RW.mat(0xfff6da, { emissive: 0xffca6a, emissiveIntensity: 0.7 }), 0, 15.2, 0, spire);
  clockFace.rotation.x = Math.PI / 2; clockFace.position.z = -2.75;
  const clockFace2 = clockFace.clone(); clockFace2.position.z = 2.75; spire.add(clockFace2);
  RW.cone(3.4, 6.5, 12, RW.mat(0xb84a32), 0, 20.2, 0, spire);
  const bellOrb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12),
    RW.mat(0xffca6a, { emissive: 0xff9a3d, emissiveIntensity: 1.1, metalness: 0.5 }));
  bellOrb.position.y = 24.6; spire.add(bellOrb);
  RW.spireBell = bellOrb;
  RW.colliders.push({ x: 0, z: 0, r: 5 });

  /* Per-ring construction. */
  const flagTransforms = [];
  RW.RINGS.forEach(function (ring, ri) {
    const group = new THREE.Group(); city.add(group);
    RW.ringGroups.push(group);
    group.userData.offset = 0; group.userData.target = 0;

    /* Stone deck + avenue + tram rails + parapets. */
    const deck = RW.cyl(ring.radius + RW.RING_HALF, ring.radius + RW.RING_HALF + 0.9,
      ring.height + 1, 72, RW.mat(ring.stone), 0, (ring.height - 1) / 2, 0, group);
    deck.receiveShadow = true;
    const avenue = new THREE.Mesh(new THREE.RingGeometry(ring.radius - 3.6, ring.radius + 3.6, 72),
      RW.mat(0x9a8a72, { roughness: 1 }));
    avenue.rotation.x = -Math.PI / 2; avenue.position.y = ring.height + 0.04;
    avenue.receiveShadow = true; group.add(avenue);
    const innerWalk = new THREE.Mesh(new THREE.RingGeometry(ring.radius - RW.RING_HALF, ring.radius - 3.6, 72),
      RW.mat(0xe2d2ac));
    innerWalk.rotation.x = -Math.PI / 2; innerWalk.position.y = ring.height + 0.03;
    innerWalk.receiveShadow = true; group.add(innerWalk);
    const outerWalk = new THREE.Mesh(new THREE.RingGeometry(ring.radius + 3.6, ring.radius + RW.RING_HALF, 72),
      RW.mat(0xe2d2ac));
    outerWalk.rotation.x = -Math.PI / 2; outerWalk.position.y = ring.height + 0.03;
    outerWalk.receiveShadow = true; group.add(outerWalk);
    [-0.75, 0.75].forEach(function (off) {
      const rail = new THREE.Mesh(new THREE.TorusGeometry(ring.radius + off, 0.07, 6, 96),
        RW.mat(0x8f97a5, { metalness: 0.7, roughness: 0.3 }));
      rail.rotation.x = Math.PI / 2; rail.position.y = ring.height + 0.1; group.add(rail);
    });
    /* Sleepers under the tram rails. */
    const sleeperCount = Math.floor(ring.radius * 2.4);
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.09, 2.3),
      RW.mat(0x6e5236), sleeperCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      const a = i / sleeperCount * Math.PI * 2;
      dummy.position.copy(RW.polar(ring.radius, a, ring.height + 0.06));
      dummy.rotation.set(0, -a, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.receiveShadow = true; group.add(sleepers);

    /* Radial lanes (the 8 streets that carry bridges). */
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const lane = RW.box(RW.RING_HALF * 2, 0.07, 3.4, RW.mat(0xa89478),
        Math.cos(a) * ring.radius, ring.height + 0.05, Math.sin(a) * ring.radius, group, false);
      lane.rotation.y = -a; lane.receiveShadow = true;
    }

    /* Bridges outward to the next ring (or inward from the plaza). */
    const next = RW.RINGS[ri + 1];
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + (ri % 2) * 0.0;
      if (next) RW.buildBridge(ring.radius + RW.RING_HALF - 1, ring.height,
        next.radius - RW.RING_HALF + 1, next.height, a, group);
    }
    if (ri === 0) for (let k = 0; k < 8; k++) {
      RW.buildBridge(RW.CENTER_RADIUS - 1, RW.CENTER_HEIGHT,
        ring.radius - RW.RING_HALF + 1, ring.height, k * Math.PI / 4, group);
    }

    /* District houses: two instanced rows per district, windows lit/dark. */
    RW.DISTRICTS.filter(function (d) { return d.ring === ri; }).forEach(function (district) {
      const lit = RW.START_DARK.indexOf(district.name) < 0;
      const bodyMat = new THREE.MeshStandardMaterial({
        map: lit ? RW.texLit : RW.texDark, color: district.wall, roughness: 0.9,
        emissive: lit ? 0xff9a3d : 0x1c2c4c, emissiveMap: lit ? RW.texLit : RW.texDark,
        emissiveIntensity: lit ? 0.22 : 0.16,
      });
      const roofMat = RW.mat(lit ? district.roof : 0x3c4a66, { flatShading: true });
      const spots = [];
      const a0 = district.sector * Math.PI * 2 / 3 + 0.06;
      const a1 = (district.sector + 1) * Math.PI * 2 / 3 - 0.06;
      [-5.9, 5.9].forEach(function (rowOff) {
        const radius = ring.radius + rowOff;
        const step = 7.6 / radius;
        for (let a = a0; a < a1; a += step) {
          const laneDist = Math.abs(((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4));
          if (Math.min(laneDist, Math.PI / 4 - laneDist) < 0.085) continue; /* keep lanes clear */
          if (RW.LANDMARKS.some(function (lm) {
            return lm.ring === ri && rowOff > 0 && Math.abs(RW.angleWrap(lm.angle - a)) < 0.11;
          })) continue;
          /* Crank plazas: keep the inner row clear around crank stations
             so the warden, the great wheel and the camera have room. */
          if (rowOff < 0 && RW.CRANKS.some(function (c) {
            return c.ring === ri && Math.abs(RW.angleWrap(c.angle - a)) < 0.3;
          })) continue;
          if (rowOff < 0 && RW.PEOPLE.some(function (p) {
            return p.ring === ri && Math.abs(RW.angleWrap(p.angle - a)) < 0.16;
          })) continue;
          spots.push({ a: a + RW.randRange(-0.012, 0.012), radius: radius + RW.randRange(-0.5, 0.5) });
        }
      });
      const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bodyMat, spots.length);
      const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.78, 1, 4), roofMat, spots.length);
      bodies.castShadow = true; bodies.receiveShadow = true; roofs.castShadow = true;
      spots.forEach(function (spot, i) {
        const w = RW.randRange(4.6, 6.4), d = RW.randRange(4.2, 5.6);
        const rowIndex = spot.radius < ring.radius ? 0 : 1;
        const h = RW.randRange(3.4, 6.8) * (ri === 0 ? 1.15 : 1) * (rowIndex === 0 ? 0.78 : 1);
        dummy.position.copy(RW.polar(spot.radius, spot.a, ring.height + h / 2));
        dummy.rotation.set(0, -spot.a + Math.PI / 2, 0);
        dummy.scale.set(w, h, d); dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        dummy.position.y = ring.height + h + w * 0.19;
        dummy.rotation.y += Math.PI / 4;
        dummy.scale.set(w * 0.94, w * 0.38, d * 0.94); dummy.updateMatrix();
        roofs.setMatrixAt(i, dummy.matrix);
        const wp = RW.polar(spot.radius, spot.a, 0);
        RW.colliders.push({ x: wp.x, z: wp.z, r: Math.max(w, d) * 0.52, ring: ri, angle: spot.a, radius: spot.radius });
      });
      group.add(bodies); group.add(roofs);

      /* District sign over the avenue at the sector centre. */
      const midA = (district.sector + 0.5) * Math.PI * 2 / 3;
      const signMat = new THREE.MeshBasicMaterial({ map: RW.signTexture(district.name, lit), side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.78), signMat);
      sign.position.copy(RW.polar(ring.radius, midA, ring.height + 5.6));
      sign.rotation.y = -midA + Math.PI / 2;
      group.add(sign);
      [-4.4, 4.4].forEach(function (off) {
        const post = RW.cyl(0.14, 0.14, 5.6, 6, RW.mat(0x5a4632), 0, 0, 0, group);
        const tangent = new THREE.Vector3(-Math.sin(midA), 0, Math.cos(midA));
        post.position.copy(RW.polar(ring.radius, midA, ring.height + 2.8)).addScaledVector(tangent, off);
      });

      RW.districtState[district.name] = {
        district: district, lit: lit, bodyMat: bodyMat, roofMat: roofMat, signMat: signMat,
        midAngle: midA,
        worldPos: function () {
          const a = midA - RW.ringGroups[ri].rotation.y;
          return RW.polar(ring.radius, a, ring.height + 6);
        },
      };
    });

    /* Landmarks, cranks, lamps, trees, stalls on this ring. */
    RW.LANDMARKS.filter(function (lm) { return lm.ring === ri; }).forEach(function (lm) {
      const obj = RW.buildLandmark(lm, group);
      if (obj.userData.smokeAt) RW.smokeStacks.push({ ring: ri, local: obj.position.clone().add(obj.userData.smokeAt) });
      if (obj.userData.sails) RW.millSails = obj.userData.sails;
      const wp = RW.polar(ring.radius + 5.6, lm.angle, 0);
      RW.colliders.push({ x: wp.x, z: wp.z, r: 3.4, ring: ri, angle: lm.angle, radius: ring.radius + 5.6 });
    });
    RW.CRANKS.filter(function (c) { return c.ring === ri; }).forEach(function (crank) {
      RW.buildCrank(crank, group);
    });

    const lampCount = Math.floor(ring.radius * 1.5);
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 6),
      RW.mat(0x3c414d, { metalness: 0.5 }), lampCount);
    const globes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 8),
      RW.mat(0xffd97a, { emissive: 0xffb84d, emissiveIntensity: 1.8 }), lampCount);
    for (let i = 0; i < lampCount; i++) {
      let a = i / lampCount * Math.PI * 2 + 0.13;
      const side = i % 2 === 0 ? -4.3 : 4.3;
      if (RW.CRANKS.some(function (c) {
        return c.ring === ri && Math.abs(RW.angleWrap(c.angle - a)) < 0.2;
      })) a += 0.24;
      dummy.position.copy(RW.polar(ring.radius + side, a, ring.height + 1.8));
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.y = ring.height + 3.85; dummy.updateMatrix();
      globes.setMatrixAt(i, dummy.matrix);
    }
    group.add(poles); group.add(globes);

    const treeCount = Math.floor(ring.radius * 1.1);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 6),
      RW.mat(0x6e5236), treeCount);
    const canopies = new THREE.InstancedMesh(new THREE.ConeGeometry(1.45, 3.6, 8),
      RW.mat(0x4d7d4a, { flatShading: true }), treeCount);
    for (let i = 0; i < treeCount; i++) {
      let a = RW.rand() * Math.PI * 2;
      const side = RW.rand() < 0.5 ? -7.6 : 7.6;
      if (RW.CRANKS.some(function (c) {
        return c.ring === ri && Math.abs(RW.angleWrap(c.angle - a)) < 0.38;
      })) a += 0.55;
      dummy.position.copy(RW.polar(ring.radius + side + RW.randRange(-0.5, 0.5), a, ring.height + 0.9));
      dummy.rotation.set(0, RW.rand() * 3, 0);
      const s = RW.randRange(0.65, 1.05); dummy.scale.set(s, s, s); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y = ring.height + 0.9 + 2.6 * s; dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
    }
    canopies.castShadow = true;
    group.add(trunks); group.add(canopies);

    /* Market stalls with striped awnings along the avenue. */
    const stallColors = [0xc7502e, 0x3f8f7a, 0xd98a3d, 0x51779e, 0x7a4a7e];
    const stallCount = 7 + ri * 3;
    for (let i = 0; i < stallCount; i++) {
      const a = RW.rand() * Math.PI * 2;
      const side = RW.rand() < 0.5 ? -4.9 : 4.9;
      const stall = new THREE.Group();
      stall.position.copy(RW.polar(ring.radius + side, a, ring.height));
      stall.rotation.y = -a + (side < 0 ? 0 : Math.PI);
      RW.box(2.6, 1.15, 1.7, RW.mat(0x8a6742), 0, 0.58, 0, stall);
      const awning = RW.box(3.0, 0.14, 2.2, RW.mat(RW.pick(stallColors)), 0, 2.25, 0.15, stall);
      awning.rotation.x = 0.32;
      RW.box(0.12, 2.3, 0.12, RW.mat(0x5a4632), -1.35, 1.15, 0.8, stall);
      RW.box(0.12, 2.3, 0.12, RW.mat(0x5a4632), 1.35, 1.15, 0.8, stall);
      for (let crate = 0; crate < 3; crate++) {
        RW.box(0.62, 0.5, 0.62, RW.mat(RW.pick([0xd98a3d, 0xb84a32, 0x7d9a58, 0xe8b860])),
          -0.8 + crate * 0.8, 1.4, 0.25, stall);
      }
      group.add(stall);
    }

    /* Festival bunting spans across the avenue (instanced flags). */
    const spans = 14 + ri * 4;
    for (let i = 0; i < spans; i++) {
      const a = i / spans * Math.PI * 2 + 0.2;
      const p0 = RW.polar(ring.radius - 4.3, a, ring.height + 4.6);
      const p1 = RW.polar(ring.radius + 4.3, a, ring.height + 4.6);
      for (let f = 1; f < 8; f++) {
        const t = f / 8;
        const p = p0.clone().lerp(p1, t); p.y -= Math.sin(t * Math.PI) * 0.85;
        flagTransforms.push({ ring: ri, pos: p, angle: a, hue: (i + f) % 5 });
      }
    }

    /* Motion arc: glows over the avenue while this ring is turning. */
    const arc = new THREE.Mesh(new THREE.TorusGeometry(ring.radius, 0.32, 8, 64, 1.15),
      new THREE.MeshBasicMaterial({ color: 0xffca6a, transparent: true, opacity: 0 }));
    arc.rotation.x = Math.PI / 2; arc.position.y = ring.height + 6.5;
    group.add(arc);
    group.userData.arc = arc;
  });

  /* All bunting flags in one instanced mesh per ring (they turn with it). */
  const flagColors = [0xc7502e, 0xe8b860, 0x3f8f7a, 0x51779e, 0xf3e5c3];
  RW.RINGS.forEach(function (ring, ri) {
    const mine = flagTransforms.filter(function (f) { return f.ring === ri; });
    const flags = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.72, 0.95),
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), mine.length);
    const dummy = new THREE.Object3D(); const color = new THREE.Color();
    mine.forEach(function (f, i) {
      dummy.position.copy(f.pos);
      dummy.rotation.set(0, -f.angle + Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      flags.setMatrixAt(i, dummy.matrix);
      flags.setColorAt(i, color.setHex(flagColors[f.hue]));
    });
    RW.ringGroups[ri].add(flags);
    RW.flags.push(flags);
  });

  /* Outer shore houses + harbour cranes so the horizon is inhabited. */
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + RW.randRange(-0.04, 0.04);
    const r = RW.randRange(108, 122);
    const h = RW.randRange(4, 9);
    const house = RW.box(RW.randRange(4, 7), h, RW.randRange(4, 6),
      new THREE.MeshStandardMaterial({ map: RW.texLit, color: 0xe8dcc0, roughness: 0.95,
        emissive: 0xff9a3d, emissiveMap: RW.texLit, emissiveIntensity: 0.3 }),
      Math.cos(a) * r, h / 2, Math.sin(a) * r, city);
    house.rotation.y = -a;
    const roof = RW.cone(4.6, 2.6, 4, RW.mat(RW.pick([0xb84a32, 0x51779e, 0x3f8f7a])),
      house.position.x, h + 1.3, house.position.z, city);
    roof.rotation.y = -a + Math.PI / 4;
  }
  return city;
};

/* Relight or darken a district: windows, roofs and its sign swap together. */
RW.setDistrictLit = function setDistrictLit(name, lit) {
  const state = RW.districtState[name];
  if (!state || state.lit === lit) return;
  state.lit = lit;
  state.bodyMat.map = lit ? RW.texLit : RW.texDark;
  state.bodyMat.emissive.setHex(lit ? 0xff9a3d : 0x1c2c4c);
  state.bodyMat.emissiveMap = lit ? RW.texLit : RW.texDark;
  state.bodyMat.emissiveIntensity = lit ? 0.22 : 0.16;
  state.bodyMat.needsUpdate = true;
  state.roofMat.color.setHex(lit ? state.district.roof : 0x3c4a66);
  state.signMat.map = RW.signTexture(name, lit);
  state.signMat.needsUpdate = true;
};
RW.litDistrictCount = function litDistrictCount() {
  return Object.keys(RW.districtState).filter(function (n) { return RW.districtState[n].lit; }).length;
};
