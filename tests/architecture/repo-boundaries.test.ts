import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name).replaceAll('\\', '/');
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (path.endsWith('.ts')) out.push(path);
  }
  return out;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

const THREE_IMPORT =
  /(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)['"]three(?:\/[^'"]*)?['"]/;

const DOM_GLOBAL =
  /(?<!\.)\b(?:window|document)\s*(?:\.|\[)|\btypeof\s+(?:window|document)\b|\bglobalThis\.(?:window|document)\b/;

const WALL_CLOCK = /\b(?:Date|performance)\.now\s*\(/;

const WORLD_OR_SIM_IMPORT =
  /(?:import\s+(?:type\s+)?\{[^}]*\bWorld\b[^}]*\}\s+from\s+['"][^'"]+['"]|(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)['"](?:civ-engine(?:\/[^'"]*)?|(?:\.\.?\/)+sim(?:\/[^'"]*)?)['"])/;

describe('architecture boundaries', () => {
  it('keeps src/sim and src/protocol free of Three.js and DOM globals', () => {
    const files = [...sourceFiles('src/sim'), ...sourceFiles('src/protocol')];
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const file of files) {
      const code = stripComments(readFileSync(file, 'utf8'));
      if (THREE_IMPORT.test(code)) offenders.push(`${file}: imports three`);
      if (DOM_GLOBAL.test(code)) offenders.push(`${file}: touches window/document`);
    }

    expect(offenders).toEqual([]);
    expect(THREE_IMPORT.test("import * as THREE from 'three';")).toBe(true);
    expect(THREE_IMPORT.test("import { Mesh } from 'three/examples/jsm/Addons.js';")).toBe(true);
    expect(DOM_GLOBAL.test('window.addEventListener("load", fn);')).toBe(true);
    expect(DOM_GLOBAL.test('document.createElement("canvas");')).toBe(true);
    expect(DOM_GLOBAL.test('const window = windowAt(tick);')).toBe(false);
  });

  it('keeps src/sim free of wall-clock calls (Date.now / performance.now)', () => {
    const files = sourceFiles('src/sim');
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const file of files) {
      const code = stripComments(readFileSync(file, 'utf8'));
      if (WALL_CLOCK.test(code)) offenders.push(`${file}: calls Date.now() or performance.now()`);
    }

    expect(offenders).toEqual([]);
    expect(WALL_CLOCK.test('const t = Date.now();')).toBe(true);
    expect(WALL_CLOCK.test('const t = performance.now();')).toBe(true);
  });

  it('prevents src/rendering from importing World or simulation internals directly', () => {
    const files = sourceFiles('src/rendering');
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const file of files) {
      const code = stripComments(readFileSync(file, 'utf8'));
      if (WORLD_OR_SIM_IMPORT.test(code)) offenders.push(`${file}: imports World or sim internals`);
    }

    expect(offenders).toEqual([]);
    expect(WORLD_OR_SIM_IMPORT.test("import { World } from 'civ-engine';")).toBe(true);
    expect(WORLD_OR_SIM_IMPORT.test("import type { World } from '../sim/city';")).toBe(true);
    expect(WORLD_OR_SIM_IMPORT.test("import { createCity } from '../sim/city';")).toBe(true);
    expect(WORLD_OR_SIM_IMPORT.test("import type { CitySnapshot } from '../protocol/messages';")).toBe(false);
  });
});
