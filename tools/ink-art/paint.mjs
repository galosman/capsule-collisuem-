// Paints the sumi-e scenery (art.js) into one sheet per set and writes assets/ink/<set>.webp + src/inkArt.js (where each piece is).
// Usage: node tools/ink-art/paint.mjs [set ...]      Needs headless Chrome only, no image tools.
import fs from 'fs'; import path from 'path'; import { launch } from '../lib.mjs';
const DIR = import.meta.dirname, ROOT = path.resolve(DIR, '../..'), only = process.argv.slice(2);
const browser = await launch(), page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await page.addScriptTag({ content: fs.readFileSync(DIR + '/brush.js', 'utf8') + '\n' + fs.readFileSync(DIR + '/art.js', 'utf8') + `
window.paintSet = (id) => {
  const S = ART[id], c = document.createElement('canvas'); c.width = S.w; c.height = S.h; const out = c.getContext('2d'), where = {};
  const order = Object.entries(S.items).sort((a, b) => b[1][1] - a[1][1]); let x = 4, y = 4, rowH = 0;
  for (const [name, [w, h, f]] of order) {
    if (x + w + 4 > S.w) { x = 4; y += rowH + 8; rowH = 0; } if (y + h > S.h) throw new Error(id + ' sheet is full at ' + name);
    const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'); seed([...name].reduce((n, q) => n * 31 + q.charCodeAt(0), 7) % 99991); f(g, w, h);
    out.drawImage(t, x, y); where[name] = [x, y, w, h]; x += w + 8; rowH = Math.max(rowH, h);
  }
  return { where, w: S.w, h: S.h, url: c.toDataURL('image/webp', 0.86) };
};` });
const FILE = ROOT + '/src/inkArt.js', data = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8').match(/INK_ART = ([\s\S]*);/)[1]) : {};
for (const id of only.length ? only : await page.evaluate(() => Object.keys(ART))) {
  const t = Date.now(), r = await page.evaluate((id) => window.paintSet(id), id), buf = Buffer.from(r.url.split(',')[1], 'base64');
  fs.writeFileSync(`${ROOT}/assets/ink/${id}.webp`, buf); data[id] = { w: r.w, h: r.h, items: r.where }; console.log(id, (buf.length / 1024 | 0) + ' KB', Date.now() - t + ' ms');
}
fs.writeFileSync(FILE, `// Written by tools/ink-art/paint.mjs: where each painted piece sits on its sheet (assets/ink/<set>.webp), [x, y, width, height] in px.\nexport const INK_ART = ${JSON.stringify(data).replace(/("(?:wild|desert|town)")/g, '\n  $1')};\n`);
await browser.close();
