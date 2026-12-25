import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');

function walkJs(dir, prefix = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkJs(path.join(dir, entry.name), rel));
    else if (entry.name.endsWith('.js')) out.push(rel);
  }
  return out.sort();
}

const srcFiles = walkJs(SRC_DIR);

function collectExports(files) {
  const map = new Map();
  for (const rel of files) {
    const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
    const exps = new Set();
    for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/g)) {
      exps.add(m[1]);
    }
    for (const m of code.matchAll(/export\s*\{([^}]+)\}/g)) {
      for (const part of m[1].split(',')) {
        const cleaned = part.trim();
        if (!cleaned) continue;
        const asMatch = cleaned.match(/\bas\s+([A-Za-z0-9_$]+)/);
        exps.add(asMatch ? asMatch[1] : cleaned);
      }
    }
    map.set(rel, exps);
  }
  return map;
}

const exportsMap = collectExports(srcFiles);

test('all src/**/*.js files pass node --check syntax validation', () => {
  for (const rel of srcFiles) {
    execFileSync(process.execPath, ['--check', path.join(SRC_DIR, rel)], { stdio: 'pipe' });
  }
});

test('all ES module imports resolve to existing files and exports without unused imports', () => {
  const errors = [];
  for (const rel of srcFiles) {
    const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
    const body = code.replace(/import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?/g, '');
    const dir = path.posix.dirname(rel);

    for (const m of code.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      const target = path.posix.normalize(path.posix.join(dir, m[2]));
      if (!exportsMap.has(target)) {
        errors.push(`Missing module: src/${rel} -> ${m[2]} (${target})`);
        continue;
      }
      const targetExps = exportsMap.get(target);
      for (const part of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
        const [orig, alias] = part.split(/\s+as\s+/).map((s) => s.trim());
        const localName = alias || orig;
        if (!targetExps.has(orig)) {
          errors.push(`Missing export: src/${rel} imports '${orig}' from '${target}'`);
        }
        if (!new RegExp(`\\b${localName}\\b`).test(body)) {
          errors.push(`Unused import: src/${rel} imports '${localName}' from '${m[2]}'`);
        }
      }
    }
  }
  assert.deepEqual(errors, []);
});

test('src/ has no circular ES module dependencies', () => {
  const graph = new Map();
  for (const rel of srcFiles) {
    const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
    const dir = path.posix.dirname(rel);
    const deps = [];
    for (const m of code.matchAll(/import\s*\{[^}]+\}\s*from\s*['"]([^'"]+)['"]/g)) {
      deps.push(path.posix.normalize(path.posix.join(dir, m[1])));
    }
    graph.set(rel, deps);
  }

  const visited = new Set();
  const stack = new Set();
  const cycles = [];

  function dfs(node, trail) {
    visited.add(node);
    stack.add(node);
    for (const next of (graph.get(node) || [])) {
      if (stack.has(next)) cycles.push([...trail, next].join(' -> '));
      else if (!visited.has(next)) dfs(next, [...trail, next]);
    }
    stack.delete(node);
  }

  for (const rel of srcFiles) {
    if (!visited.has(rel)) dfs(rel, [rel]);
  }
  assert.deepEqual(cycles, []);
});

test('index.html and preview_campaign_acts.html reference valid src modules and DOM IDs', () => {
  const errors = [];

  for (const htmlFile of ['index.html', 'preview_campaign_acts.html']) {
    const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
    for (const m of html.matchAll(/src=['"]\.\/src\/([^'"]+)['"]/g)) {
      if (!exportsMap.has(m[1])) errors.push(`${htmlFile} references missing script ./src/${m[1]}`);
    }
    for (const m of html.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/src\/([^'"]+)['"]/g)) {
      const target = m[2];
      if (!exportsMap.has(target)) {
        errors.push(`${htmlFile} imports missing module ./src/${target}`);
        continue;
      }
      const targetExps = exportsMap.get(target);
      for (const name of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
        const orig = name.split(/\s+as\s+/)[0].trim();
        if (!targetExps.has(orig)) errors.push(`${htmlFile} imports missing '${orig}' from ./src/${target}`);
      }
    }
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlIds = new Set([...indexHtml.matchAll(/\bid=['"]([^'"]+)['"]/g)].map((m) => m[1]));
  const uiFiles = ['main.js', 'ui/hud.js', 'ui/campaign.js', 'ui/upgrades.js', 'ui/multiplayer.js', 'ui/input.js'];
  for (const rel of uiFiles) {
    const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
    for (const m of code.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)) {
      if (!htmlIds.has(m[1])) errors.push(`Missing DOM ID '#${m[1]}' referenced in src/${rel}`);
    }
  }

  assert.deepEqual(errors, []);
});
