#!/usr/bin/env node
// =========================================================================
// IRON BANNER — LOCAL DEV SERVER WITH DIRECT EDITOR SAVE
// Run: node scripts/devServer.mjs   (serves http://localhost:8080)
// Allows preview_campaign_acts.html to save Skirmish map edits directly
// into src/core/skirmishMapsData.js without copy-pasting.
// =========================================================================
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 8080);
const SKIRMISH_DATA_PATH = path.join(ROOT, 'src', 'core', 'skirmishMapsData.js');
const VALID_MAP_KEYS = new Set(['pradera', 'puentes', 'bosque', 'colina', 'ruinas']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4'
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

async function handleSaveSkirmishMap(req, res) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 2_000_000) {
      return sendJson(res, 413, { ok: false, error: 'Payload too large' });
    }
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
  }
  const mapKey = payload?.skirmishKey;
  if (!VALID_MAP_KEYS.has(mapKey)) {
    return sendJson(res, 400, { ok: false, error: `Unknown map key: ${mapKey}` });
  }

  // Load current map decor object dynamically (cache-busted)
  const modUrl = `file://${SKIRMISH_DATA_PATH.replace(/\\/g, '/')}?t=${Date.now()}`;
  const { SKIRMISH_MAP_DECOR } = await import(modUrl);
  const updated = { ...SKIRMISH_MAP_DECOR };

  // Keep only visual/terrain fields relevant to skirmishMapsData.js
  const entry = {
    trees: Array.isArray(payload.trees) ? payload.trees : [],
    bushes: Array.isArray(payload.bushes) ? payload.bushes : [],
    rocks: Array.isArray(payload.rocks) ? payload.rocks : [],
    resources: Array.isArray(payload.resources) ? payload.resources : [],
    waterProps: Array.isArray(payload.waterProps) ? payload.waterProps : [],
    shadowCorridors: Array.isArray(payload.shadowCorridors) ? payload.shadowCorridors : []
  };
  if (Array.isArray(payload.mask) && payload.mask.length) entry.mask = payload.mask;
  if (Array.isArray(payload.elevatedMasks) && payload.elevatedMasks.length) entry.elevatedMasks = payload.elevatedMasks;
  if (Array.isArray(payload.bridges) && payload.bridges.length) entry.bridges = payload.bridges;
  if (Array.isArray(payload.buildings) && payload.buildings.length) entry.buildings = payload.buildings;
  if (Array.isArray(payload.ramps) && payload.ramps.length) entry.ramps = payload.ramps;

  updated[mapKey] = entry;

  const fileContent =
`// =========================================================================
// SKIRMISH VISUAL MAP DECOR & OPTIONAL TERRAIN GRIDS (9x14 tiles = 450x700)
// Shared between the live game renderer and preview_campaign_acts.html.
// Updated directly via \`node scripts/devServer.mjs\` ("Guardar en Repo").
// =========================================================================

export const SKIRMISH_MAP_DECOR = ${JSON.stringify(updated, null, 2)};
`;
  fs.writeFileSync(SKIRMISH_DATA_PATH, fileContent, 'utf8');
  console.log(`[devServer] Saved skirmish map "${mapKey}" -> src/core/skirmishMapsData.js`);
  return sendJson(res, 200, { ok: true, mapKey, path: 'src/core/skirmishMapsData.js' });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && urlPath === '/api/save-skirmish-map') {
    try {
      await handleSaveSkirmishMap(req, res);
    } catch (err) {
      console.error('[devServer] Save error:', err);
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/ping') {
    return sendJson(res, 200, { ok: true, editorSave: true });
  }

  // Static file serving
  const relPath = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath).replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Iron Banner Dev Server running at http://localhost:${PORT}`);
  console.log(`  Game:   http://localhost:${PORT}/`);
  console.log(`  Editor: http://localhost:${PORT}/preview_campaign_acts.html`);
});
