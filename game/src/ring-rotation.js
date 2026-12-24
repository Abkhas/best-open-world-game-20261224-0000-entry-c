/* RINGWARDEN — ring-rotation.js
   The mutation verb: TURN the city. Cranking a ring rotates every street,
   bridge, sign, house and tram line on it a quarter-turn, with weight.
   The alignment you open reconnects one dark district — and cuts another
   off, and Bramm's toll-tram rides the road you just made toward the
   Festival Vault. Your shortcut is also his. */
'use strict';

/* Which ring the player is standing on, from radius alone. */
RW.ringAtRadius = function ringAtRadius(r) {
  let best = -1, bestDist = 1e9;
  RW.RINGS.forEach(function (ring, i) {
    const d = Math.abs(r - ring.radius);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return bestDist <= RW.RING_HALF + 2.5 ? best : -1;
};

/* Bridges line up when neighbouring rings share a notch (multiples of the
   45-degree lane spacing). Mid-turn, nothing lines up. */
RW.bridgesAligned = function bridgesAligned(innerRing) {
  if (RW.state.cranking) return false;
  const a = RW.ringGroups[innerRing].rotation.y;
  const b = innerRing + 1 < 4 ? RW.ringGroups[innerRing + 1].rotation.y : 0;
  const diff = Math.abs(RW.angleWrap(a - b)) % (Math.PI / 4);
  return Math.min(diff, Math.PI / 4 - diff) < 0.06;
};

/* Start turning a ring. mode: 'crank' (2 coal), 'stair' (free, slow,
   the bell clock pays), 'bribe' (5 coal, Tobin winds it for you). */
RW.turnRing = function turnRing(ringIndex, mode) {
  const S = RW.state;
  if (S.cranking || S.over) return false;
  if (mode === 'crank' && S.coal < RW.PRICES.crankCoal) {
    RW.showToast('Not enough coal', 'Finish a festival task, or take the long stair — it is free.');
    return false;
  }
  if (mode === 'bribe' && S.coal < RW.PRICES.bribeCoal) {
    RW.showToast('Tobin shakes his head', 'Five coal, Warden. His palm is not a charity.');
    return false;
  }
  if (mode === 'crank') S.coal -= RW.PRICES.crankCoal;
  if (mode === 'bribe') S.coal -= RW.PRICES.bribeCoal;
  if (mode === 'stair') S.bellSeconds = Math.max(0, S.bellSeconds - RW.PRICES.stairSeconds * 0.35);
  const group = RW.ringGroups[ringIndex];
  S.cranking = {
    ring: ringIndex, mode: mode,
    from: group.rotation.y, to: group.rotation.y + Math.PI / 2,
    t: 0, dur: mode === 'stair' ? 7.5 : 4.2, lastAngle: group.rotation.y,
  };
  RW.Audio.rumble();
  RW.showToast('The ' + RW.RINGS[ringIndex].name + ' turns…',
    'Every street on it moves. Bramm is watching the alignment.');
  return true;
};

/* Consequences when a ring settles: one dark district reconnects, another
   is cut off (unless a festival task relit it for good), Bramm advances. */
RW.settleRing = function settleRing(ringIndex, mode) {
  const S = RW.state;
  const darkHere = RW.DISTRICTS.filter(function (d) {
    return (d.ring === ringIndex || d.ring === ringIndex + 1) && !RW.districtState[d.name].lit;
  });
  let relit = null;
  if (darkHere.length) {
    relit = darkHere[0].name;
    RW.setDistrictLit(relit, true);
    RW.Audio.chime();
  }
  let cutOff = null;
  const candidates = RW.DISTRICTS.filter(function (d) {
    return d.ring === ringIndex && RW.districtState[d.name].lit &&
      d.name !== relit && !S.protectedDistricts[d.name];
  });
  if (candidates.length && relit) {
    cutOff = candidates[Math.floor(RW.rand() * candidates.length)].name;
    RW.setDistrictLit(cutOff, false);
  }
  const advance = mode === 'crank' ? 0.17 : mode === 'stair' ? 0.1 : 0.05;
  S.brammProgress = Math.min(1, S.brammProgress + advance);
  RW.Audio.tollBell();
  const parts = [];
  if (relit) parts.push(relit + ' lights up');
  if (cutOff) parts.push(cutOff + ' goes dark');
  parts.push("Bramm's toll-tram rolls closer to the Vault");
  RW.showToast(RW.RINGS[ringIndex].name + ' aligned', parts.join(' · ') + '.');
  RW.refreshQuest();
};

RW.updateRotation = function updateRotation(dt) {
  const S = RW.state;
  RW.ringGroups.forEach(function (group, i) {
    const arc = group.userData.arc;
    if (S.cranking && S.cranking.ring === i) {
      arc.material.opacity = 0.55 + Math.sin(performance.now() * 0.012) * 0.3;
      arc.rotation.z = -group.rotation.y;
    } else if (arc.material.opacity > 0) {
      arc.material.opacity = Math.max(0, arc.material.opacity - dt * 1.4);
    }
  });
  if (!S.cranking) return;
  const C = S.cranking;
  C.t += dt / C.dur;
  const t = RW.clamp(C.t, 0, 1);
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const group = RW.ringGroups[C.ring];
  const angle = RW.lerp(C.from, C.to, eased);
  const delta = angle - C.lastAngle;
  C.lastAngle = angle;
  group.rotation.y = angle;

  /* The great crank wheel spins; ratchet clicks as notches pass. */
  RW.CRANKS.filter(function (c) { return c.ring === C.ring; }).forEach(function (c) {
    if (c.wheel) c.wheel.rotation.z -= delta * 6;
  });
  if (Math.floor(eased * 12) !== C.lastNotch) { C.lastNotch = Math.floor(eased * 12); RW.Audio.ratchet(); }

  /* Anyone standing or riding on the turning ring is carried with it. */
  const playerR = Math.hypot(S.player.pos.x, S.player.pos.z);
  if (RW.ringAtRadius(playerR) === C.ring && !S.player.inTram) {
    const cos = Math.cos(delta), sin = Math.sin(delta);
    const x = S.player.pos.x, z = S.player.pos.z;
    S.player.pos.x = x * cos + z * sin;
    S.player.pos.z = -x * sin + z * cos;
    S.player.heading -= delta;
    S.cameraYaw -= delta;
  }
  if (S.tram.ring === C.ring) S.tram.angle -= delta;
  if (S.bramm.ring === C.ring) S.bramm.angle -= delta;
  if (S.choirTram.ring === C.ring) S.choirTram.angle -= delta;

  if (C.t >= 1) {
    group.rotation.y = C.to;
    const mode = C.mode, ring = C.ring;
    S.cranking = null;
    RW.settleRing(ring, mode);
  }
};
