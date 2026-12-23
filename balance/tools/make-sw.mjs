// Writes ../sw.js: the list of every file with a fingerprint, so the app works without internet.
// Run it after changing anything in this folder:  node balance/tools/make-sw.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url)), files = {};
const skip = new Set(['sw.js', 'tools', 'README.md']);
const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name), r = relative(root, p).replaceAll('\\', '/'); if (skip.has(r) || e.name.startsWith('.')) continue; if (e.isDirectory()) walk(p); else files[r] = createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 12); } };
walk(root);
const list = Object.keys(files).sort(), text = readFileSync(join(root, 'tools/sw-template.js'), 'utf8');
writeFileSync(join(root, 'sw.js'), text.replace('/*FILES*/', '\n' + list.map(f => `  ${JSON.stringify(f)}: '${files[f]}'`).join(',\n') + '\n'));
console.log(list.length + ' files');
