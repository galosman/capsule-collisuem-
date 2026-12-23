// Paints the walls and roofs of the walkable cities (city.js) into assets/ink/city.webp and prints the order for CITY_SKINS
// in src/inkCity.js. Usage: node tools/ink-art/paint-city.mjs
import fs from 'fs'; import path from 'path'; import { launch } from '../lib.mjs';
const DIR = import.meta.dirname, b = await launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await p.addScriptTag({ content: ['brush.js', 'city.js'].map((f) => fs.readFileSync(`${DIR}/${f}`, 'utf8')).join('\n') });
const r = await p.evaluate(() => window.paintCity()), buf = Buffer.from(r.url.split(',')[1], 'base64');
fs.writeFileSync(path.resolve(DIR, '../../assets/ink/city.webp'), buf); console.log((buf.length / 1024 | 0) + ' KB', r.kinds.join(' ')); await b.close();
