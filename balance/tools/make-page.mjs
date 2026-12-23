// Makes the copy of the app for a private claude.ai page (an artifact):  node balance/tools/make-page.mjs <a new, empty folder>
// That page frame hands no .glb or .hdr file to a page, so the copy carries them as text: <name>.glb.json, one base64 string.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2] && resolve(process.argv[2]);
if (!out) throw Error('name a folder for the copy'); if (existsSync(out) && readdirSync(out).length) throw Error(out + ' is not empty');
mkdirSync(out, { recursive: true });
const skip = new Set(['sw.js', 'tools', 'README.md']); let n = 0, packed = 0;
for (const e of readdirSync(root)) if (!skip.has(e) && !e.startsWith('.')) cpSync(join(root, e), join(out, e), { recursive: true });
const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { walk(p); continue; } n++; if (/\.(glb|hdr)$/.test(e.name)) { writeFileSync(p + '.json', JSON.stringify(readFileSync(p).toString('base64'))); rmSync(p); packed++; } } };
walk(out);
const page = join(out, 'index.html'), html = readFileSync(page, 'utf8'), mark = '<meta charset="utf-8">'; if (html.split(mark).length !== 2) throw Error('index.html has changed: no ' + mark);
writeFileSync(page, html.replace(mark, mark + '\n<meta name="packed" content="1">'));
console.log(`${n} files in ${out}, ${packed} of them as text`);
