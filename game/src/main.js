/* RINGWARDEN — main.js
   Boots the city of Vessal, owns game state, the third-person camera that
   frames the distance, foot and tram movement, Bramm's advance, the bell
   clock, and the four screenshot presets (?shot=cover|tram|lantern|map)
   that stage real gameplay states at 30-50% progress. */
'use strict';

RW.state = {
  over: false, coal: 8, bellSeconds: 720, taskIndex: 0, tasksDone: 0,
  ringsTurned: 0, brammProgress: 0.18, cranking: null,
  protectedDistricts: {}, dialogueOpen: false, dialogueLock: false,
  cameraYaw: Math.PI, cameraPitch: 0.34, cameraDist: 13, cameraSide: 0,
  cameraIdle: 0, shot: null, shotTime: 0, mapOpen: false, nearCrank: null,
  player: {
    pos: new THREE.Vector3(39.4, 2.6, 2.4), heading: Math.PI, speed: 0,
    vel: new THREE.Vector3(), inTram: false, pose: 'walk', stepTimer: 0,
  },
  tram: { ring: 1, angle: 0.42, radius: 44, speed: 0, heading: 0, radial: null },
  bramm: { ring: 1, angle: -0.62, speed: 0.021, heading: 0 },
  choirTram: { ring: 3, angle: 2.4, speed: 0.016, heading: 0 },
};

RW.setupScene = function setupScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById('game').appendChild(renderer.domElement);
  RW.renderer = renderer;

  const scene = new THREE.Scene();
  RW.scene = scene;
  RW.camera = new THREE.PerspectiveCamera(57, window.innerWidth / window.innerHeight, 0.1, 900);

  /* Golden-hour dusk: warm low sun, cool sky bounce, long shadows. */
  scene.add(new THREE.HemisphereLight(0xbdd4f5, 0x8a6742, 0.95));
  const sun = new THREE.DirectionalLight(0xffc98a, 2.6);
  sun.position.set(-130, 95, -80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -125; sun.shadow.camera.right = 125;
  sun.shadow.camera.top = 125; sun.shadow.camera.bottom = -125;
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 380;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  const bounce = new THREE.DirectionalLight(0x8fb0d8, 0.5);
  bounce.position.set(90, 60, 110); scene.add(bounce);

  RW.buildSky(scene);
  RW.buildCity(scene);
  RW.buildCrowd(scene);

  /* The warden, Bramm on his toll-tram platform, and the three trams. */
  RW.warden = RW.buildPerson({
    coat: 0x1f6f6b, trim: 0xe8b860, hat: 0x17555a, scarf: 0xc7502e,
    hatStyle: 'wide', lantern: true, scale: 1.12,
  });
  scene.add(RW.warden);
  RW.creamTram = RW.buildTram(RW.TRAMS[0]); scene.add(RW.creamTram);
  RW.tollTram = RW.buildTram(RW.TRAMS[1]); scene.add(RW.tollTram);
  RW.choirTramObj = RW.buildTram(RW.TRAMS[2]); scene.add(RW.choirTramObj);
  RW.brammFigure = RW.buildPerson({
    coat: 0x23232e, trim: 0xe8b860, hat: 0x23232e, scarf: 0xe8b860,
    hatStyle: 'toll', lantern: false, scale: 1.08, hair: 0x888888,
  });
  RW.brammFigure.position.set(-0.55, 1.32, 3.0);
  RW.tollTram.add(RW.brammFigure);
  RW.choirDriver = RW.buildPerson({
    coat: 0xeef0e6, trim: 0x3f8f7a, hat: 0xeef0e6, scarf: 0x3f8f7a,
    hatStyle: 'cap', lantern: false, scale: 0.95,
  });
  RW.choirDriver.position.set(-0.55, 1.32, 3.0);
  RW.choirTramObj.add(RW.choirDriver);

  window.addEventListener('resize', function () {
    RW.camera.aspect = window.innerWidth / window.innerHeight;
    RW.camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
};

/* ---- Interactions ---------------------------------------------------- */
RW.nearestCrank = function nearestCrank() {
  const S = RW.state;
  let best = null, bestDist = 6.5;
  RW.CRANKS.forEach(function (crank) {
    const d = crank.worldPos().distanceTo(S.player.pos);
    if (d < bestDist) { bestDist = d; best = crank; }
  });
  return best;
};
RW.nearestPerson = function nearestPerson() {
  const S = RW.state;
  let best = null, bestDist = 5;
  RW.namedPeople.forEach(function (np) {
    const d = np.worldPos().distanceTo(S.player.pos);
    if (d < bestDist) { bestDist = d; best = np; }
  });
  return best;
};

RW.onInteract = function onInteract() {
  const S = RW.state;
  if (S.over) return;
  if (S.dialogueOpen) { RW.hideDialogue(); return; }
  if (S.player.inTram) { RW.Audio.tramBell(); return; }
  const person = RW.nearestPerson();
  if (person) { RW.talkTo(person); return; }
  if (S.taskIndex === RW.TASKS.length - 1 &&
      Math.hypot(S.player.pos.x, S.player.pos.z) < 9) {
    RW.completeTask(); return;
  }
  const crank = RW.nearestCrank();
  if (crank) {
    RW.showToast(RW.RINGS[crank.ring].name + ' crank',
      'Choose below: crank 2 coal · long stair free · bribe Tobin 5 coal.');
  }
};

RW.onCrankChoice = function onCrankChoice(mode) {
  const S = RW.state;
  const crank = S.nearCrank || RW.nearestCrank();
  if (!crank || S.player.inTram) return;
  if (RW.turnRing(crank.ring, mode)) {
    S.ringsTurned++;
    S.player.pose = 'crank';
    /* Face the great wheel while it turns. */
    const wp = crank.worldPos();
    S.player.heading = Math.atan2(wp.x - S.player.pos.x, wp.z - S.player.pos.z);
  }
};

RW.onTramToggle = function onTramToggle() {
  const S = RW.state;
  if (S.over) return;
  if (S.player.inTram) {
    S.player.inTram = false;
    const side = new THREE.Vector3(Math.cos(S.tram.heading), 0, -Math.sin(S.tram.heading));
    S.player.pos.copy(RW.creamTram.position).addScaledVector(side, 3.2);
    S.player.heading = S.tram.heading;
    RW.showToast('Off the tram', 'WASD walk · F drive again · E interact');
  } else if (RW.creamTram.position.distanceTo(S.player.pos) < 7) {
    S.player.inTram = true;
    S.cameraYaw = S.tram.heading;
    RW.Audio.tramBell();
    RW.showToast('Cream Line tram', 'W/S throttle · A/D cross a lined-up bridge · F step off');
  }
};

RW.onMapToggle = function onMapToggle() {
  const S = RW.state;
  S.mapOpen = !S.mapOpen;
  document.getElementById('fullMap').style.display = S.mapOpen ? 'flex' : 'none';
  if (S.mapOpen) RW.refreshFullMap();
};

/* ---- Movement -------------------------------------------------------- */
RW.updatePlayer = function updatePlayer(dt, time) {
  const S = RW.state, P = S.player;
  if (P.inTram) {
    const axes = RW.moveAxes();
    const T = S.tram;
    T.speed += axes.forward * 9 * dt;
    T.speed -= T.speed * 0.55 * dt;
    T.speed = RW.clamp(T.speed, -7, 17);
    if (!T.radial) {
      T.angle += T.speed * dt / T.radius;
      /* A/D: cross to the next ring where a bridge lines up. */
      const laneOff = Math.abs(((T.angle % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4));
      const nearLane = Math.min(laneOff, Math.PI / 4 - laneOff) < 0.14;
      if (axes.strafe !== 0 && nearLane && Math.abs(T.speed) < 6) {
        const targetRing = T.ring + (axes.strafe > 0 ? 1 : -1);
        if (targetRing >= 0 && targetRing < 4 && RW.bridgesAligned(Math.min(T.ring, targetRing))) {
          T.radial = { from: T.radius, to: RW.RINGS[targetRing].radius, t: 0, ring: targetRing };
          RW.Audio.tramBell();
        } else if (targetRing >= 0 && targetRing < 4) {
          RW.showToast('The bridge does not line up', 'Crank a ring until the lanes meet.');
          T.speed = 0;
        }
      }
    } else {
      T.radial.t += dt / 1.5;
      const t = RW.clamp(T.radial.t, 0, 1);
      T.radius = RW.lerp(T.radial.from, T.radial.to, t * t * (3 - 2 * t));
      if (T.radial.t >= 1) { T.ring = T.radial.ring; T.radial = null; }
    }
    T.heading = T.speed >= 0 ? -T.angle : Math.PI - T.angle;
    if (T.radial) {
      const inward = T.radial.to < T.radial.from;
      T.heading = Math.atan2((inward ? -1 : 1) * Math.cos(T.angle), (inward ? -1 : 1) * Math.sin(T.angle));
    }
    RW.placeTram(RW.creamTram, T.radius, T.angle, T.speed >= 0 ? 1 : -1);
    if (T.radial) RW.creamTram.rotation.y = T.heading;
    P.pos.copy(RW.creamTram.position);
    P.heading = T.heading;
    P.speed = Math.abs(T.speed);
    RW.warden.position.copy(RW.creamTram.position);
    RW.warden.position.y += 1.32;
    const local = new THREE.Vector3(-0.55, 0, 3.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), T.heading);
    RW.warden.position.add(local);
    RW.warden.rotation.y = T.heading;
    RW.posePerson(RW.warden, 'drive', time, 0);
    RW.creamTram.userData.parts.wheels.forEach(function (w) { w.rotation.x += T.speed * dt * 1.9; });
    return;
  }

  const axes = RW.moveAxes();
  const moving = axes.forward !== 0 || axes.strafe !== 0;
  const inWater = RW.groundHeightAt(P.pos.x, P.pos.z) < 0.45;
  const topSpeed = (axes.sprint ? 11.5 : 7.2) * (inWater ? 0.45 : 1);
  const wish = new THREE.Vector3();
  if (moving && !S.cranking) {
    const fwd = new THREE.Vector3(Math.sin(S.cameraYaw), 0, Math.cos(S.cameraYaw));
    const right = new THREE.Vector3(-Math.cos(S.cameraYaw), 0, Math.sin(S.cameraYaw));
    wish.addScaledVector(fwd, axes.forward).addScaledVector(right, -axes.strafe);
    wish.normalize().multiplyScalar(topSpeed);
    const targetHeading = Math.atan2(wish.x, wish.z);
    P.heading += RW.angleWrap(targetHeading - P.heading) * Math.min(1, dt * 10);
    P.pose = 'walk';
  }
  P.vel.lerp(wish, Math.min(1, dt * (moving ? 7 : 10)));
  P.pos.addScaledVector(P.vel, dt);
  P.speed = P.vel.length();

  /* Building collision: push out of house and landmark circles. */
  RW.colliders.forEach(function (c) {
    let cx = c.x, cz = c.z;
    if (c.ring !== undefined) {
      const a = c.angle - RW.ringGroups[c.ring].rotation.y;
      cx = Math.cos(a) * c.radius; cz = Math.sin(a) * c.radius;
    }
    const dx = P.pos.x - cx, dz = P.pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < c.r * c.r && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      P.pos.x = cx + dx / d * c.r;
      P.pos.z = cz + dz / d * c.r;
    }
  });
  const r = Math.hypot(P.pos.x, P.pos.z);
  if (r > 108) { P.pos.x *= 108 / r; P.pos.z *= 108 / r; }
  P.pos.y = RW.groundHeightAt(P.pos.x, P.pos.z);
  if (inWater && P.speed > 2) {
    P.stepTimer -= dt;
    if (P.stepTimer <= 0) { P.stepTimer = 0.4; RW.Audio.splash(); }
  } else if (P.speed > 2) {
    P.stepTimer -= dt;
    if (P.stepTimer <= 0) { P.stepTimer = axes.sprint ? 0.3 : 0.42; RW.Audio.step(); }
  }

  RW.warden.position.copy(P.pos);
  RW.warden.rotation.y = P.heading;
  const pose = S.cranking ? 'crank' : (P.pose === 'lantern' && !moving ? 'lantern' : 'walk');
  RW.posePerson(RW.warden, pose, time, P.speed);
  RW.warden.position.y = P.pos.y + (pose === 'walk' && P.speed > 0.1
    ? Math.abs(Math.cos(time * 9.5)) * 0.07 : 0);
};

/* Bramm rides the alignments toward the Vault; the choir loops outside. */
RW.updateRivalTrams = function updateRivalTrams(dt, time) {
  const S = RW.state;
  if (!S.shot && !S.over) {
    S.brammProgress = Math.min(1, S.brammProgress + dt * 0.0016);
    if (S.brammProgress >= 1) RW.endGame(false);
  }
  const targetRing = S.brammProgress > 0.78 ? 0 : S.brammProgress > 0.42 ? 1 : 2;
  S.bramm.ring = S.shot ? S.bramm.ring : targetRing;
  S.bramm.angle += dt * (0.02 + S.brammProgress * 0.03);
  S.bramm.heading = -S.bramm.angle;
  RW.placeTram(RW.tollTram, RW.RINGS[S.bramm.ring].radius, S.bramm.angle, 1);
  RW.posePerson(RW.brammFigure, 'toll', time, 0);
  RW.tollTram.userData.parts.wheels.forEach(function (w) { w.rotation.x += dt * 2.4; });
  RW.tollTram.userData.parts.bell.rotation.z = Math.sin(time * 3.2) * 0.3;

  S.choirTram.angle -= dt * 0.017;
  S.choirTram.heading = Math.PI - S.choirTram.angle;
  RW.placeTram(RW.choirTramObj, RW.RINGS[S.choirTram.ring].radius, S.choirTram.angle, -1);
  RW.posePerson(RW.choirDriver, 'drive', time, 0);
  RW.choirTramObj.userData.parts.wheels.forEach(function (w) { w.rotation.x -= dt * 1.8; });
};

/* Third-person camera: behind and beside the warden, framing distance. */
RW.updateCamera = function updateCamera(dt) {
  const S = RW.state;
  S.cameraIdle += dt;
  if (!S.shot && S.cameraIdle > 2.5 && S.player.speed > 2) {
    const targetYaw = S.player.inTram ? S.tram.heading : S.player.heading;
    S.cameraYaw += RW.angleWrap(targetYaw - S.cameraYaw) * Math.min(1, dt * 1.1);
  }
  const focus = (S.player.inTram ? RW.creamTram.position : S.player.pos).clone();
  focus.y += S.player.inTram ? 3.4 : 2.7;
  const fwd = new THREE.Vector3(Math.sin(S.cameraYaw), 0, Math.cos(S.cameraYaw));
  const right = new THREE.Vector3(-Math.cos(S.cameraYaw), 0, Math.sin(S.cameraYaw));
  const camPos = focus.clone()
    .addScaledVector(fwd, -Math.cos(S.cameraPitch) * S.cameraDist)
    .addScaledVector(right, S.cameraSide)
    .add(new THREE.Vector3(0, Math.sin(S.cameraPitch) * S.cameraDist, 0));
  const minY = RW.groundHeightAt(camPos.x, camPos.z) + 1.1;
  if (camPos.y < minY) camPos.y = minY;
  RW.camera.position.lerp(camPos, S.shot ? 1 : Math.min(1, dt * 7));
  const look = focus.clone().addScaledVector(fwd, 7);
  look.y -= 0.6;
  RW.camera.lookAt(look);
};

/* Prompts and the priced ribbon follow what the warden stands beside. */
RW.updatePrompts = function updatePrompts() {
  const S = RW.state;
  const ribbon = document.getElementById('ribbon');
  S.nearCrank = S.player.inTram ? null : RW.nearestCrank();
  const showRibbon = !S.mapOpen && (S.nearCrank || S.shot === 'cover');
  ribbon.style.display = showRibbon ? 'block' : 'none';
  if (S.nearCrank) {
    document.getElementById('ribbonDecision').textContent =
      'Turn the ' + RW.RINGS[S.nearCrank.ring].name + ' 90° — or Bramm takes the Vault first';
  }
  if (S.shot || S.mapOpen) { RW.showPrompt(''); return; }
  if (S.player.inTram) {
    RW.showPrompt('W/S throttle · A/D cross a lined-up bridge · F step off');
    return;
  }
  const person = RW.nearestPerson();
  if (person) { RW.showPrompt('E — talk to ' + person.spec.name); return; }
  if (RW.creamTram.position.distanceTo(S.player.pos) < 7) {
    RW.showPrompt('F — drive the Cream Line tram'); return;
  }
  if (S.nearCrank) { RW.showPrompt('1 crank · 2 long stair · 3 bribe Tobin'); return; }
  RW.showPrompt('');
};

/* ---- Screenshot presets: real states, staged deterministically ------- */
RW.applyShot = function applyShot(name) {
  const S = RW.state;
  S.shot = name;
  S.protectedDistricts = {};
  if (name === 'cover') {
    S.tasksDone = 4; S.taskIndex = 4; S.coal = 14; S.bellSeconds = 462;
    S.brammProgress = 0.55; S.bramm.ring = 1; S.bramm.angle = -0.44;
    S.tram.ring = 1; S.tram.angle = 0.52; S.tram.radius = 44; S.tram.speed = 0;
    S.player.pos.set(40.7, RW.RINGS[1].height, 2.9);
    S.player.heading = Math.PI + 0.42; S.player.pose = 'crank';
    S.cameraYaw = Math.PI + 0.42; S.cameraPitch = 0.36; S.cameraDist = 7.4; S.cameraSide = 3.1;
    S.cranking = null;
    RW.ringGroups[1].rotation.y = -0.32; /* Market Ring caught mid-turn */
    RW.ringGroups[1].userData.arc.material.opacity = 0.75;
    document.getElementById('ribbonDecision').textContent =
      'Turn the Market Ring 90° — or Bramm takes the Vault first';
  } else if (name === 'tram') {
    S.tasksDone = 4; S.taskIndex = 4; S.coal = 14; S.bellSeconds = 378;
    S.brammProgress = 0.62; S.bramm.ring = 1; S.bramm.angle = 2.55;
    S.player.inTram = true;
    S.tram.ring = 2; S.tram.angle = Math.PI; S.tram.radius = 55; S.tram.speed = 11;
    S.tram.radial = { from: 66, to: 44, t: 0.5, ring: 1 };
    S.cameraYaw = Math.atan2(-Math.cos(S.tram.angle), -Math.sin(S.tram.angle)) + 0.42;
    S.cameraPitch = 0.32; S.cameraDist = 14.5; S.cameraSide = 3.4;
    RW.showToast('Escorting the choir across the bridge', 'The Market Ring alignment holds — for now');
  } else if (name === 'lantern') {
    S.tasksDone = 6; S.taskIndex = 6; S.coal = 18; S.bellSeconds = 303;
    S.brammProgress = 0.7; S.bramm.ring = 1; S.bramm.angle = 5.15;
    S.tram.ring = 2; S.tram.angle = 5.95; S.tram.radius = 66; S.tram.speed = 0;
    RW.setDistrictLit('Theatre Bend', true);
    S.protectedDistricts['Theatre Bend'] = true;
    const a = 5.55;
    S.player.pos.copy(RW.polar(62.4, a, RW.RINGS[2].height));
    S.player.heading = Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI + 0.5;
    S.player.pose = 'lantern';
    S.cameraYaw = S.player.heading + Math.PI - 0.62; S.cameraPitch = 0.3;
    S.cameraDist = 8.2; S.cameraSide = 1.9;
    RW.showDialogue('Mira the Lamplighter',
      'There — Theatre Bend answers, window by window. Two districts still dark, Warden, and Bramm is ringing his toll-bell above us.');
    RW.showToast('Task complete — Lanterns for Theatre Bend', '+4 coal · Theatre Bend relit · 10/12 districts lit');
  } else if (name === 'map') {
    S.tasksDone = 7; S.taskIndex = 7; S.coal = 22; S.bellSeconds = 277;
    S.brammProgress = 0.82; S.bramm.ring = 0; S.bramm.angle = 0.9;
    S.tram.ring = 3; S.tram.angle = 0.35; S.tram.radius = 90; S.tram.speed = 0;
    RW.setDistrictLit('Theatre Bend', true);
    RW.setDistrictLit('Ropewalk', true);
    S.protectedDistricts['Theatre Bend'] = true;
    S.protectedDistricts['Ropewalk'] = true;
    RW.ringGroups[1].rotation.y = -Math.PI / 2; /* the turn you made, on the map */
    RW.ringGroups[2].rotation.y = -Math.PI / 4;
    const a = 0.8;
    S.player.pos.copy(RW.polar(90, a, RW.RINGS[3].height));
    S.player.heading = -a;
    S.cameraYaw = -a + 0.4; S.cameraPitch = 0.62; S.cameraDist = 26; S.cameraSide = 0;
    S.mapOpen = true;
    document.getElementById('fullMap').style.display = 'flex';
  }
  RW.refreshQuest();
  RW.updatePurse();
  if (S.mapOpen) RW.refreshFullMap();
};

/* ---- Boot + main loop -------------------------------------------------- */
RW.boot = function boot() {
  RW.setupScene();
  RW.bindInput();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) RW.applyShot(shot);
  else {
    RW.refreshQuest();
    RW.showToast('RINGWARDEN — the city of Vessal',
      'Reconnect 12 districts before the Festival Bell. Bramm rides your alignments.');
  }
  RW.placeTram(RW.creamTram, RW.state.tram.radius, RW.state.tram.angle, 1);
  console.log('RINGWARDEN counts', RW.auditCounts());

  let last = performance.now();
  let mapTimer = 0;
  let frameCount = 0;
  function frame(now) {
    /* Screenshot presets are staged states: freeze the shadow map after
       the first frames and stop after the state settles, so headless
       capture stays fast and deterministic. Live play never stops. */
    if (RW.state.shot && ++frameCount > 22) return;
    if (RW.state.shot && frameCount === 6) RW.renderer.shadowMap.autoUpdate = false;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const S = RW.state;
    S.shotTime += dt;
    const time = S.shot ? 40 + Math.min(S.shotTime, 3) * 0.35 : now / 1000;

    if (!S.shot && !S.over) {
      S.bellSeconds -= dt;
      if (S.bellSeconds <= 0) {
        S.bellSeconds = 0;
        if (RW.litDistrictCount() >= 11) RW.endGame(true);
        else RW.endGame(false);
      }
    }
    RW.updateRotation(dt);
    RW.updatePlayer(dt, time);
    RW.updateRivalTrams(dt, time);
    if (!S.player.inTram) {
      RW.placeTram(RW.creamTram, S.tram.radius, S.tram.angle, 1);
    }
    RW.updateCrowd(dt, time);
    RW.updateCamera(dt);
    RW.updatePrompts();
    RW.updatePurse();
    if (!S.shot || frameCount < 12) {
      RW.drawCompass();
      RW.drawRingMap(document.getElementById('minimap'), false);
    }
    if (S.mapOpen) {
      mapTimer -= dt;
      if (mapTimer <= 0) { mapTimer = 0.25; RW.refreshFullMap(); }
    }
    RW.renderer.render(RW.scene, RW.camera);
    RW.updateLabels(RW.camera);
  }
  requestAnimationFrame(frame);
};

window.addEventListener('DOMContentLoaded', RW.boot);
