/* RINGWARDEN — festival-tasks.js
   The 9 festival tasks that pull the warden across all four rings:
   lanterns, bell-rope, clock-oil, saffron, the choir escort, and relighting
   the three dark districts for good before ringing the Festival Bell.
   Each task names a person and a district; the quest tracker, compass
   bearing and brass map all point at the same living target. */
'use strict';

/* Where the current task wants you: the named person if they stand in the
   city, else the district sign, else the Clock Spire for the finale. */
RW.taskTarget = function taskTarget() {
  const S = RW.state;
  const task = RW.TASKS[S.taskIndex];
  if (!task) return null;
  if (S.taskIndex === RW.TASKS.length - 1) {
    return { pos: new THREE.Vector3(0, RW.CENTER_HEIGHT + 6, 0), label: 'Clock Spire' };
  }
  const person = RW.namedPeople.find(function (np) { return np.spec.name === task.npc; });
  if (person) return { pos: person.worldPos().add(new THREE.Vector3(0, 3.2, 0)), label: task.npc };
  const district = RW.districtState[task.district];
  if (district) return { pos: district.worldPos(), label: task.district };
  return { pos: new THREE.Vector3(0, 10, 0), label: task.district };
};

RW.refreshQuest = function refreshQuest() {
  const S = RW.state;
  const task = RW.TASKS[S.taskIndex];
  const countEl = document.getElementById('questCount');
  const titleEl = document.getElementById('questTitle');
  const bodyEl = document.getElementById('questBody');
  const pipsEl = document.getElementById('questPips');
  const distEl = document.getElementById('questDistricts');
  if (!task) {
    countEl.textContent = '9/9';
    titleEl.textContent = 'The Festival Bell Rings';
    bodyEl.textContent = 'Every district that can be lit, is lit.';
  } else {
    countEl.textContent = (S.taskIndex + 1) + '/9 · ' + S.tasksDone + ' done';
    titleEl.textContent = task.title;
    bodyEl.textContent = task.body;
  }
  pipsEl.textContent = '●'.repeat(S.tasksDone) + '○'.repeat(9 - S.tasksDone);
  const lit = RW.litDistrictCount();
  distEl.textContent = 'Districts lit ' + lit + '/12';
  document.getElementById('minimapLit').textContent = lit + '/12 lit';
  const dark = 12 - lit;
  document.getElementById('darkLabel').textContent =
    dark === 0 ? 'EVERY DISTRICT LIT' : dark + (dark === 1 ? ' DISTRICT DARK' : ' DISTRICTS DARK');
};

/* Talk to a named person: their line, then the task completes if it is theirs. */
RW.talkTo = function talkTo(namedPerson) {
  const S = RW.state;
  const task = RW.TASKS[S.taskIndex];
  RW.showDialogue(namedPerson.spec.name, namedPerson.spec.line);
  if (task && task.npc === namedPerson.spec.name && !S.dialogueLock) {
    S.dialogueLock = true;
    setTimeout(function () { S.dialogueLock = false; RW.completeTask(); }, 2600);
  }
};

RW.completeTask = function completeTask() {
  const S = RW.state;
  const task = RW.TASKS[S.taskIndex];
  if (!task || S.over) return;
  S.tasksDone++;
  if (task.coal) { S.coal += task.coal; RW.Audio.coin(); }
  let note = task.coal ? '+' + task.coal + ' coal' : 'The bell is yours to ring';
  if (task.relight) {
    RW.setDistrictLit(task.relight, true);
    S.protectedDistricts[task.relight] = true;
    note += ' · ' + task.relight + ' relit for good';
    RW.Audio.chime();
  }
  RW.Audio.bell(false);
  RW.showToast('Task complete — ' + task.title, note + ' · ' + RW.litDistrictCount() + '/12 districts lit');
  S.taskIndex++;
  if (S.taskIndex >= RW.TASKS.length) { RW.endGame(true); return; }
  RW.refreshQuest();
};

/* Win/lose: ring the bell with the city lit, or Bramm / the clock wins. */
RW.endGame = function endGame(won, reason) {
  const S = RW.state;
  if (S.over) return;
  S.over = true;
  const lit = RW.litDistrictCount();
  document.getElementById('endTitle').textContent = won ? '🔔 THE FESTIVAL BELL RINGS' : '☾ THE TOLLS ARE DUE';
  document.getElementById('endBody').textContent = won
    ? 'You turned the city street by street and brought ' + lit + ' of 12 districts ' +
      'into the light before Bramm could collect a single toll. Vessal dances on ' +
      'rings you aligned.'
    : (reason || 'The bell hour struck with districts still dark, and Bramm\'s ' +
      'toll-tram rolled through the Vault gate on a road you opened.');
  document.getElementById('endStats').textContent =
    'Tasks ' + S.tasksDone + '/9 · districts lit ' + lit + '/12 · coal ' + S.coal +
    ' · rings turned ' + S.ringsTurned;
  document.getElementById('endCard').style.display = 'block';
  if (won) { RW.Audio.bell(true); setTimeout(function () { RW.Audio.bell(true); }, 700); }
  else RW.Audio.tollBell();
};
