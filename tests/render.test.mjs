import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser, makeMockCanvas } from './helpers/mockDom.mjs';

installMockBrowser();

const { MAPS, UNIT_ORDER } = await import('../src/core/config.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, updateSimulation } = await import('../src/core/simulation.js');
const { loadCampaignProgress, unlockAllCampaignProgress, resetCampaignProgress } = await import('../src/core/defense.js');
const { renderGame } = await import('../src/render/renderer.js');
const { renderHomeScene } = await import('../src/scenes/homeScene.js');
const { renderHomeClash } = await import('../src/scenes/homeClash.js');
const { renderCampaignBackdrop } = await import('../src/scenes/campaignMap.js');

test('renderHomeScene and renderHomeClash run cleanly over multiple frames', () => {
  const canvas = makeMockCanvas(450, 700);
  const ctx = canvas.getContext('2d');
  const clashCanvas = makeMockCanvas(320, 96);

  for (let i = 0; i < 5; i++) {
    renderHomeScene(ctx, canvas, i * 0.25, 0.016);
    renderHomeClash(clashCanvas, i * 0.25, 0.016);
  }
  assert.ok(true);
});

test('renderCampaignBackdrop renders all 4 Acts cleanly (fresh & unlocked progress)', () => {
  const bg = makeMockCanvas(400, 520);
  const fg = makeMockCanvas(400, 520);

  resetCampaignProgress();
  const freshProg = loadCampaignProgress();
  for (const actId of [1, 2, 3, 4]) {
    renderCampaignBackdrop(bg, freshProg, 1.0, actId, fg, null);
  }

  unlockAllCampaignProgress();
  const fullProg = loadCampaignProgress();
  for (const actId of [1, 2, 3, 4]) {
    renderCampaignBackdrop(bg, fullProg, 2.0, actId, fg, null);
  }
  resetCampaignProgress();
  assert.ok(true);
});

test('renderGame renders all 5 maps in Skirmish and Defense modes (Blue, Red & dragPreview)', () => {
  const canvas = makeMockCanvas(450, 700);
  const ctx = canvas.getContext('2d');
  const viewport = { width: 450, height: 700, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  const state = createInitialState();

  for (const mode of ['skirmish', 'defense']) {
    for (const mapKey of Object.keys(MAPS)) {
      state.gameMode = mode;
      state.currentMap = mapKey;
      resetMatchState(state);
      state.currentMap = mapKey;

      UNIT_ORDER.forEach((type, idx) => {
        spawnUnit(state, type, 'blue', 90 + idx * 42, 520);
        spawnUnit(state, type, 'red', 90 + idx * 42, 180);
      });

      // Prep phase (Blue + Red guest view + active dragPreview)
      renderGame(ctx, canvas, viewport, state, { viewerTeam: 'blue', isMultiplayer: false });
      renderGame(ctx, canvas, viewport, state, { viewerTeam: 'red', isMultiplayer: true });
      renderGame(ctx, canvas, viewport, state, {
        viewerTeam: 'blue',
        isMultiplayer: false,
        dragPreview: { unitId: 1, x: 225, y: 520, valid: true, overTrash: false, targetSlotId: null }
      });

      // Battle phase
      state.phase = 'battle';
      updateSimulation(state, 0.05, {});
      renderGame(ctx, canvas, viewport, state, { viewerTeam: 'blue', isMultiplayer: false });
    }
  }
  assert.ok(true);
});
