import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();
globalThis.window.location = { href: 'https://example.com/game/' };

const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, recalculateSynergies } = await import('../src/core/simulation.js');
const {
  generateRoomCode,
  buildInviteUrl,
  serializeSnapshot,
  applySnapshot
} = await import('../src/systems/network.js');

test('generateRoomCode returns 4-char unambiguous uppercase codes and buildInviteUrl sets ?room=', () => {
  for (let i = 0; i < 20; i++) {
    const code = generateRoomCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{4}$/);
  }
  const url = buildInviteUrl('ABCD');
  assert.equal(new URL(url).searchParams.get('room'), 'ABCD');
});

test('serializeSnapshot hides blue troops and blue synergies during 1v1 blind prep', () => {
  const hostState = createInitialState();
  hostState.gameMode = 'skirmish';
  hostState.phase = 'prep';
  hostState.blueGold = 7;
  hostState.redGold = 10;
  spawnUnit(hostState, 'espadachin', 'blue', 160, 520);
  spawnUnit(hostState, 'espadachin', 'blue', 200, 520);
  spawnUnit(hostState, 'espadachin', 'blue', 240, 520);
  spawnUnit(hostState, 'espadachin', 'blue', 280, 520);
  spawnUnit(hostState, 'arquero', 'red', 225, 160);
  recalculateSynergies(hostState);

  const snap = serializeSnapshot(hostState);
  assert.equal(snap.units.length, 1);
  assert.equal(snap.units[0].team, 'red');
  assert.deepEqual(snap.activeSynergies.blue, {});
  assert.equal(snap.blueGold, 14); // Masked during prep
});

test('serializeSnapshot reveals all troops in battle and applySnapshot preserves guest invalidX', () => {
  const hostState = createInitialState();
  hostState.gameMode = 'skirmish';
  hostState.currentMap = 'puentes';
  resetMatchState(hostState);
  hostState.phase = 'battle';
  hostState.gameSpeed = 2;
  hostState.banners.red.hp = 250;
  spawnUnit(hostState, 'escudero', 'blue', 120, 500);
  spawnUnit(hostState, 'mago', 'red', 320, 180);

  const guestState = createInitialState();
  guestState.effects.push({ type: 'invalidX', x: 100, y: 100, life: 0.3, maxLife: 0.45 });

  const snap = serializeSnapshot(hostState);
  applySnapshot(guestState, snap);

  assert.equal(guestState.currentMap, 'puentes');
  assert.equal(guestState.phase, 'battle');
  assert.equal(guestState.gameSpeed, 2);
  assert.equal(guestState.banners.red.hp, 250);
  assert.equal(guestState.units.length, 2);
  assert.equal(guestState.effects.some((e) => e.type === 'invalidX'), true);
});
