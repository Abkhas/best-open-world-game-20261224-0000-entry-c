/* RINGWARDEN — trams.js
   The three trams of Vessal. Yours (cream, drivable) crosses any bridge
   that lines up; Bramm's black-and-gold toll-tram advances along whatever
   alignment you open for him; the choir tram loops the Outer Ring with
   Sister Ansel's singers aboard. Drivers stand visible on the platform. */
'use strict';

RW.tramSignTexture = function tramSignTexture(text, dark) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 80;
  const g = cv.getContext('2d');
  g.fillStyle = dark ? '#23232e' : '#f3e5c3'; g.fillRect(0, 0, 512, 80);
  g.strokeStyle = dark ? '#e8b860' : '#c7502e'; g.lineWidth = 5; g.strokeRect(3, 3, 506, 74);
  g.fillStyle = dark ? '#ffe9b0' : '#7a2e18';
  g.font = '800 40px Trebuchet MS, Verdana, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 42);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

RW.buildTram = function buildTram(spec) {
  const dark = spec.driver === 'Bramm';
  const g = new THREE.Group();
  const bodyMat = RW.mat(spec.body, { roughness: 0.55 });
  const trimMat = RW.mat(spec.trim, { metalness: dark ? 0.55 : 0.1, roughness: 0.4 });
  const ironMat = RW.mat(0x2e323c, { metalness: 0.55, roughness: 0.45 });
  const glassMat = RW.mat(0xffd97a, { emissive: 0xffb84d, emissiveIntensity: 1.15, roughness: 0.25 });

  /* Chassis, skirt, cowcatcher, wheels. Forward is +z. */
  RW.box(2.7, 0.5, 7.6, ironMat, 0, 0.62, 0, g);
  RW.box(2.9, 0.34, 7.9, trimMat, 0, 0.98, 0, g);
  const catcher = RW.box(2.5, 1.1, 0.18, trimMat, 0, 0.55, 4.15, g);
  catcher.rotation.x = 0.62;
  const wheels = [];
  [-2.9, -1.7, 1.7, 2.9].forEach(function (z) {
    [-0.95, 0.95].forEach(function (x) {
      const wheel = RW.cyl(0.52, 0.52, 0.22, 14, ironMat, x, 0.52, z, g);
      wheel.rotation.z = Math.PI / 2;
      const hub = RW.cyl(0.18, 0.18, 0.3, 8, trimMat, x, 0.52, z, g);
      hub.rotation.z = Math.PI / 2;
      wheels.push(wheel);
    });
  });

  /* Saloon: panelled body, glowing window band, clerestory roof. */
  RW.box(2.85, 1.15, 5.6, bodyMat, 0, 1.72, -0.7, g);
  RW.box(2.9, 1.05, 5.6, glassMat, 0, 2.82, -0.7, g);
  for (let i = 0; i < 6; i++) {
    const z = -3.25 + i * 1.02;
    RW.box(2.96, 1.05, 0.16, bodyMat, 0, 2.82, z, g);
  }
  RW.box(2.95, 0.22, 5.75, trimMat, 0, 3.45, -0.7, g);
  const roof = RW.cyl(1.62, 1.62, 5.9, 14, RW.mat(dark ? 0x17171f : 0x8c4a34), 0, 3.62, -0.7, g);
  roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.42);
  RW.box(1.7, 0.5, 4.4, glassMat, 0, 3.95, -0.7, g);
  const roofCap = RW.cyl(0.95, 0.95, 4.6, 12, RW.mat(dark ? 0x23232e : 0xa85838), 0, 4.22, -0.7, g);
  roofCap.rotation.x = Math.PI / 2; roofCap.scale.set(1, 1, 0.4);

  /* Route sign on both sides + destination board at the front. */
  const signText = dark ? 'TOLLS DUE — VAULT' : (spec.driver === 'you' ? 'CREAM LINE · ALL RINGS' : 'CHOIR · FESTIVAL');
  [-1.49, 1.49].forEach(function (x) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.72),
      new THREE.MeshBasicMaterial({ map: RW.tramSignTexture(signText, dark) }));
    sign.position.set(x, 1.78, -0.7); sign.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(sign);
  });

  /* Open driving platform at the front, controller stand, brass bell. */
  RW.box(2.85, 0.18, 1.9, RW.mat(0x8a6742), 0, 1.22, 3.05, g);
  [-1.35, 1.35].forEach(function (x) {
    RW.cyl(0.06, 0.06, 1.9, 6, trimMat, x, 2.2, 3.9, g);
    RW.cyl(0.06, 0.06, 1.9, 6, trimMat, x, 2.2, 2.25, g);
  });
  const canopy = RW.box(3.0, 0.14, 2.1, RW.mat(dark ? 0x23232e : 0xc7502e), 0, 3.28, 3.05, g);
  canopy.rotation.x = -0.05;
  const stand = RW.cyl(0.16, 0.3, 1.15, 8, ironMat, 0.55, 1.85, 3.55, g);
  stand.castShadow = false;
  const wheelTop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 18), trimMat);
  wheelTop.position.set(0.55, 2.5, 3.55); wheelTop.rotation.x = Math.PI / 2.6;
  wheelTop.castShadow = true; g.add(wheelTop);
  const bell = RW.cone(0.34, 0.5, 12, RW.mat(0xe8b860, { metalness: 0.7, roughness: 0.25 }), -0.75, 3.0, 3.7, g);
  bell.rotation.x = Math.PI;
  const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10),
    RW.mat(0xfff0bc, { emissive: 0xffca6a, emissiveIntensity: 2.4 }));
  headlamp.position.set(0, 2.35, 4.05); g.add(headlamp);
  const lampLight = new THREE.PointLight(0xffca6a, 20, 26, 1.9);
  lampLight.position.set(0, 2.35, 4.6); g.add(lampLight);

  /* Passengers: heads and shoulders in the glowing saloon. */
  const passengerCoats = [0xc7502e, 0x51779e, 0x3f8f7a, 0xd98a3d, 0x7a4a7e, 0xeef0e6];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -0.85 : 0.85;
    const z = -2.9 + Math.floor(i / 2) * 1.9 + RW.randRange(-0.2, 0.2);
    RW.cyl(0.3, 0.38, 0.62, 8, RW.mat(passengerCoats[i]), side, 2.55, z, g);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), RW.mat(0xe8b48c));
    head.position.set(side, 3.08, z); head.castShadow = true; g.add(head);
    RW.cyl(0.42, 0.44, 0.06, 12, RW.mat(passengerCoats[(i + 2) % 6]), side, 3.3, z, g);
  }

  g.userData.parts = { wheels: wheels, bell: bell, headlamp: headlamp };
  g.userData.spec = spec;
  return g;
};

/* Place a tram on its ring at an angle, facing its direction of travel.
   `radial` lets a tram mid-bridge sit between two ring radii. */
RW.placeTram = function placeTram(tram, radius, angle, dirSign) {
  const y = RW.groundHeightAt(Math.cos(angle) * radius, Math.sin(angle) * radius);
  tram.position.set(Math.cos(angle) * radius, y + 0.06, Math.sin(angle) * radius);
  /* Tangent heading: forward +z rotated to the direction of travel. */
  const tangent = dirSign >= 0 ? -angle : Math.PI - angle;
  tram.rotation.set(0, tangent, 0);
};
