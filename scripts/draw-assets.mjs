// Draws the sample pictures in assets/. Run: node scripts/draw-assets.mjs
import { writeFileSync } from 'node:fs';

const C = { top: '#ffffff', left: '#d8d8d4', right: '#8f8f89', win: '#1a1a19' };
const Y = { top: '#fff27a', left: '#ffe600', right: '#c9b400', win: '#1a1a19' };
const D = { top: '#4a4a47', left: '#2f2f2d', right: '#1a1a19', win: '#ffe600' };

const scene = (w, h, ox, oy, u, bg, blocks) => {
  const p = (x, y, z) => [ox + (x - y) * u * 0.866, oy + (x + y) * u * 0.5 - z * u];
  const poly = (pts, fill) => `<polygon fill="${fill}" points="${pts.map((q) => p(...q).map((n) => n.toFixed(1)).join()).join(' ')}"/>`;
  let out = '';
  for (const { x, y, w: a, d: b, h: c, c: k = C, z = 0, floors = 0, bays = 0 } of blocks) {
    // shadow on the ground, cast to the right
    if (!z) out += poly([[x + a, y, 0], [x + a + c * 0.45, y - c * 0.12, 0], [x + a + c * 0.45, y + b - c * 0.12, 0], [x + a, y + b, 0]], '#00000022');
    const t = z + c;
    out += poly([[x, y + b, z], [x + a, y + b, z], [x + a, y + b, t], [x, y + b, t]], k.left);
    out += poly([[x + a, y, z], [x + a, y + b, z], [x + a, y + b, t], [x + a, y, t]], k.right);
    out += poly([[x, y, t], [x + a, y, t], [x + a, y + b, t], [x, y + b, t]], k.top);
    for (let f = 0; f < floors; f++) {
      const z0 = z + ((f + 0.3) * c) / floors, z1 = z + ((f + 0.78) * c) / floors;
      for (let i = 0; i < bays; i++) {
        const s = (n, len) => ((i + n) * len) / bays;
        out += poly([[x + s(0.2, a), y + b, z0], [x + s(0.8, a), y + b, z0], [x + s(0.8, a), y + b, z1], [x + s(0.2, a), y + b, z1]], k.win);
        out += poly([[x + a, y + s(0.2, b), z0], [x + a, y + s(0.8, b), z0], [x + a, y + s(0.8, b), z1], [x + a, y + s(0.2, b), z1]], k === D ? '#a89800' : '#33332f');
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${out}</svg>\n`;
};

// city: a grid of blocks with one yellow building
const heights = [3, 5, 2, 4, 6, 3, 2, 4, 5, 2, 3, 1, 4, 2, 5, 3, 2, 4, 3, 2, 6, 2, 3, 1, 4, 3, 2, 5, 2, 3, 1, 2, 3, 2, 1, 2, 4, 3, 2, 1, 2, 1, 3, 2, 1, 2, 1, 1, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 1, 2, 1, 2, 1, 1];
const city = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
  const h = heights[i * 8 + j], hero = i === 4 && j === 3;
  city.push({ x: j * 3, y: i * 3, w: 2, d: 2, h: hero ? 7 : h, c: hero ? Y : (i * 5 + j * 3) % 7 === 0 ? D : C, floors: hero ? 7 : h, bays: 3 });
}
const order = (a, b) => a.x + a.y - b.x - b.y || (a.z || 0) - (b.z || 0);
writeFileSync('assets/city.svg', scene(1600, 900, 800, 60, 44, '#bdbdb7', city.sort(order)));

// tower: portrait, stacked and shifted volumes
writeFileSync('assets/tower.svg', scene(900, 1000, 450, 770, 62, '#ffe600', [
  { x: -3, y: -3, w: 6, d: 6, h: 0.4, c: C },
  { x: -2, y: -2, w: 4, d: 4, h: 3.2, z: 0.4, floors: 4, bays: 5 },
  { x: -1.4, y: -2, w: 3.8, d: 3.6, h: 2.4, z: 3.6, c: D, floors: 3, bays: 4 },
  { x: -2, y: -1.8, w: 3.4, d: 3.4, h: 3, z: 6, floors: 4, bays: 4 },
  { x: -1, y: -1, w: 1.6, d: 1.6, h: 1.2, z: 9, c: D, floors: 1, bays: 2 },
]));

// stairs: one yellow step among white ones
const stairs = [];
for (let i = 0; i < 9; i++) stairs.push({ x: 0, y: i * 1.2 - 5, w: 6, d: 1.2, h: (9 - i) * 0.72, c: i === 4 ? Y : C });
writeFileSync('assets/stairs.svg', scene(1200, 900, 480, 480, 78, '#1a1a19', stairs));
