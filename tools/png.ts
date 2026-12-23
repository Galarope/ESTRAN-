import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { RGB } from '../src/gfx/palette.ts';
import type { Surface } from '../src/gfx/surface.ts';

const crcT = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (b: Buffer) => {
  let c = 0xffffffff;
  for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (t: string, d: Buffer) => {
  const b = Buffer.concat([Buffer.from(t), d]);
  const o = Buffer.alloc(d.length + 12);
  o.writeUInt32BE(d.length, 0);
  b.copy(o, 4);
  o.writeUInt32BE(crc(b), d.length + 8);
  return o;
};
/** Écrit un PNG RGB agrandi k fois. */
export function savePng(path: string, w: number, h: number, rgb: (x: number, y: number) => number[], k = 1) {
  const raw = Buffer.alloc((w * k * 3 + 1) * h * k);
  let p = 0;
  for (let y = 0; y < h * k; y++) {
    raw[p++] = 0;
    for (let x = 0; x < w * k; x++) {
      const c = rgb(Math.floor(x / k), Math.floor(y / k));
      raw[p++] = c[0];
      raw[p++] = c[1];
      raw[p++] = c[2];
    }
  }
  const hd = Buffer.alloc(13);
  hd.writeUInt32BE(w * k, 0);
  hd.writeUInt32BE(h * k, 4);
  hd[8] = 8;
  hd[9] = 2;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
export const saveSurface = (path: string, s: Surface, k = 1, bg = [70, 82, 110]) =>
  savePng(path, s.w, s.h, (x, y) => {
    const c = s.d[y * s.w + x];
    return c > 127 ? bg : [RGB[c * 3], RGB[c * 3 + 1], RGB[c * 3 + 2]];
  }, k);
