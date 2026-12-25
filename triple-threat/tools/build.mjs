/**
 * Builds the game two ways:
 *   dist/triple-threat.html   everything in one file: double-click to play, no internet needed
 *   dist/site/                the same game as a small website
 *
 *   npm run build
 */
import { build } from 'esbuild';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), assets = path.join(root, 'assets'), dist = path.join(root, 'dist');
const READERS_ONLY = /\.(txt|md)$/; // not needed to play; the font licences are added at the end of the page

async function* walk(folder) {
  for (const item of (await readdir(folder, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(folder, item.name);
    if (item.isDirectory()) yield* walk(full); else if (!READERS_ONLY.test(item.name)) yield full;
  }
}

/** A closing tag inside a script or style would end it early. */
const safe = (text, tag) => text.replace(new RegExp(`</(${tag})`, 'gi'), '<\\/$1');

const bundle = async () => (await build({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'esm', target: ['chrome100', 'firefox100', 'safari15.4'], supported: { 'top-level-await': true }, write: false, legalComments: 'none' })).outputFiles[0].text;

const page = await readFile(path.join(root, 'index.html'), 'utf8'), css = await readFile(path.join(root, 'style.css'), 'utf8');
for (const old of ['triple-threat.html', 'site']) await rm(path.join(dist, old), { recursive: true, force: true }); // a filmed demo may stay
await mkdir(dist, { recursive: true });

// one file: assets go in as text, before the program that reads them
const parts = [];
for await (const file of walk(assets)) parts.push(`<script type="text/plain" data-file="${path.relative(assets, file).split(path.sep).join('/')}">${(await readFile(file)).toString('base64')}</script>`);
const swap = (html, from, to) => { if (!html.includes(from)) throw new Error(`index.html no longer contains ${from}`); return html.replace(from, () => to); };
let one = swap(page, '<link rel="stylesheet" href="style.css">', `<style>\n${safe(css, 'style')}</style>`);
one = swap(one, '<script type="module" src="src/main.js"></script>', `${parts.join('\n')}\n<script type="module">\n${safe(await bundle(), 'script')}</script>`);
const fonts = path.join(assets, 'fonts'), licences = await Promise.all((await readdir(fonts)).filter(name => name.endsWith('-license.txt')).map(name => readFile(path.join(fonts, name), 'utf8')));
one = `${one.trimEnd()}\n<!--\nTHE FONTS IN THIS FILE\n\n${licences.join('\n\n').replaceAll('-->', '-- >')}\n-->\n`;
await writeFile(path.join(dist, 'triple-threat.html'), one);

// a website: the files as they are
const site = path.join(dist, 'site');
for (const name of ['index.html', 'style.css', 'src', 'assets']) await cp(path.join(root, name), path.join(site, name), { recursive: true });

console.log(`dist/triple-threat.html  ${((await stat(path.join(dist, 'triple-threat.html'))).size / 1e6).toFixed(1)} MB, ${parts.length} files packed inside`);
console.log('dist/site/               ready to upload to any web host');
