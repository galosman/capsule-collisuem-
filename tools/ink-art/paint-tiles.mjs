// Paints the board tiles (tiles.js) into assets/ink/tiles.webp and prints the row order for KINDS in src/inkTiles.js.
// Usage: node tools/ink-art/paint-tiles.mjs
import fs from 'fs'; import path from 'path'; import { launch } from '../lib.mjs';
const DIR = import.meta.dirname, b = await launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await p.addScriptTag({ content: ['brush.js', 'tiles.js'].map((f) => fs.readFileSync(`${DIR}/${f}`, 'utf8')).join('\n') });
const r = await p.evaluate(() => window.paintTiles()), buf = Buffer.from(r.url.split(',')[1], 'base64');
fs.writeFileSync(path.resolve(DIR, '../../assets/ink/tiles.webp'), buf); console.log((buf.length / 1024 | 0) + ' KB', r.kinds.join(' ')); await b.close();
