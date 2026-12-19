// Generates the PNG app icons (no dependencies): a small shelf of books.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgb) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BG = hex('#1c1c1c');
const rect = (x0, y0, x1, y1, color) => ({ color: hex(color), hit: (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 });
const tilted = (px, py, w, h, deg, color) => {
  const a = (deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  return {
    color: hex(color),
    hit: (x, y) => {
      const dx = x - px, dy = y - py;
      const rx = dx * cos + dy * sin, ry = -dx * sin + dy * cos;
      return rx >= 0 && rx <= w && ry >= -h && ry <= 0;
    },
  };
};
const shapes = [
  rect(0.24, 0.27, 0.355, 0.76, '#f4f1ea'),
  rect(0.24, 0.33, 0.355, 0.35, '#1c1c1c'),
  rect(0.24, 0.68, 0.355, 0.70, '#1c1c1c'),
  rect(0.375, 0.34, 0.485, 0.76, '#d6cfbf'),
  rect(0.505, 0.22, 0.6, 0.76, '#a39a88'),
  rect(0.505, 0.29, 0.6, 0.305, '#1c1c1c'),
  tilted(0.625, 0.76, 0.1, 0.46, 16, '#ece6d9'),
  rect(0.18, 0.765, 0.82, 0.79, '#f4f1ea'),
];

function draw(size) {
  const out = Buffer.alloc(size * size * 3);
  const S = 4;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++) {
          const u = (x + (sx + 0.5) / S) / size, v = (y + (sy + 0.5) / S) / size;
          let c = BG;
          for (const s of shapes) if (s.hit(u, v)) c = s.color;
          acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
        }
      const i = (y * size + x) * 3;
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(acc[k] / (S * S));
    }
  return png(size, out);
}

mkdirSync('public/icons', { recursive: true });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(`public/icons/${name}`, draw(size));
}
console.log('icons written');
