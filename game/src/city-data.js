/* RINGWARDEN — city-data.js
   The countable city of Vessal, in one place. Every number in the title,
   the HUD footer and the README is audited against these arrays:
   4 rings, 12 districts, 24 landmarks, 36 streets, 9 festival tasks,
   3 trams, 8 crank stations. If a count is not in here, it is not claimed. */
'use strict';
const RW = window.RW = {};

/* Deterministic seed: screenshots and first-run layout are the same city. */
RW.seed = 20261224;
RW.rand = function rand() {
  RW.seed = (RW.seed * 1664525 + 1013904223) >>> 0;
  return RW.seed / 4294967296;
};
RW.randRange = function randRange(lo, hi) { return lo + RW.rand() * (hi - lo); };
RW.pick = function pick(list) { return list[Math.floor(RW.rand() * list.length) % list.length]; };
RW.clamp = function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
RW.lerp = function lerp(a, b, t) { return a + (b - a) * t; };
RW.angleWrap = function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
/* World position on a ring: angle 0 = east (+x), growing toward south (+z). */
RW.polar = function polar(radius, angle, y) {
  return new THREE.Vector3(Math.cos(angle) * radius, y || 0, Math.sin(angle) * radius);
};

/* ---- The four turning rings, inner to outer. Heights step down so each
        ring overlooks the next; canals run in the gaps between them. ---- */
RW.RINGS = [
  { name: 'Bell Ring',    radius: 24, height: 3.4, avenue: 'Bell Avenue',    stone: 0xcdbb96 },
  { name: 'Market Ring',  radius: 44, height: 2.6, avenue: 'Market Avenue',  stone: 0xd8c49c },
  { name: 'Lantern Ring', radius: 66, height: 1.8, avenue: 'Lantern Avenue', stone: 0xc4b28e },
  { name: 'Outer Ring',   radius: 90, height: 1.0, avenue: 'Harbour Avenue', stone: 0xb7a888 },
];
RW.RING_HALF = 8.5;          /* half-width of each ring platform */
RW.CENTER_RADIUS = 15;       /* festival plaza around the Clock Spire */
RW.CENTER_HEIGHT = 4.4;
RW.CITY_EDGE = 101;          /* outer parapet; the hills begin beyond */

/* ---- 12 districts: three 120-degree sectors on every ring. A district is
        LIT while its festival circuit is connected; cranking a ring can
        cut one off (blue-dark, moon sign) or bring it back. ---- */
RW.DISTRICTS = [
  { name: 'Vault Quarter',    ring: 0, sector: 0, roof: 0xb84a32, wall: 0xf0dfba },
  { name: 'Bellfoundry',      ring: 0, sector: 1, roof: 0x8c5a2e, wall: 0xe8d3ac },
  { name: 'Choir Steps',      ring: 0, sector: 2, roof: 0x51779e, wall: 0xece0c4 },
  { name: 'Spice Rows',       ring: 1, sector: 0, roof: 0xc75b39, wall: 0xf4e3ba },
  { name: 'Fountain Court',   ring: 1, sector: 1, roof: 0x3f8f7a, wall: 0xeef0d2 },
  { name: 'Tramwright Yard',  ring: 1, sector: 2, roof: 0x74563a, wall: 0xe2d0aa },
  { name: 'Lantern Rows',     ring: 2, sector: 0, roof: 0xd98a3d, wall: 0xf6e7c2 },
  { name: "Millers' Reach",   ring: 2, sector: 1, roof: 0x9c6b46, wall: 0xe9dcbc },
  { name: 'Theatre Bend',     ring: 2, sector: 2, roof: 0x7a4a7e, wall: 0xe6d8c8 },
  { name: 'Observatory Fields', ring: 3, sector: 0, roof: 0x46648c, wall: 0xe8e2cc },
  { name: 'Ropewalk',         ring: 3, sector: 1, roof: 0xa85838, wall: 0xead9b4 },
  { name: 'Darkwater Docks',  ring: 3, sector: 2, roof: 0x3e5a66, wall: 0xdccfb2 },
];
/* The three districts cut off when the game opens (9 lit / 3 dark). */
RW.START_DARK = ['Theatre Bend', 'Ropewalk', 'Darkwater Docks'];

/* ---- 24 landmarks: six per ring, tall enough to steer by. `kind` picks
        the silhouette world-build.js raises; `angle` is its home notch. ---- */
RW.LANDMARKS = [
  { name: 'Festival Vault',   ring: 0, angle: 0.30, kind: 'vault',   tall: 13 },
  { name: 'Bellfoundry Stack', ring: 0, angle: 1.35, kind: 'stack',  tall: 15 },
  { name: 'Choir Arch',       ring: 0, angle: 2.40, kind: 'arch',    tall: 11 },
  { name: 'Toll House',       ring: 0, angle: 3.45, kind: 'tower',   tall: 12 },
  { name: 'Gilded Fountain',  ring: 0, angle: 4.50, kind: 'fountain', tall: 7 },
  { name: 'Warden Statue',    ring: 0, angle: 5.55, kind: 'statue',  tall: 10 },
  { name: 'Spice Dome',       ring: 1, angle: 0.15, kind: 'dome',    tall: 12 },
  { name: 'Market Clock',     ring: 1, angle: 1.20, kind: 'tower',   tall: 14 },
  { name: 'Fountain of Rings', ring: 1, angle: 2.25, kind: 'fountain', tall: 8 },
  { name: 'Tramwright Crane', ring: 1, angle: 3.30, kind: 'crane',   tall: 13 },
  { name: 'Saffron Gate',     ring: 1, angle: 4.35, kind: 'arch',    tall: 11 },
  { name: 'Coal Exchange',    ring: 1, angle: 5.40, kind: 'dome',    tall: 10 },
  { name: 'Lantern Tower',    ring: 2, angle: 0.45, kind: 'tower',   tall: 15 },
  { name: 'Great Mill',       ring: 2, angle: 1.50, kind: 'mill',    tall: 14 },
  { name: 'Theatre of Bells', ring: 2, angle: 2.55, kind: 'theatre', tall: 11 },
  { name: 'Moon Gate',        ring: 2, angle: 3.60, kind: 'arch',    tall: 10 },
  { name: 'Kite Spire',       ring: 2, angle: 4.65, kind: 'spire',   tall: 16 },
  { name: 'Bakers Chimney',   ring: 2, angle: 5.70, kind: 'stack',   tall: 12 },
  { name: 'Observatory',      ring: 3, angle: 0.60, kind: 'observatory', tall: 13 },
  { name: 'Ropewalk Crane',   ring: 3, angle: 1.65, kind: 'crane',   tall: 12 },
  { name: 'Harbour Light',    ring: 3, angle: 2.70, kind: 'lighthouse', tall: 16 },
  { name: 'Tide Arch',        ring: 3, angle: 3.75, kind: 'arch',    tall: 10 },
  { name: 'Salt Dome',        ring: 3, angle: 4.80, kind: 'dome',    tall: 11 },
  { name: 'Outer Bell',       ring: 3, angle: 5.85, kind: 'tower',   tall: 13 },
];

/* ---- 36 streets: the 4 ring avenues plus 8 radial lanes on every ring.
        Radial lanes carry the bridges; when a ring turns, its lanes swing
        away from the next ring's lanes and the bridge stops lining up. ---- */
RW.RADIAL_NAMES = [
  ['Vault Lane', 'Foundry Lane', 'Choir Lane', 'Toll Lane', 'Fountain Lane', 'Statue Lane', 'Cinder Lane', 'Brass Lane'],
  ['Spice Lane', 'Saffron Lane', 'Court Lane', 'Crane Lane', 'Gate Lane', 'Coal Lane', 'Awning Lane', 'Barrel Lane'],
  ['Lantern Lane', 'Miller Lane', 'Theatre Lane', 'Moon Lane', 'Kite Lane', 'Baker Lane', 'Paper Lane', 'Ribbon Lane'],
  ['Star Lane', 'Rope Lane', 'Harbour Lane', 'Tide Lane', 'Salt Lane', 'Bell Lane', 'Anchor Lane', 'Gull Lane'],
];
RW.STREETS = [];
RW.RINGS.forEach(function (ring, i) {
  RW.STREETS.push({ name: ring.avenue, ring: i, kind: 'avenue', angle: 0 });
  RW.RADIAL_NAMES[i].forEach(function (name, k) {
    RW.STREETS.push({ name: name, ring: i, kind: 'radial', angle: k * Math.PI / 4 });
  });
});

/* ---- 8 crank stations: two per ring, on bridge parapets. Cranking turns
        that ring one quarter (90 degrees) for 2 coal; the long stair is
        free and slow; Tobin the gatekeeper can be bribed for 5. ---- */
RW.CRANKS = [];
RW.RINGS.forEach(function (ring, i) {
  [0.0, Math.PI].forEach(function (angle, k) {
    RW.CRANKS.push({ ring: i, angle: angle, name: ring.name + ' crank ' + (k + 1) });
  });
});
RW.PRICES = { crankCoal: 2, crankSeconds: 40, stairSeconds: 180, bribeCoal: 5 };

/* ---- 9 festival tasks. Each sends the warden across the rings to a named
        person; finishing one pays coal and can relight a dark district. ---- */
RW.TASKS = [
  { title: 'Hang the First Lanterns', npc: 'Mira the Lamplighter', district: 'Lantern Rows',
    body: 'Hang lanterns with Mira along Lantern Lane.', coal: 3 },
  { title: 'Bell-Rope for the Foundry', npc: 'Old Sef the Founder', district: 'Bellfoundry',
    body: 'Carry the new bell-rope to Old Sef.', coal: 3 },
  { title: 'Oil for the Market Clock', npc: 'Pell the Tramwright', district: 'Tramwright Yard',
    body: 'Fetch clock-oil from Pell at the crane.', coal: 2 },
  { title: 'Spice for the Festival Kitchen', npc: 'Ana of the Spice Rows', district: 'Spice Rows',
    body: 'Deliver saffron to Ana before the ovens light.', coal: 3 },
  { title: 'Escort the Choir Tram', npc: 'Sister Ansel', district: 'Choir Steps',
    body: 'Drive the cream tram and escort the choir to Choir Steps.', coal: 4 },
  { title: 'Lanterns for Theatre Bend', npc: 'Mira the Lamplighter', district: 'Theatre Bend',
    body: 'Hang lanterns in dark Theatre Bend and relight it.', coal: 4, relight: 'Theatre Bend' },
  { title: 'Rope for the Ropewalk', npc: 'Juno the Rope-Maker', district: 'Ropewalk',
    body: 'Bring Juno a coil of festival rope and relight Ropewalk.', coal: 4, relight: 'Ropewalk' },
  { title: 'Lamp-Oil for Darkwater', npc: 'Captain Wren', district: 'Darkwater Docks',
    body: 'Carry lamp-oil to Captain Wren and relight the docks.', coal: 5, relight: 'Darkwater Docks' },
  { title: 'Ring the Festival Bell', npc: 'Tobin the Gatekeeper', district: 'Vault Quarter',
    body: 'Return to the Clock Spire and ring the Festival Bell.', coal: 0 },
];

/* ---- 3 trams. Yours is drivable; Bramm's advances on your alignments;
        the choir tram loops the Outer Ring with singers aboard. ---- */
RW.TRAMS = [
  { name: 'Cream Line tram', driver: 'you',        body: 0xf3e5c3, trim: 0xc7502e },
  { name: "Bramm's toll-tram", driver: 'Bramm',    body: 0x23232e, trim: 0xe8b860 },
  { name: 'Choir tram',      driver: 'Sister Ansel', body: 0xeef0e6, trim: 0x3f8f7a },
];

/* People the warden can talk to, with the line they say when met. */
RW.PEOPLE = [
  { name: 'Mira the Lamplighter', ring: 2, angle: 5.55, coat: 0xd98a3d,
    line: 'Theatre Bend went dark when the Lantern Ring turned, Warden. Hang these with me and the windows will answer one by one.' },
  { name: 'Tobin the Gatekeeper', ring: 1, angle: 0.22, coat: 0x51779e,
    line: 'Crank is two coal, stair is free and slow, and my palm, Warden, is five. Bramm pays his tolls on time — do you?' },
  { name: 'Sister Ansel', ring: 0, angle: 2.62, coat: 0xeef0e6,
    line: 'The choir rides whichever road you open. Open us a kind one, and keep Bramm off our heels.' },
  { name: 'Pell the Tramwright', ring: 1, angle: 3.52, coat: 0x74563a,
    line: 'Your cream tram will cross any bridge that lines up. Line one up wrong and she will tell you about it.' },
  { name: 'Juno the Rope-Maker', ring: 3, angle: 1.85, coat: 0xa85838,
    line: 'Ropewalk is dark and my festival rope is coiled and waiting. Turn us back into the light, Warden.' },
  { name: 'Captain Wren', ring: 3, angle: 5.05, coat: 0x3e5a66,
    line: 'Darkwater lamps are dry. Bring oil before the bell, or Bramm collects the harbour toll himself.' },
];

/* Audit: the claimed counts, checked against the data above. */
RW.auditCounts = function auditCounts() {
  return {
    rings: RW.RINGS.length, districts: RW.DISTRICTS.length,
    landmarks: RW.LANDMARKS.length, streets: RW.STREETS.length,
    tasks: RW.TASKS.length, trams: RW.TRAMS.length, cranks: RW.CRANKS.length,
  };
};
RW.TITLE = "RINGWARDEN — turn the Market Ring 90° or Bramm's toll-tram takes the " +
  'Festival Vault first: 4 turning rings, 12 named districts, 24 landmarks, ' +
  '36 streets, 9 festival tasks, 3 trams, 8 crank stations';
