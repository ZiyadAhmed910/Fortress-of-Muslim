import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { duaPictureUrl, LISTENING_PICTURE, THEMES } from '../js/on-demand/dua-artwork.js';

// The lock-screen pictures for duas: shared by kind of moment, and fetched only when one plays.

const root = resolve(__dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const fileOf = (url) => resolve(root, url.split('?')[0]);
const { entries } = JSON.parse(read('data/duas.json'));

describe("the duas' pictures", () => {
  it('gives every dua exactly one picture, and the picture is there', () => {
    const numbers = Object.values(THEMES).flat();
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers.sort((a, b) => a - b)).toEqual(entries.map((dua) => Number(dua.uid.slice(4))).sort((a, b) => a - b));
    for (const dua of entries) expect(existsSync(fileOf(duaPictureUrl(dua.uid)))).toBe(true);
  });

  it('fits the picture to the moment', () => {
    expect(duaPictureUrl('dua-067')).toMatch(/\/moon\.jpg/);
    expect(duaPictureUrl('dua-098')).toMatch(/\/market\.jpg/);
    expect(duaPictureUrl('dua-115')).toMatch(/\/hajj\.jpg/);
    expect(duaPictureUrl('dua-999')).toBeNull();
  });

  it('has a picture for a quiz question that no dua shares', () => {
    expect(existsSync(fileOf(LISTENING_PICTURE))).toBe(true);
    expect(Object.keys(THEMES)).not.toContain('listening');
  });

  it('keeps each one small, uses them all, and leaves them out of the install', () => {
    const files = readdirSync(resolve(root, 'assets/dua-art'));
    expect(files.sort()).toEqual([...Object.keys(THEMES), 'listening'].map((name) => `${name}.jpg`).sort());
    for (const file of files) expect(statSync(resolve(root, 'assets/dua-art', file)).size).toBeLessThan(40_000);
    expect(read('sw.js')).not.toMatch(/dua-art\/\w+\.jpg/);
    expect(read('index.html')).not.toMatch(/dua-art\/\w+\.jpg/);
  });
});
