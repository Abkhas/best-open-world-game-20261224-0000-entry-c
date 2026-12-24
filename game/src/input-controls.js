/* RINGWARDEN — input-controls.js
   Keyboard and mouse: WASD walk/drive, Shift sprint, drag to orbit the
   camera around the warden, wheel to dolly, E interact, F tram, M brass
   map, 1/2/3 the priced crank choices, R restart. */
'use strict';

RW.keys = {};
RW.bindInput = function bindInput() {
  window.addEventListener('keydown', function (e) {
    RW.keys[e.code] = true;
    RW.Audio.unlock();
    if (e.code === 'KeyE') RW.onInteract();
    if (e.code === 'KeyF') RW.onTramToggle();
    if (e.code === 'KeyM') RW.onMapToggle();
    if (e.code === 'KeyR' && RW.state.over) location.reload();
    if (e.code === 'Digit1') RW.onCrankChoice('crank');
    if (e.code === 'Digit2') RW.onCrankChoice('stair');
    if (e.code === 'Digit3') RW.onCrankChoice('bribe');
    if (['ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { RW.keys[e.code] = false; });

  let dragging = false, lastX = 0, lastY = 0;
  window.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('#ribbonOptions')) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    RW.Audio.unlock();
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const S = RW.state;
    S.cameraYaw -= (e.clientX - lastX) * 0.0052;
    S.cameraPitch = RW.clamp(S.cameraPitch + (e.clientY - lastY) * 0.004, 0.06, 1.15);
    lastX = e.clientX; lastY = e.clientY;
    S.cameraIdle = 0;
  });
  window.addEventListener('pointerup', function () { dragging = false; });
  window.addEventListener('wheel', function (e) {
    const S = RW.state;
    S.cameraDist = RW.clamp(S.cameraDist + Math.sign(e.deltaY) * 1.6, 5.5, 34);
  }, { passive: true });

  document.querySelectorAll('#ribbonOptions .opt').forEach(function (btn) {
    btn.addEventListener('click', function () {
      RW.Audio.unlock();
      RW.onCrankChoice(btn.getAttribute('data-choice'));
    });
  });
};

RW.moveAxes = function moveAxes() {
  const k = RW.keys;
  return {
    forward: (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0),
    strafe: (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0),
    sprint: !!(k.ShiftLeft || k.ShiftRight),
  };
};
