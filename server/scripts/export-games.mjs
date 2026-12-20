// Writes server/games.json from the site's registry so the API can reject
// unknown game ids, know categories (for achievements) and sort asc/desc.
//   node server/scripts/export-games.mjs [path/to/src/games/registry.js]
// Then run the server with GAMES_FILE=server/games.json.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] ?? path.join(here, '../../src/games/registry.js'));
const mod = await import(pathToFileURL(src));
const games = Object.values(mod).find(Array.isArray);
if (!games) throw new Error(`No array export found in ${src}`);
const out = games.map(({ id, categories, category, scoring, maxScore }) => ({ id, categories: categories ?? (category ? [category] : []), scoring, maxScore }));
const dest = path.join(here, '../games.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 2));
console.log(`Wrote ${out.length} games to ${dest}`);
