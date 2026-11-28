// Genera los íconos PNG de la PWA a partir del isotipo pixel art (src/ui/logoArt.js) sobre fondo #121417.
// Uso: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { LOGO_PALETTE, LOGO_ROWS } from '../src/ui/logoArt.js';

const BG = '#121417';
const SIZE = LOGO_ROWS.length;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** PNG RGB de `size` px con el isotipo centrado y `padding` px de margen. */
function png(size, padding) {
  const scale = (size - padding * 2) / SIZE;
  const stride = size * 3 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < size; x++) {
      const sx = Math.floor((x - padding) / scale);
      const sy = Math.floor((y - padding) / scale);
      const ch = sx >= 0 && sy >= 0 && sx < SIZE && sy < SIZE ? LOGO_ROWS[sy][sx] : '.';
      const [r, g, b] = hex(LOGO_PALETTE[ch] ?? BG);
      const o = y * stride + 1 + x * 3;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // profundidad
  ihdr[9] = 2; // RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Áreas útiles múltiplos de 32 para que los píxeles queden nítidos.
writeFileSync('public/icon-192.png', png(192, 16)); // 160 = 32 x 5
writeFileSync('public/icon-512.png', png(512, 32)); // 448 = 32 x 14
writeFileSync('public/icon-maskable-512.png', png(512, 96)); // 320 = 32 x 10, dentro de la zona segura
writeFileSync('public/apple-touch-icon.png', png(180, 26)); // 128 = 32 x 4
writeFileSync('public/favicon.png', png(64, 0)); // 64 = 32 x 2
console.log('íconos generados');
