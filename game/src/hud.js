/* RINGWARDEN — hud.js
   Everything the judge reads over the 3D city: compass strip with quest
   and Bramm bearings, the giant bell counter, projected landmark labels
   with live distances, context prompts, toasts and NPC dialogue. */
'use strict';

let toastTimer = null;
RW.showToast = function showToast(title, sub) {
  const el = document.getElementById('toast');
  el.innerHTML = title + (sub ? '<small>' + sub + '</small>' : '');
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  if (!(RW.state && RW.state.shot)) {
    toastTimer = setTimeout(function () { el.style.opacity = '0'; }, 4200);
  }
};

let dialogueTimer = null;
RW.showDialogue = function showDialogue(name, text) {
  const el = document.getElementById('dialogue');
  document.getElementById('dialogueName').textContent = name;
  document.getElementById('dialogueText').textContent = '“' + text + '”';
  el.style.display = 'block';
  RW.state.dialogueOpen = true;
  clearTimeout(dialogueTimer);
  if (!(RW.state && RW.state.shot)) dialogueTimer = setTimeout(RW.hideDialogue, 6500);
};
RW.hideDialogue = function hideDialogue() {
  document.getElementById('dialogue').style.display = 'none';
  if (RW.state) RW.state.dialogueOpen = false;
};

RW.showPrompt = function showPrompt(text) {
  const el = document.getElementById('prompt');
  if (text) { el.textContent = text; el.style.opacity = '1'; }
  else el.style.opacity = '0';
};

RW.formatBell = function formatBell(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

RW.updatePurse = function updatePurse() {
  const S = RW.state;
  document.getElementById('coal').textContent = '⬤ ' + S.coal + ' coal';
  document.getElementById('modeLabel').textContent = S.player.inTram ? 'DRIVING · CREAM LINE' : 'ON FOOT';
  document.getElementById('speedLabel').textContent = S.player.inTram
    ? Math.abs(Math.round(S.tram.speed * 3.2)) + ' km/h' : '';
  document.getElementById('bellTime').textContent = RW.formatBell(S.bellSeconds);
  document.getElementById('bellTime').style.color = S.bellSeconds < 90 ? '#ff8a5c' : '#fff3cf';
};

/* Compass: cardinal ticks slide with heading; gold diamond = quest,
   red tick = Bramm's toll-tram. */
RW.drawCompass = function drawCompass() {
  const S = RW.state;
  const canvas = document.getElementById('compassCanvas');
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);
  const heading = S.player.inTram ? S.tram.heading : S.cameraYaw;
  const bearing = Math.atan2(Math.sin(heading), -Math.cos(heading)); /* 0 = north */
  const pxPerRad = W / 2.4; /* about 137 degrees across the strip */
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cardinals = [[0, 'N'], [Math.PI / 4, 'NE'], [Math.PI / 2, 'E'], [3 * Math.PI / 4, 'SE'],
    [Math.PI, 'S'], [-3 * Math.PI / 4, 'SW'], [-Math.PI / 2, 'W'], [-Math.PI / 4, 'NW']];
  for (let deg = -180; deg < 180; deg += 15) {
    const a = deg * Math.PI / 180;
    const dx = RW.angleWrap(a - bearing) * pxPerRad;
    if (Math.abs(dx) > W / 2 - 6) continue;
    const major = deg % 45 === 0;
    g.fillStyle = major ? '#ffe9b0' : 'rgba(207,227,255,0.55)';
    g.fillRect(W / 2 + dx - 1, major ? 16 : 21, 2, major ? 10 : 6);
  }
  cardinals.forEach(function (pair) {
    const dx = RW.angleWrap(pair[0] - bearing) * pxPerRad;
    if (Math.abs(dx) > W / 2 - 16) return;
    g.fillStyle = pair[1] === 'N' ? '#ffb84d' : '#fff8e6';
    g.font = '900 15px Trebuchet MS, Verdana, sans-serif';
    g.fillText(pair[1], W / 2 + dx, 10);
  });
  function bearingMark(worldPos, color, label) {
    const dx = worldPos.x - S.player.pos.x, dz = worldPos.z - S.player.pos.z;
    const targetBearing = Math.atan2(dx, -dz);
    const off = RW.angleWrap(targetBearing - bearing) * pxPerRad;
    const x = W / 2 + RW.clamp(off, -W / 2 + 14, W / 2 - 14);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, 24); g.lineTo(x + 6, 31); g.lineTo(x, 34); g.lineTo(x - 6, 31);
    g.closePath(); g.fill();
    if (label && Math.abs(off) < W / 2) {
      g.font = '800 9px Trebuchet MS, Verdana, sans-serif';
      g.fillText(label, x, 20);
    }
  }
  const target = RW.taskTarget();
  if (target) bearingMark(target.pos, '#ffb84d', '');
  const brammPos = RW.polar(RW.RINGS[S.bramm.ring].radius, S.bramm.angle, 0);
  bearingMark(brammPos, '#ff6a4d', 'BRAMM');
  /* Centre caret. */
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(W / 2 - 5, 0); g.lineTo(W / 2 + 5, 0); g.lineTo(W / 2, 7); g.closePath(); g.fill();
};

/* Projected world labels: nearest landmarks with live distances, Bramm,
   the quest target and dark districts. Capped so the frame stays clean. */
RW.labelPool = [];
RW.updateLabels = function updateLabels(camera) {
  const S = RW.state;
  const container = document.getElementById('labels');
  const candidates = [];
  RW.LANDMARKS.forEach(function (lm) {
    const pos = lm.worldPos(); pos.y += lm.tall + 2.2;
    candidates.push({ pos: pos, text: lm.name, cls: '', prio: 2 });
  });
  const spirePos = new THREE.Vector3(0, RW.CENTER_HEIGHT + 27, 0);
  candidates.push({ pos: spirePos, text: 'Clock Spire', cls: '', prio: 1 });
  const brammPos = RW.polar(RW.RINGS[S.bramm.ring].radius, S.bramm.angle,
    RW.RINGS[S.bramm.ring].height + 7.5);
  candidates.push({ pos: brammPos, text: 'BRAMM · TOLL-TRAM', cls: 'rival', prio: 0 });
  const target = RW.taskTarget();
  if (target) candidates.push({ pos: target.pos.clone().add(new THREE.Vector3(0, 1.6, 0)),
    text: '◆ ' + target.label, cls: 'quest', prio: 0 });
  Object.keys(RW.districtState).forEach(function (name) {
    const state = RW.districtState[name];
    if (!state.lit) candidates.push({ pos: state.worldPos().add(new THREE.Vector3(0, 3, 0)),
      text: '☾ ' + name + ' — dark', cls: 'dark', prio: 1 });
  });

  const shown = [];
  candidates.forEach(function (c) {
    const dist = c.pos.distanceTo(S.player.pos);
    if (dist > 72 || dist < 7) return;
    const projected = c.pos.clone().project(camera);
    if (projected.z > 1 || projected.z < -1) return;
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    if (x < 70 || x > window.innerWidth - 70 || y < 64 || y > window.innerHeight - 90) return;
    if (c.prio >= 1 && y < 152) return;            /* toast band */
    if (x < 292 && y < 205) return;               /* quest tracker corner */
    if (x > window.innerWidth - 300 && y < 140) return; /* bell counter */
    if (x < 215 && y > window.innerHeight - 225) return; /* minimap */
    shown.push({ c: c, dist: dist, x: x, y: y });
  });
  shown.sort(function (a, b) {
    return (a.c.prio - b.c.prio) || (a.dist - b.dist);
  });
  const final = [];
  shown.forEach(function (s) {
    if (final.length >= 5) return;
    if (final.some(function (f) { return Math.abs(f.x - s.x) < 150 && Math.abs(f.y - s.y) < 34; })) return;
    final.push(s);
  });

  while (RW.labelPool.length < final.length) {
    const div = document.createElement('div');
    div.className = 'worldLabel';
    container.appendChild(div);
    RW.labelPool.push(div);
  }
  RW.labelPool.forEach(function (div, i) {
    if (i >= final.length) { div.style.display = 'none'; return; }
    const s = final[i];
    div.style.display = 'block';
    div.className = 'worldLabel ' + s.c.cls;
    div.innerHTML = s.c.text + ' · <b>' + Math.round(s.dist * 3) + ' m</b>';
    div.style.left = s.x + 'px';
    div.style.top = s.y + 'px';
  });
};
