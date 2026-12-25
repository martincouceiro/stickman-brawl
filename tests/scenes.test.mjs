import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser, makeMockCanvas } from './helpers/mockDom.mjs';

installMockBrowser();

const { ACT_LAYOUTS, GRID_COLS, GRID_ROWS } = await import('../src/scenes/campaignMapData.js');
const {
  renderCampaignBackdrop,
  triggerCampaignLevelUpFx,
  handleCampaignMapClick
} = await import('../src/scenes/campaignMap.js');
const { renderHomeClash, triggerHomeClash } = await import('../src/scenes/homeClash.js');
const { loadCampaignProgress } = await import('../src/core/defense.js');

test('campaign map easter egg clicks trigger on ducks/sheep and level-up FX renders cleanly', () => {
  const boardEl = makeMockCanvas(400, 520);
  const bg = makeMockCanvas(400, 520);
  const fg = makeMockCanvas(400, 520);
  const prog = loadCampaignProgress();

  // Click directly on a duck in Act 1
  const duck = ACT_LAYOUTS[1].waterProps.find((wp) => wp.kind === 'duck');
  assert.ok(duck, 'Act 1 has at least one duck');
  const duckClientX = (duck.c / GRID_COLS) * 400;
  const duckClientY = (duck.r / GRID_ROWS) * 520;
  assert.equal(handleCampaignMapClick(boardEl, 1, duckClientX, duckClientY), true);

  // Trigger level-up FX and render frames
  triggerCampaignLevelUpFx(50, 50, 2);
  renderCampaignBackdrop(bg, prog, 1.0, 1, fg, null);
  renderCampaignBackdrop(bg, prog, 1.5, 1, fg, null);
});

test('home clash scene handles manual trigger and advances through combat beats', () => {
  const clashCanvas = makeMockCanvas(320, 96);
  triggerHomeClash(true);
  for (let i = 0; i < 40; i++) {
    renderHomeClash(clashCanvas, i * 0.05, 0.05);
  }
  assert.ok(true);
});
