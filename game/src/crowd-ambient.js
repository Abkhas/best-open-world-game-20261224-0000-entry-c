/* RINGWARDEN — crowd-ambient.js
   The living city: townsfolk walking the avenues (they ride their ring
   when it turns), the six named people you can talk to, pigeons circling
   the spire, chimney smoke, laundry snapping over the lanes, and the
   mill sails turning. At least six motions are mid-pose in every shot. */
'use strict';

RW.buildCrowd = function buildCrowd(scene) {
  RW.walkers = []; RW.namedPeople = []; RW.pigeons = []; RW.smokePuffs = []; RW.laundry = [];
  const coats = [0xc7502e, 0x51779e, 0x3f8f7a, 0xd98a3d, 0x7a4a7e, 0x8c5a2e, 0xeef0e6, 0xb84a32];
  const hats = ['wide', 'cap', 'cap', 'none'];

  /* Avenue walkers, parented to their ring so rotation carries them. */
  for (let i = 0; i < 30; i++) {
    const ri = i % 4, ring = RW.RINGS[ri];
    const person = RW.buildPerson({
      coat: coats[i % coats.length], hat: coats[(i + 3) % coats.length],
      scarf: coats[(i + 5) % coats.length], hatStyle: hats[i % hats.length],
      lantern: i % 3 === 0, scale: RW.randRange(0.88, 0.98),
    });
    RW.ringGroups[ri].add(person);
    RW.walkers.push({
      person: person, ring: ri,
      angle: RW.rand() * Math.PI * 2,
      radius: ring.radius + (i % 2 === 0 ? -4.6 : 4.6) + RW.randRange(-0.5, 0.5),
      dir: i % 3 === 0 ? -1 : 1,
      speed: RW.randRange(1.1, 2.0),
      phase: RW.rand() * 10,
    });
  }

  /* The named people, waiting where their task says they are. */
  RW.PEOPLE.forEach(function (spec) {
    const ring = RW.RINGS[spec.ring];
    const person = RW.buildPerson({
      coat: spec.coat, hat: spec.coat, scarf: 0xe8b860, hatStyle: 'wide',
      lantern: spec.name.indexOf('Mira') === 0, scale: 0.97,
    });
    person.position.copy(RW.polar(ring.radius - 4.7, spec.angle, ring.height));
    person.rotation.y = Math.atan2(Math.cos(spec.angle), Math.sin(spec.angle)) + Math.PI;
    RW.ringGroups[spec.ring].add(person);
    RW.namedPeople.push({
      spec: spec, person: person,
      worldPos: function () { return person.getWorldPosition(new THREE.Vector3()); },
    });
  });

  /* Choir singers who gather at Choir Steps (and ride in shot two). */
  RW.choir = [];
  for (let i = 0; i < 6; i++) {
    const singer = RW.buildPerson({
      coat: 0xeef0e6, trim: 0xe8b860, hat: 0xeef0e6, scarf: 0x3f8f7a,
      hatStyle: 'cap', lantern: i % 2 === 0, scale: 0.92,
    });
    const a = 2.62 + (i - 2.5) * 0.055;
    singer.position.copy(RW.polar(RW.RINGS[0].radius - 4.4, a, RW.RINGS[0].height));
    singer.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI;
    RW.ringGroups[0].add(singer);
    RW.choir.push(singer);
  }

  /* Pigeons: two-triangle birds circling the Clock Spire. */
  const pigeonMat = new THREE.MeshBasicMaterial({ color: 0x4a5468, side: THREE.DoubleSide });
  for (let i = 0; i < 20; i++) {
    const bird = new THREE.Group();
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0, 0, 0.32, -0.85, 0, -0.28, 0, 0, -0.2,
      0, 0, 0.32, 0, 0, -0.2, 0.85, 0, -0.28,
    ]), 3));
    wingGeo.computeVertexNormals();
    const wings = new THREE.Mesh(wingGeo, pigeonMat);
    bird.add(wings);
    scene.add(bird);
    RW.pigeons.push({
      bird: bird, wings: wings,
      radius: RW.randRange(34, 96), height: RW.randRange(24, 44),
      angle: RW.rand() * Math.PI * 2, speed: RW.randRange(0.05, 0.11) * (i % 2 ? 1 : -1),
      phase: RW.rand() * 10,
    });
  }

  /* Chimney smoke: soft sprite puffs rising from the foundry stacks. */
  const smokeCv = document.createElement('canvas'); smokeCv.width = smokeCv.height = 64;
  const sg = smokeCv.getContext('2d');
  const grad = sg.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(240,235,228,0.85)'); grad.addColorStop(1, 'rgba(240,235,228,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(smokeCv);
  RW.smokeStacks.forEach(function (stack) {
    for (let i = 0; i < 9; i++) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({
        map: smokeTex, transparent: true, opacity: 0.4, depthWrite: false,
      }));
      puff.position.copy(stack.local);
      RW.ringGroups[stack.ring].add(puff);
      RW.smokePuffs.push({ puff: puff, base: stack.local.clone(), t: i / 9 });
    }
  });

  /* Laundry lines over the inner lanes, snapping in the evening breeze. */
  const laundryColors = [0xf6ecd4, 0xc7502e, 0x9fc2d8, 0xe8b860, 0x9fe0c9];
  for (let i = 0; i < 26; i++) {
    const ri = 1 + (i % 3), ring = RW.RINGS[ri];
    const a = RW.rand() * Math.PI * 2;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05),
      new THREE.MeshStandardMaterial({ color: laundryColors[i % laundryColors.length],
        side: THREE.DoubleSide, roughness: 0.95 }));
    cloth.position.copy(RW.polar(ring.radius - 7.6, a, ring.height + RW.randRange(4.6, 6.4)));
    cloth.rotation.y = -a;
    cloth.castShadow = true;
    RW.ringGroups[ri].add(cloth);
    RW.laundry.push({ cloth: cloth, phase: RW.rand() * 10 });
  }
};

RW.updateCrowd = function updateCrowd(dt, time) {
  RW.walkers.forEach(function (w) {
    w.angle += w.dir * w.speed * dt / w.radius;
    const ring = RW.RINGS[w.ring];
    w.person.position.copy(RW.polar(w.radius, w.angle, ring.height));
    w.person.rotation.y = w.dir >= 0 ? -w.angle : Math.PI - w.angle;
    RW.posePerson(w.person, 'walk', time + w.phase, w.speed * 2.2);
  });
  RW.namedPeople.forEach(function (np, i) {
    RW.posePerson(np.person, 'walk', time + i * 1.7, 0);
  });
  RW.choir.forEach(function (singer, i) {
    RW.posePerson(singer, i % 2 ? 'lantern' : 'walk', time + i, 0);
    singer.position.y = RW.RINGS[0].height + Math.abs(Math.sin(time * 2.2 + i)) * 0.06;
  });
  RW.pigeons.forEach(function (p) {
    p.angle += p.speed * dt;
    p.bird.position.set(Math.cos(p.angle) * p.radius,
      p.height + Math.sin(time * 1.3 + p.phase) * 1.6, Math.sin(p.angle) * p.radius);
    p.bird.rotation.y = p.speed >= 0 ? -p.angle : Math.PI - p.angle;
    p.wings.rotation.x = Math.sin(time * 11 + p.phase) * 0.55;
    p.wings.scale.y = 1;
  });
  RW.smokePuffs.forEach(function (s) {
    s.t += dt * 0.14; if (s.t > 1) s.t -= 1;
    s.puff.position.set(s.base.x + s.t * 5.5, s.base.y + s.t * 9, s.base.z + s.t * 2.2);
    const scale = 2.2 + s.t * 6.5;
    s.puff.scale.set(scale, scale, 1);
    s.puff.material.opacity = 0.42 * (1 - s.t) * Math.min(1, s.t * 6);
  });
  RW.laundry.forEach(function (l) {
    l.cloth.rotation.x = Math.sin(time * 2.6 + l.phase) * 0.38;
    l.cloth.rotation.z = Math.sin(time * 3.4 + l.phase) * 0.16;
  });
  if (RW.millSails) RW.millSails.rotation.z += dt * 0.55;
  if (RW.clouds) RW.clouds.forEach(function (cloud, i) {
    cloud.position.x += dt * (0.55 + i * 0.02);
    if (cloud.position.x > 360) cloud.position.x = -360;
  });
  if (RW.water) RW.water.material.emissiveIntensity = 0.5 + Math.sin(time * 1.4) * 0.12;
  if (RW.spireBell) RW.spireBell.material.emissiveIntensity = 1.0 + Math.sin(time * 2.0) * 0.3;
};
