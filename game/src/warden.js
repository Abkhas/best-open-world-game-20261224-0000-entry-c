/* RINGWARDEN — warden.js
   The Ringwarden herself: teal coat, festival-red scarf streaming behind,
   wide hat, brass lantern in hand, coal purse on the belt. Built large and
   readable — she is a quarter of the cover frame, mid-crank. The same
   builder dresses the named townsfolk and Bramm the Tollkeeper. */
'use strict';

RW.buildPerson = function buildPerson(opts) {
  const o = Object.assign({
    coat: 0x1f6f6b, trim: 0xe8b860, skin: 0xe8b48c, hat: 0x17555a,
    scarf: 0xc7502e, trousers: 0x3c414d, scale: 1, lantern: true, hatStyle: 'wide',
  }, opts || {});
  const g = new THREE.Group();
  const coatMat = RW.mat(o.coat), trimMat = RW.mat(o.trim, { metalness: 0.35, roughness: 0.4 });
  const skinMat = RW.mat(o.skin), darkMat = RW.mat(o.trousers);

  /* Legs with boots, swinging from the hip. */
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(0.17 * side, 1.02, 0); g.add(hip);
    RW.cyl(0.14, 0.17, 0.78, 8, darkMat, 0, -0.39, 0, hip);
    RW.box(0.24, 0.16, 0.42, RW.mat(0x4a3220), 0, -0.86, 0.08, hip);
    return hip;
  }
  const legL = leg(-1), legR = leg(1);

  /* Coat: flared skirt, torso, belt with coal purse, brass buttons. */
  const skirt = RW.cyl(0.42, 0.66, 0.85, 12, coatMat, 0, 1.18, 0, g);
  skirt.castShadow = true;
  RW.cyl(0.4, 0.46, 0.78, 12, coatMat, 0, 1.92, 0, g);
  const belt = RW.cyl(0.48, 0.48, 0.17, 12, RW.mat(0x5a3d22), 0, 1.56, 0, g);
  belt.castShadow = false;
  const purse = RW.box(0.34, 0.4, 0.2, RW.mat(0x8a6742), 0.46, 1.32, 0.12, g);
  purse.rotation.z = 0.12;
  RW.box(0.36, 0.12, 0.22, trimMat, 0.46, 1.54, 0.12, g);
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), trimMat);
    btn.position.set(0, 2.14 - i * 0.24, 0.45); g.add(btn);
  }
  /* Chest sash in festival red, diagonal. */
  const sash = RW.box(0.2, 0.95, 0.06, RW.mat(o.scarf), 0.05, 1.95, 0.44, g);
  sash.rotation.z = 0.6;

  /* Arms from the shoulder; right hand carries the lantern. */
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(0.5 * side, 2.22, 0); g.add(shoulder);
    const upper = RW.cyl(0.13, 0.15, 0.72, 8, coatMat, 0, -0.36, 0, shoulder);
    upper.rotation.z = 0.1 * side;
    const cuff = RW.cyl(0.17, 0.17, 0.16, 8, trimMat, 0.04 * side, -0.72, 0, shoulder);
    cuff.castShadow = false;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
    hand.position.set(0.05 * side, -0.86, 0); hand.castShadow = true; shoulder.add(hand);
    return shoulder;
  }
  const armL = arm(-1), armR = arm(1);

  let lantern = null, lanternLight = null;
  if (o.lantern) {
    lantern = new THREE.Group(); lantern.position.set(0.05, -1.12, 0.1); armR.add(lantern);
    RW.cyl(0.03, 0.03, 0.3, 5, trimMat, 0, 0.16, 0, lantern);
    RW.cone(0.26, 0.22, 8, trimMat, 0, 0.02, 0, lantern);
    const glass = RW.cyl(0.19, 0.22, 0.42, 8,
      RW.mat(0xffd97a, { emissive: 0xffb84d, emissiveIntensity: 2.0 }), 0, -0.28, 0, lantern);
    glass.castShadow = false;
    RW.cyl(0.24, 0.2, 0.1, 8, trimMat, 0, -0.53, 0, lantern);
    lanternLight = new THREE.PointLight(0xffb84d, 14, 17, 1.8);
    lanternLight.position.set(0, -0.28, 0); lantern.add(lanternLight);
  }

  /* Head, hair, hat. */
  const head = new THREE.Group(); head.position.y = 2.62; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
  skull.castShadow = true; head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    RW.mat(o.hair || 0x4a2e1c));
  hair.position.set(0, 0.05, -0.05); head.add(hair);
  [-0.13, 0.13].forEach(function (x) { /* eyes, for the close shots */
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), RW.mat(0x241a12));
    eye.position.set(x, 0.03, 0.31); head.add(eye);
  });
  if (o.hatStyle === 'wide') {
    const brim = RW.cyl(0.62, 0.66, 0.07, 18, RW.mat(o.hat), 0, 0.3, 0, head);
    brim.rotation.x = 0.06;
    RW.cyl(0.34, 0.4, 0.42, 14, RW.mat(o.hat), 0, 0.52, 0, head);
    RW.cyl(0.41, 0.41, 0.13, 14, RW.mat(o.scarf), 0, 0.36, 0, head);
    const feather = RW.box(0.07, 0.55, 0.16, RW.mat(0xe8b860), 0.38, 0.62, -0.1, head);
    feather.rotation.z = -0.35;
  } else if (o.hatStyle === 'toll') { /* Bramm's tall tollkeeper hat */
    RW.cyl(0.5, 0.54, 0.07, 16, RW.mat(0x23232e), 0, 0.3, 0, head);
    RW.cyl(0.34, 0.38, 0.72, 14, RW.mat(0x23232e), 0, 0.68, 0, head);
    RW.cyl(0.39, 0.39, 0.16, 14, trimMat, 0, 0.42, 0, head);
  } else if (o.hatStyle === 'cap') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      RW.mat(o.hat));
    cap.position.y = 0.1; head.add(cap);
    RW.box(0.44, 0.05, 0.3, RW.mat(o.hat), 0, 0.14, 0.42, head);
  }

  /* Streaming scarf: three segments the animator waves behind her. */
  const scarfSegs = [];
  let parent = g, px = 0, py = 2.38, pz = -0.3;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group(); seg.position.set(px, py, pz); parent.add(seg);
    const cloth = RW.box(0.34 - i * 0.05, 0.09, 0.62, RW.mat(o.scarf), 0, 0, -0.31, seg);
    cloth.castShadow = true;
    scarfSegs.push(seg);
    parent = seg; px = 0; py = 0; pz = -0.62;
  }
  const collar = RW.cyl(0.36, 0.42, 0.24, 12, RW.mat(o.scarf), 0, 2.4, 0, g);
  collar.castShadow = false;

  g.scale.setScalar(o.scale);
  g.userData.parts = { legL: legL, legR: legR, armL: armL, armR: armR, head: head,
    scarfSegs: scarfSegs, lantern: lantern, lanternLight: lanternLight, skirt: skirt };
  return g;
};

/* Pose a person: walk cycle, idle sway, crank grip, lantern raised. */
RW.posePerson = function posePerson(person, pose, time, speed) {
  const p = person.userData.parts;
  const swing = Math.sin(time * (speed > 0.1 ? 9.5 : 1.6));
  const amp = speed > 0.1 ? RW.clamp(speed / 7, 0.35, 1) : 0.05;
  if (pose === 'crank') {
    /* Both hands on the great wheel, body leaning into the turn. */
    const turn = Math.sin(time * 2.4);
    p.armR.rotation.set(-1.85 + turn * 0.55, 0, -0.25);
    p.armL.rotation.set(-1.85 - turn * 0.55, 0, 0.25);
    p.legL.rotation.x = 0.42; p.legR.rotation.x = -0.3;
    person.rotation.x = 0.1 + turn * 0.03;
    p.head.rotation.x = -0.12;
  } else if (pose === 'lantern') {
    p.armR.rotation.set(-2.55, 0, -0.35);           /* lantern held high */
    p.armL.rotation.x = swing * 0.3;
    p.legL.rotation.x = swing * amp * 0.7;
    p.legR.rotation.x = -swing * amp * 0.7;
    person.rotation.x = 0;
    p.head.rotation.x = -0.22;                       /* looking up at the lamps */
  } else if (pose === 'drive') {
    p.armR.rotation.set(-0.95, 0, -0.15);
    p.armL.rotation.set(-0.95, 0, 0.15);
    p.legL.rotation.x = -0.5; p.legR.rotation.x = -0.5;
    person.rotation.x = 0;
  } else if (pose === 'toll') { /* Bramm: toll-bell raised, pointing */
    p.armR.rotation.set(-2.9 + Math.sin(time * 3.2) * 0.18, 0, -0.2);
    p.armL.rotation.set(-1.35, 0, 0.55);
    p.legL.rotation.x = 0.18; p.legR.rotation.x = -0.18;
    person.rotation.x = 0;
  } else { /* walk / idle */
    p.legL.rotation.x = swing * amp * 0.85;
    p.legR.rotation.x = -swing * amp * 0.85;
    p.armL.rotation.x = -swing * amp * 0.65;
    p.armR.rotation.x = swing * amp * 0.4 - 0.12;
    p.armL.rotation.z = 0.08; p.armR.rotation.z = -0.08;
    person.rotation.x = speed > 0.1 ? 0.06 : 0;
    p.head.rotation.x = 0;
  }
  person.position.y += speed > 0.1 && pose === 'walk' ? Math.abs(Math.cos(time * 9.5)) * 0.07 : 0;
  /* Scarf streams with speed and the evening breeze. */
  const stream = 0.35 + RW.clamp(speed / 9, 0, 0.75);
  p.scarfSegs.forEach(function (seg, i) {
    seg.rotation.x = -stream + Math.sin(time * 5.2 - i * 1.15) * 0.22;
    seg.rotation.y = Math.sin(time * 3.7 - i * 0.9) * 0.28;
  });
  if (p.lantern) p.lantern.rotation.z = Math.sin(time * 2.3) * 0.14;
};
