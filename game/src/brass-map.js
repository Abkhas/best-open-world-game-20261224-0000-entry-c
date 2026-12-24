/* RINGWARDEN — brass-map.js
   The brass ring-map: a working map that matches the world. Its four
   rings rotate in exact sync with the real stone rings (same rotation.y,
   same notch), districts colour lit or blue-dark, bridges tick where the
   real bridges stand, and the warden, both trams and the quest diamond
   ride their true positions. A static minimap would fail the city. */
'use strict';

RW.drawRingMap = function drawRingMap(canvas, detailed) {
  const S = RW.state;
  const g = canvas.getContext('2d');
  const W = canvas.width, cx = W / 2, cy = W / 2;
  const scale = (W / 2 - 8) / 112; /* world radius 112 -> map edge */
  g.clearRect(0, 0, W, W);

  /* Canal water and outer shore. */
  g.fillStyle = '#173a56';
  g.beginPath(); g.arc(cx, cy, 106 * scale, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2c4a3a';
  g.beginPath(); g.arc(cx, cy, 112 * scale, 0, Math.PI * 2);
  g.arc(cx, cy, 99 * scale, 0, Math.PI * 2, true); g.fill();

  /* District sectors, rotated with their real ring. */
  RW.DISTRICTS.forEach(function (district) {
    const ring = RW.RINGS[district.ring];
    const rot = RW.ringGroups[district.ring].rotation.y;
    const a0 = district.sector * Math.PI * 2 / 3 - rot + 0.015;
    const a1 = (district.sector + 1) * Math.PI * 2 / 3 - rot - 0.015;
    const lit = RW.districtState[district.name].lit;
    g.beginPath();
    g.arc(cx, cy, (ring.radius + RW.RING_HALF) * scale, a0, a1);
    g.arc(cx, cy, (ring.radius - RW.RING_HALF) * scale, a1, a0, true);
    g.closePath();
    g.fillStyle = lit ? '#e8cf9a' : '#2c4470';
    g.fill();
    g.strokeStyle = lit ? 'rgba(122,84,32,0.65)' : 'rgba(125,156,201,0.8)';
    g.lineWidth = detailed ? 2 : 1;
    g.stroke();
    /* Avenue line through the sector. */
    g.beginPath();
    g.arc(cx, cy, ring.radius * scale, a0, a1);
    g.strokeStyle = lit ? 'rgba(255,248,230,0.9)' : 'rgba(160,190,230,0.55)';
    g.lineWidth = detailed ? 5 : 2.5;
    g.stroke();
    if (detailed) {
      const mid = (a0 + a1) / 2;
      const lx = cx + Math.cos(mid) * ring.radius * scale;
      const ly = cy + Math.sin(mid) * ring.radius * scale;
      g.save();
      g.translate(lx, ly);
      g.rotate(mid + Math.PI / 2 + (Math.sin(mid) > 0.15 ? Math.PI : 0));
      g.fillStyle = lit ? '#4a3418' : '#bcd2f5';
      g.font = '800 15px Trebuchet MS, Verdana, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((lit ? '' : '☾ ') + district.name, 0, 0);
      g.restore();
    }
  });

  /* Bridges: ticks at the real lane angles of each ring. */
  g.strokeStyle = '#f3e5c3';
  RW.RINGS.forEach(function (ring, ri) {
    const rot = RW.ringGroups[ri].rotation.y;
    g.lineWidth = detailed ? 4 : 2;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 - rot;
      const r0 = (ring.radius - RW.RING_HALF - 3) * scale;
      const r1 = (ring.radius + RW.RING_HALF + 3) * scale;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }
  });

  /* Festival plaza + Clock Spire. */
  g.fillStyle = '#f0dfba';
  g.beginPath(); g.arc(cx, cy, RW.CENTER_RADIUS * scale, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c7502e';
  g.beginPath(); g.arc(cx, cy, Math.max(3, 3.4 * scale), 0, Math.PI * 2); g.fill();

  /* Landmarks as brass dots (named on the full map's side list). */
  RW.LANDMARKS.forEach(function (lm) {
    const ring = RW.RINGS[lm.ring];
    const a = lm.angle - RW.ringGroups[lm.ring].rotation.y;
    const r = (ring.radius + 5.6) * scale;
    g.fillStyle = '#c9973f';
    g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, detailed ? 4 : 2.2, 0, Math.PI * 2); g.fill();
  });

  function dot(worldX, worldZ, color, radius, ring) {
    const x = cx + worldX * scale, y = cy + worldZ * scale;
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fill();
    if (ring) { g.strokeStyle = ring; g.lineWidth = 2; g.stroke(); }
    return [x, y];
  }
  /* Choir tram (teal), Bramm (black-gold, ringed red), quest diamond. */
  dot(Math.cos(S.choirTram.angle) * RW.RINGS[S.choirTram.ring].radius,
      Math.sin(S.choirTram.angle) * RW.RINGS[S.choirTram.ring].radius, '#3f8f7a', detailed ? 6 : 3.5);
  dot(Math.cos(S.bramm.angle) * RW.RINGS[S.bramm.ring].radius,
      Math.sin(S.bramm.angle) * RW.RINGS[S.bramm.ring].radius, '#23232e', detailed ? 7 : 4.5, '#ff8a5c');
  const target = RW.taskTarget();
  if (target) {
    const x = cx + target.pos.x * scale, y = cy + target.pos.z * scale;
    const s = detailed ? 11 : 7;
    g.fillStyle = '#ffb84d';
    g.beginPath();
    g.moveTo(x, y - s); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7, y);
    g.closePath(); g.fill();
    g.strokeStyle = '#7a2e18'; g.lineWidth = 2; g.stroke();
  }

  /* The warden: a white arrow on her true heading. */
  const px = cx + S.player.pos.x * scale, py = cy + S.player.pos.z * scale;
  const heading = S.player.inTram ? S.tram.heading : S.player.heading;
  g.save();
  g.translate(px, py);
  g.rotate(Math.atan2(Math.cos(heading), Math.sin(heading)));
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#1f6f6b'; g.lineWidth = 2;
  const s = detailed ? 13 : 8.5;
  g.beginPath();
  g.moveTo(s, 0); g.lineTo(-s * 0.75, s * 0.62); g.lineTo(-s * 0.35, 0); g.lineTo(-s * 0.75, -s * 0.62);
  g.closePath(); g.fill(); g.stroke();
  g.restore();

  /* North marker. */
  g.fillStyle = '#ffe9b0';
  g.font = '900 ' + (detailed ? 22 : 13) + 'px Trebuchet MS, Verdana, sans-serif';
  g.textAlign = 'center';
  g.fillText('N', cx, detailed ? 30 : 17);
};

RW.refreshFullMap = function refreshFullMap() {
  RW.drawRingMap(document.getElementById('fullMapCanvas'), true);
  const list = document.getElementById('districtList');
  let html = '';
  RW.RINGS.forEach(function (ring, ri) {
    html += '<li class="ringName">' + ring.name + ' · ' + ring.avenue + '</li>';
    RW.DISTRICTS.filter(function (d) { return d.ring === ri; }).forEach(function (d) {
      const lit = RW.districtState[d.name].lit;
      html += '<li class="' + (lit ? 'lit' : 'dark') + '">' + (lit ? '✦ ' : '☾ ') + d.name +
        (lit ? '' : ' — dark') + '</li>';
    });
  });
  list.innerHTML = html;
  const S = RW.state;
  const task = RW.TASKS[S.taskIndex];
  document.getElementById('fullMapRoute').textContent = task
    ? 'Route: ' + task.title + ' — ' + task.district + '. Bramm is ' +
      Math.round(S.brammProgress * 100) + '% of the way to the Vault.'
    : 'The bell has rung.';
};
