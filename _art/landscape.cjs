// Build with pngjs 7. All coordinates are in artwork pixels.
const { PNG } = require('pngjs');
const fs = require('node:fs');
const width = 620,
  height = 360;
const print = new PNG({ width, height });
const paper = [248, 246, 237],
  ink = [27, 27, 24],
  red = [255, 79, 31];
let seed, night;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const tint = (a, b, t) => a.map((v, i) => Math.round(mix(v, b[i], clamp(t))));
const matrix = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(x, y) {
  return (matrix[(x & 3) + (y & 3) * 4] + 0.5) / 16;
}
function pixel(x, y, c) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  let i = (y * width + x) * 4;
  for (let j = 0; j < 3; j++) print.data[i + j] = c[j];
  print.data[i + 3] = 255;
}
function rect(x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pixel(x + i, y + j, c);
}
function line(x, y, x2, y2, c) {
  let n = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1));
  for (let i = 0; i <= n; i++) pixel(mix(x, x2, i / n), mix(y, y2, i / n), c);
}
// Interpolated value noise, folded along the ridgelines.
seed = 731;
const values = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
function noise(x, y = 0) {
  let i = Math.floor(x),
    j = Math.floor(y);
  let n = (i + j * 313) & 65535;
  return mix(
    mix(values[n], values[(n + 1) & 65535], x - i),
    mix(values[(n + 313) & 65535], values[(n + 314) & 65535], x - i),
    y - j,
  );
}
function profile(points, x) {
  for (let i = 2; i < points.length; i += 2) {
    if (x <= points[i])
      return mix(points[i - 1], points[i + 1], (x - points[i - 2]) / (points[i] - points[i - 2]));
  }
  return points.at(-1);
}
function sky() {
  const disc = night ? [255, 229, 164] : red;
  const bg = night ? [21, 24, 32] : paper;
  rect(0, 0, width, height, bg);
  if (night) {
    seed = 4;
    for (let i = 0; i < 390; i++) {
      let x = random() * width,
        y = random() * 227;
      pixel(x, y, tint(bg, paper, random()));
      if (i % 35 === 0) {
        rect(x - 1, y, 3, 1, paper);
        rect(x, y - 2, 1, 5, paper);
      }
    }
  }
  seed = 601;
  for (let y = 0; y < 205; y++)
    for (let x = 220; x < 420; x++) {
      if (Math.hypot(x - 318, y - 119) > 69) continue;
      if (night && Math.hypot(x - 344, y - 98) < 63) continue;
      pixel(x, y, disc);
    }
  // Haze and narrow bands of cloud cut through the disk.
  const cloud = night ? [59, 63, 75] : [214, 211, 199];
  for (const [x, y, w, h] of [
    [133, 83, 115, 8],
    [391, 72, 98, 7],
    [565, 49, 153, 12],
    [205, 130, 145, 11],
    [417, 149, 154, 13],
    [76, 166, 121, 8],
    [296, 176, 180, 6],
  ]) {
    for (let i = 0; i < w; i++) {
      let a = x + i - w / 2;
      let top =
        h * (1 - Math.abs((2 * i) / w - 1)) * (0.6 + noise(a / 17, y) * 0.7 + noise(a / 6, y) * 0.28);
      for (let j = -2; j < top; j++) {
        if (j < 1 && noise(a / 15, j + y) < 0) continue;
        pixel(a, y - j, j < top * 0.3 && dither(a, y - j) > 0.3 ? cloud : bg);
      }
    }
    for (let j = 0; j < 6; j++)
      rect(x + (random() - 0.6) * w, y + random() * 7, random() * w * 0.34, 1, j % 2 ? cloud : bg);
  }
}
const horizon = 264;
// Project successive slices of an eroded height field. Use the slope of
// each face for light, and a small ordered screen for the shaded sides.
function range(points, z0, scale, contrast, base, snow) {
  const light = night ? [153, 166, 187] : paper;
  const shadow = night ? [18, 22, 31] : ink;
  let previous = [];
  for (let z = 0; z < 140; z += 0.5) {
    let last = 0;
    for (let x = 0; x < width; x++) {
      const dir = x < 318 ? 1 : -1;
      let u = x - dir * (z - 36) * 0.446 + noise(x / 45, z / 42) * 13 + noise(x / 9, z / 12) * 3;
      let v = z + z0;
      let ridge = 0;
      for (let s = 43; s >= 1; s *= 0.51)
        ridge += s * 0.73 * (Math.abs(noise(u / s, (v / s) * 0.78)) - 0.32);
      let y = profile(points, x - dir * (z - 36) * 0.44) + Math.abs(z - 36) * 0.92 + ridge * scale;
      let slope = (y - last) * dir,
        depth = (y - previous[x]) * 2;
      last = y;
      const edge = previous[x] ?? y;
      previous[x] = y;
      if (y > horizon + 6 || y < edge) continue;
      let bright = (slope - 0.55 * depth) / Math.hypot(slope, depth, 1);
      let rock = clamp(0.46 + bright * 0.94 + noise(x / 5, v / 6) * 0.12);
      if (snow && y < 165 + noise(x / 18, z / 8) * 19 + noise(x / 4, v / 3) * 10)
        rock = clamp(rock + 0.55);
      const mist = clamp((y - 184) / 80);
      let shade = (1 - rock) * contrast * (1 - mist * 0.85) + base;
      for (let j = Math.round(edge); j <= Math.round(y); j++) {
        let tone = Math.floor(shade * 3 + dither(x, j)) / 3;
        pixel(x, j, tint(light, shadow, night ? 0.34 + tone * 0.69 : tone));
      }
    }
  }
}
function pine(x, y, size, c) {
  const lean = (random() - 0.5) * size * 0.09;
  for (let i = 0; i < size; i++) {
    let t = i / size,
      cx = x + lean * (1 - t),
      cy = y - size + i;
    let r = t * size * 0.014;
    rect(cx - r, cy, r * 2 + 1, 1, c);
    if (t > 0.91 || random() < 0.21) continue;
    for (const dir of [-1, 1]) {
      let length = (0.4 + random() * 0.65) * Math.pow(t, 0.72) * size * 0.25;
      for (let k = 0; k < length; k++) {
        let a = cx + k * dir,
          b = cy + k * 0.53 + Math.sin((k / length) * Math.PI) * size * 0.018;
        pixel(a, b, c);
        if (random() < 0.6)
          line(a, b, a + dir * random() * size * 0.029, b - random() * size * 0.05, c);
        if (random() < 0.55) rect(a, b, 1, random() * size * 0.044, c);
      }
    }
  }
}
function woods(points, offset, shade, size) {
  const color = tint(night ? [144, 156, 180] : paper, night ? [11, 14, 21] : ink, shade);
  for (let x = 0; x < width; x++) {
    let y = profile(points, x) + noise(x / 22, offset) * 6 + noise(x / 4, offset) * 2;
    if (y >= horizon + offset) continue;
    rect(x, y, 1, horizon + offset - y + random() * 1.6, color);
    if (random() < 0.5) pine(x, y + 2, random() * size + 3, color);
  }
}
function lake() {
  const light = night ? [94, 104, 128] : paper;
  const dark = night ? [24, 30, 44] : [76, 76, 68];
  const shine = night ? [251, 216, 151] : red;
  rect(0, horizon, width, 100, light);
  for (let y = horizon; y < height; y++) {
    let dy = y - horizon;
    for (let x = 0; x < width; x++) {
      const wave = noise(x / 16, y * 3) + noise(x / 3, y) * 0.35;
      let f = (Math.abs(x - 318) - 45 - dy * 0.8) / 130;
      if (wave < 0.05 + f * 0.8) pixel(x, y, tint(light, dark, clamp(f + 0.4 + wave * 0.38)));
      if (Math.abs(x - 318 + noise(y * 4) * 14) < 38 - dy * 0.21 + wave * 26 && wave > 0.22)
        pixel(x, y, shine);
    }
  }
}
function foreground() {
  const dark = night ? [8, 11, 17] : [23, 24, 21];
  const edge = night ? [98, 101, 118] : [176, 171, 154];
  let points = [
    0, 307, 100, 321, 135, 330, 182, 337, 223, 361, 257, 366, 320, 370, 349, 346, 350, 332, 355, 328,
    362, 315, 363, 302, 366, 292, 384, 287, 419, 281, 467, 283, 518, 266, 620, 251,
  ];
  for (let x = 0; x < width; x++) {
    let y = profile(points, x) + noise(x / 8) * 3 + random() * 2;
    for (let j = 0; j < height - y; j++) {
      let crack =
        noise((x + j * 0.75) / 7, j / 17) * 0.5 +
        noise((x + j * 0.4) / 3, j / 9) * 0.26 +
        random() * 0.26;
      pixel(x, y + j, crack > 0.44 + j * 0.004 || j < 2 ? edge : dark);
    }
    if (x >= 380 && x <= 454 && (x < 413 || x > 431)) {
      if (random() < 0.65) line(x, y, x + random() * 4 - 2, y - random() * 5, dark);
    }
    if (x < 212 || x > 454) {
      for (let k = 0; k < 5; k++) line(x, y + 2, x + random() * 9 - 5, y - random() * 9, dark);
      if (random() < 0.07) pine(x, y + 5, random() * (x > 454 ? 72 : 28), dark);
    }
  }
  for (const [x, y, s] of [
    [513, 270, 127],
    [534, 279, 104],
    [566, 270, 181],
    [609, 280, 237],
    [483, 291, 73],
    [155, 344, 49],
    [124, 335, 84],
    [93, 345, 63],
  ])
    pine(x, y, s, dark);
}
function traveler() {
  // Hiking boots, pack, shell, and a knitted hat.
  const palette = { x: [20, 20, 19], s: [90, 83, 74], r: red, b: [180, 44, 17] };
  const sprite = [
    '     xxxx',
    '    xxxxxx',
    '   xxxxxxx',
    '   xxxxxxxx',
    '   ssxxxxx',
    '    sxxxx',
    '    xxxxxx',
    '   rrrrrrrx',
    '  brrrrrrrbx',
    '   brrrbbxxxx',
    '  rrrrbxxxxxss',
    '  rrrrxxssxxxx',
    '  rrbrxxsxxxxx',
    '  rrbrxxxxxxxs',
    ' rrbrbxxsxxxxx',
    ' rrbrbxxsxxxxx',
    ' rrbrbxxxxxxxx',
    ' rrbrrxxxxxxxs',
    ' rrbrrbxxxxxx',
    ' xxbrrrbbbbb',
    '  xbrrrrrbbx',
    '  xxxxxxxxxx',
    '  xxxxxxxxxx',
    '  xxxxxxxxxx',
    '  xxxxxxxxxx',
    '  xxxx  xxxx',
    '  xxxx  xxxx',
    '  xxxx  xxxx',
    '  xxx    xxx',
    '  xxx    xxxx',
    ' xxxx    xxxx',
    ' xxxx    xxxx',
    ' xxxx     xxx',
    ' xxxx     xxx',
    'xxxxx    xxxx',
    'xxxxx   xxxxx',
  ];
  sprite.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (palette[c]) pixel(414 + x, 247 + y, palette[c]);
    }),
  );
}
for (night of [false, true]) {
  sky();
  range(
    [0, 212, 106, 183, 164, 176, 222, 165, 264, 201, 305, 183, 338, 202, 400, 163, 620, 147],
    423,
    0.77,
    0.35,
    0.03,
    false,
  );
  range(
    [
      0, 223, 78, 209, 123, 166, 139, 170, 174, 128, 189, 146, 204, 149, 239, 191, 288, 218, 321, 242,
      363, 205, 400, 178, 418, 182, 487, 95, 499, 117, 519, 111, 552, 139, 620, 87,
    ],
    41,
    1.45,
    0.94,
    0.01,
    true,
  );
  woods(
    [0, 245, 101, 205, 169, 231, 205, 233, 300, 269, 331, 266, 448, 214, 500, 190, 620, 200],
    1,
    0.46,
    7,
  );
  lake();
  woods([0, 224, 85, 224, 170, 248, 263, 272, 373, 274, 520, 214, 620, 192], 6, 0.66, 11);
  woods([0, 242, 150, 268, 223, 291, 406, 288, 508, 248, 620, 219], 17, 0.87, 21);
  foreground();
  traveler();
  fs.writeFileSync(
    'assets/' + (night ? 'night' : 'day') + '.png',
    PNG.sync.write(print, { colorType: 2 }),
  );
}
// Stippled print edge. Leave a clear margin around the introduction.
seed = 821;
for (const style of ['edge', 'compact', 'wide']) {
  const compact = style === 'compact';
  for (let y = 0; y < height; y++) {
    let start = (compact ? 120 : 58) - Math.max(0, y - 235) * (compact ? 0.74 : 0.39);
    for (let x = 0; x < width; x++) {
      let t = clamp((x - start) / 110);
      if (style === 'wide') t = Math.min(t, clamp((618 - x) / 105));
      let a = t * t * (3 - 2 * t);
      let threshold = 0.55 * dither(x, y) + 0.45 * random();
      pixel(x, y, ink);
      print.data[(y * width + x) * 4 + 3] = threshold < a ? 255 : 0;
    }
  }
  fs.writeFileSync('assets/' + style + '.png', PNG.sync.write(print));
}
