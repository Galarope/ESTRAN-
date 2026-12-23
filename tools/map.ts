/** Vue d'ensemble de la carte à un niveau de mer donné : node tools/map.ts [niveau] */
import { generateWorld } from '../src/world/mapgen.ts';
import { W, H } from '../src/world/terrain.ts';
import { savePng } from './png.ts';
import { RGB } from '../src/gfx/palette.ts';
const lvl = Number(process.argv[2] ?? -400);
const w = generateWorld();
w.t.fillAll(0);
for (let k = 0; k < 400; k++) w.t.update(1, lvl);
const base = [12, 27, 35, 36, 51, 37, 59, 43, 92, 108, 19, 13, 52, 41];
const props = new Map(w.props.map((p) => [p.y * W + p.x, p]));
savePng(`shots/map${lvl}.png`, W, H, (x, y) => {
  const i = y * W + x;
  let c = base[w.t.mat[i]];
  if (w.t.wall[i]) c = [0, 89, 111, 47, 33, 82, 106][w.t.wall[i]];
  else if (w.t.depth(i) > 0.5) c = w.t.depth(i) > 16 ? 65 : 68;
  else if (props.has(i)) c = ({ rocher: 34, laminaire: 58, bouchot: 90 } as Record<string, number>)[props.get(i)!.kind] ?? 114;
  for (const m of Object.values(w.marks)) if (m.x === x && m.y === y) c = 77;
  return [RGB[c * 3], RGB[c * 3 + 1], RGB[c * 3 + 2]];
}, 5);
console.log(Object.keys(w.marks).join(' '));
