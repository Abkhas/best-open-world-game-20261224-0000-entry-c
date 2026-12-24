# RINGWARDEN — turn the Market Ring 90° or Bramm's toll-tram takes the Festival Vault first: 4 turning rings, 12 named districts, 24 landmarks, 36 streets, 9 festival tasks, 3 trams, 8 crank stations

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/best-open-world-game-20261224-0000-entry-c/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/best-open-world-game-20261224-0000-entry-c/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

The city of Vessal sits on 4 concentric stone rings that turn
independently. You are its young Ringwarden, on foot and driving the
cream ring-tram. Crank a ring and every street, bridge, district sign and
tram line on it moves — permanently, for everyone, including Master
Tollkeeper Bramm, whose black-and-gold toll-tram advances along whatever
alignment you open. Your shortcut is also his road to the Festival Vault.

Reconnect 12 named districts before the Festival Bell. Every alignment is
a priced choice: crank 90° for 2 coal, take the long stair free and slow,
or bribe Tobin the gatekeeper 5 coal. The alignment that relights one
district cuts another off blue-dark — unless a festival task relit it for
good.

- True 3D third-person open world (vendored three.js, no network):
  horizon landmarks with live distances, compass with quest and Bramm
  bearings, and a brass ring-map whose rings rotate in exact sync with
  the real city, notch for notch
- 4 turning rings, 12 named districts, 24 landmarks, 36 streets
  (4 avenues + 32 radial lanes), 9 festival tasks, 3 trams, 8 crank
  stations — every count audited against `game/src/city-data.js`
- Cross the world on foot or by tram; trams cross only bridges that line
  up, so route choice is a decision, not a menu
- Named people to talk to (Mira, Tobin, Sister Ansel, Pell, Juno, Captain
  Wren), townsfolk, choir, pigeons, chimney smoke, laundry, mill sails
- Original procedural WebAudio: festival bell, crank ratchet, tram bell,
  toll bell, lantern chime

Controls: WASD walk/drive, Shift sprint, drag the mouse to orbit, wheel
dollies, E interact/talk, F drive/step off the tram, A/D cross a lined-up
bridge while driving, 1/2/3 priced crank choices at a crank station,
M brass map, R restart after the bell. Play: `node serve.ts`, then open
the local address it prints. The game is static files under `game/` and
plays offline in desktop Chrome.

Turn the city, and the Tollkeeper rides the road you just made.
