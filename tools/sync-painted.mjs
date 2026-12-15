// Rebuilds the PAINTED list in app/js/sym.js and the tile list in app/sw.js from the files in app/img/sym.
// Run after adding or removing painted symbol tiles: node tools/sync-painted.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const app = new URL('../app/', import.meta.url);
const dir = new URL('img/sym/', app);
const man = Object.fromEntries(readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => d.name).sort()
  .map((m) => [m, readdirSync(new URL(`${m}/`, dir)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort()]));

const symPath = new URL('js/sym.js', app);
const block = `export const PAINTED = {\n${Object.entries(man).map(([m, ids]) => `  ${m}: '${ids.join(' ')}',\n`).join('')}};`;
writeFileSync(symPath, readFileSync(symPath, 'utf8').replace(/export const PAINTED = \{[^}]*\};/, block));

const swPath = new URL('sw.js', app);
const files = Object.entries(man).flatMap(([m, ids]) => ids.map((id) => `'img/sym/${m}/${id}.webp'`));
const lines = [];
for (let i = 0; i < files.length; i += 6) lines.push(`  ${files.slice(i, i + 6).join(', ')},\n`);
writeFileSync(swPath, readFileSync(swPath, 'utf8').replace(
  /( {2}\/\/ painted symbol tiles[^\n]*\n)(?: {2}'img\/sym\/[^\n]*\n)*/, `$1${lines.join('')}`));
console.log(`${files.length} tiles across ${Object.keys(man).length} machines`);
