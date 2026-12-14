import { Sheet, deep, ink, cream, brass, iron, stone, rand, coral, sea, yellow } from './pixel.mjs'
import { readFileSync } from 'node:fs'
import './sprites.mjs'
const map = JSON.parse(readFileSync(new URL('vault.tmj', import.meta.url)))
const { width: cols, height: rows } = map,
  W = cols * 16,
  H = rows * 16
const gid = (x, y) => map.layers[0].data[y * cols + x]
const deck = (x, y) => [2, 3, 4, 5, 6, 8].includes(gid(x, y))
const t = new Sheet(128, 16)
t.box(0, 0, 16, 16, '0c5359')
for (let i = 1; i <= 4; i++) {
  const x = i * 16
  t.box(x, 0, 16, 16, '415d61')
  t.box(x, 0, 15, 15, ['', '839b93', '7a938c', '80958b', '78928d'][i])
  t.box(x + 1, 0, 13, 1, 'acbdab')
  t.box(x, 1, 1, 13, '95b2a1')
  t.box(x + 1, 14, 14, 1, '617b77')
  t.dot(x, 0, '597172')
  for (let j = 0; j < 9; j++)
    t.box(x + rand(13), rand(14) + 1, rand(3) + 1, 1, j % 2 ? 'a4b7a3' : '5e7977', 0.56)
}
for (const x of [80, 112]) {
  t.panel(x, 0, 16, 16, x === 80 ? stone : iron)
  if (x === 112)
    for (let i = 3; i < 14; i += 3) {
      t.box(x + i, 3, 2, 10, deep)
      t.box(x + i, 3, 2, 2, ink)
    }
  else {
    t.box(x + 2, 2, 11, 11, '86958b')
    t.dot(x + 3, 3, cream)
    t.dot(x + 12, 12, ink)
  }
}
t.box(96, 0, 16, 16, ink)
t.save('masonry')
const s = new Sheet(W, H)
// A submerged brick gallery. Arches and pipe runs sit behind the rail.
function wall(x, y, w, h) {
  s.box(x, y, w, h, deep)
  for (let row = 0; row < h; row += 11)
    for (let j = (row % 2) * -11; j < w; j += 22) {
      const xx = x + j,
        yy = y + row
      s.box(xx, yy, 21, 10, ['193a48', '214451', '1a3545', '173340'][rand(4)])
      s.box(xx + 1, yy, 19, 1, '30515a')
      s.box(xx, yy + 9, 21, 1, '112637')
      s.box(xx + rand(15), yy + rand(7) + 1, 3, 1, '112c3b')
    }
}
function pipe(x, y, length, size = 9, horizontal = false, p = brass) {
  const strip = (i, j, w, h, c) =>
    horizontal ? s.box(x + j, y + i, h, w, c) : s.box(x + i, y + j, w, h, c)
  strip(-1, -1, size + 2, length + 2, deep)
  for (let i = 0; i < size; i++) {
    const n = Math.floor((i * 10) / size)
    strip(i, 0, 1, length, p[[2, 4, 5, 4, 3, 3, 2, 1, 2, 1][n]])
  }
  for (let j = 4; j < length - 4; j += 36) {
    strip(-2, j, size + 4, 6, deep)
    strip(-1, j + 1, size + 2, 4, p[2])
    strip(-1, j + 1, size + 2, 1, p[4])
    strip(1, j + 1, 3, 3, p[5])
    strip(size - 3, j + 1, 2, 4, p[1])
  }
}
function chain(x, y, h) {
  for (let i = y; i < y + h; i += 6) {
    s.box(x - 2, i, 5, 6, deep)
    s.box(x - 1, i, 3, 5, '644f43')
    s.box(x - 1, i, 1, 4, 'cf9963')
    s.box(x, i + 1, 1, 3, deep)
    s.box(x, i + 4, 1, 3, '94643d')
  }
}
function lamp(x, y, warm = false) {
  const color = warm ? 'ff9252' : '40ffeb'
  s.glow(x, y, 29, 30, color, 0.25)
  s.panel(x - 5, y - 9, 11, 19, brass)
  s.box(x - 3, y - 6, 7, 11, deep)
  s.box(x - 2, y - 5, 5, 9, color)
  s.box(x - 1, y - 4, 2, 7, cream)
  s.box(x - 4, y + 1, 9, 1, ink)
  s.glow(x, y, 11, 14, color, 0.4)
}
function arch(x, y, r) {
  for (let j = r + 10; j >= r - 2; j--) {
    const c = j === r + 10 || j === r ? deep : j === r + 9 ? '618285' : j > r + 3 ? '345260' : '122839'
    s.oval(x, y, j, j, c)
    s.box(x - j, y, 2 * j + 1, 194 - y, c)
  }
  for (let a = 0; a < 3.2; a += Math.PI / 12) {
    const px = (d) => x + Math.round(Math.cos(a) * d),
      py = (d) => y - Math.round(Math.sin(a) * d)
    s.line(px(r), py(r), px(r + 10), py(r + 10), deep)
  }
  for (let i = -r + 3; i < r - 1; i += 7) {
    const h = Math.round(Math.sqrt((r - 2) ** 2 - i * i))
    s.box(x + i, y - h, 3, 194 - y + h, deep)
    s.box(x + i, y - h, 1, 194 - y + h, '214052')
  }
  s.glow(x, 191, r, 42, '008cb0', 0.85)
  for (let i = -r + 3; i < r - 2; i += 5) s.box(x + i, 180 - rand(13), 1, 30, '38bdd3', 0.28)
}
wall(0, 0, W, 194)
for (let x = 14; x < W; x += 94) arch(x, 163, 32)
for (let x = 0; x < W; x += 112) pipe(x, 98, 112, 9, true, iron)
pipe(0, 112, W, 6, true)
for (const x of [58, 153, 385, 533, 595, 918]) {
  s.panel(x - 15, 68, 31, 128, iron)
  s.panel(x - 10, 74, 21, 116)
  s.box(x - 7, 79, 15, 104, ink)
  pipe(x - 4, 70, 113, 9)
  s.panel(x - 17, 169, 35, 27)
  s.panel(x - 19, 180, 39, 12, stone)
  lamp(x, 158)
}
for (const x of [18, 31, 460, 472, 559, 573, 904]) pipe(x, 81, 138, 11)
for (const x of [85, 121, 353, 495, 661, 866]) {
  chain(x, 50, 73)
  s.panel(x - 10, 118, 22, 6, brass)
  for (let i = -8; i <= 8; i++) {
    s.box(
      x + i,
      124,
      1,
      28 - Math.abs(i),
      Math.abs(i) === 7 ? 'ed9663' : i % 6 === 0 ? 'a6413c' : 'c95841',
    )
  }
  s.mark(x, 134, cream)
}
for (let x = 32; x < W; x += 55) {
  for (let y = 119; y < 155; y += 4) if (rand(4) === 1) s.box(x + rand(5), y, 1, 2, '648080')
}
// Ripples are broken into short strokes with a dark trough under each crest.
for (let y = 192; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (deck(x >> 4, y >> 4)) continue
    const light = (Math.cos(x * 0.067) + 1) * 0.5
    s.dot(x, y, y > 329 ? '093742' : '0a4c55')
    s.dot(x, y, '047671', 0.5 * light)
  }
for (let i = 0; i < 4600; i++) {
  const x = rand(W),
    y = 192 + rand(202)
  if (deck(x >> 4, y >> 4)) continue
  const w = 2 + rand(12)
  s.box(x, y, Math.min(w, 16 - (x % 16)), 1, ['0c3c4b', '239488', '117f80', '072c3d'][rand(4)], 0.55)
}
for (const x of [12, 108, 202, 272, 296, 390, 485, 571]) {
  s.glow(x, 196, 39, 38, '09aee2', 0.52)
  for (let i = 0; i < 24; i++) s.box(x + rand(50) - 25, 191 + rand(31), rand(11) + 2, 1, '7feeff', 0.48)
}
// Sorters' pigeonholes, mail chutes and ceramic address plates.
function letter(x, y) {
  s.box(x - 1, y - 1, 12, 9, deep)
  s.box(x, y, 10, 6, 'd9bf92')
  s.line(x, y, x + 5, y + 4, '745042')
  s.line(x + 5, y + 4, x + 9, y, '745042')
  s.box(x + 4, y + 3, 2, 2, coral)
}
for (let x = 620; x < 890; x += 69) {
  s.panel(x, 117, 69, 69, brass)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const u = x + 4 + 15 * i,
        v = 122 + 14 * j
      s.panel(u, v, 16, 14)
      s.box(u + 2, v + 2, 11, 8, deep)
      if (rand(4)) letter(u + 3, v + 4)
      s.box(u + 6, v + 11, 4, 1, cream)
    }
  lamp(x, 154, true)
}
s.panel(710, 116, 110, 24, brass)
s.box(714, 120, 102, 15, ink)
s.string(723, 123, 'SORT BAY', cream, 2)
s.bolt(717, 127)
s.bolt(811, 127)
// Stone aprons, shadows, eroded joints, tide marks.
for (let y = 0; y < rows; y++)
  for (let x = 0; x < cols; x++) {
    if (!deck(x, y)) continue
    const u = x * 16,
      v = y * 16
    if (!deck(x, y + 1)) {
      s.box(u, v + 15, 16, 20, deep, 0.4)
      s.box(u, v + 16, 16, 12, deep)
      s.box(u + 1, v + 17, 15, 9, '38535c')
      s.box(u + 1, v + 17, 14, 2, '132b3c')
      s.box(u + rand(11), v + 19, 3, 9, '127373', 0.6)
      s.box(u + rand(6), v + 28, 7, 1, '6de4d5', 0.7)
      s.box(u, v + 13, 16, 2, 'bac0a2')
      s.box(u, v + 15, 16, 1, '233f4b')
    }
    if (!deck(x, y - 1)) {
      s.box(u, v, 16, 4, '223d4b')
      s.box(u + 1, v, 14, 2, 'c0c5a5')
      s.box(u + 2, v + 4, 12, 2, '345461', 0.45)
    }
    if (!deck(x - 1, y)) {
      s.box(u, v, 2, 16, 'ccd0ad')
      s.box(u + 2, v, 1, 16, '455756')
    }
    if (!deck(x + 1, y)) {
      s.box(u + 13, v, 2, 16, 'b2bfab')
      s.box(u + 15, v, 1, 16, ink)
    }
    if (rand(4) === 1) {
      s.box(u + rand(6), v + 6, 10, 3, '346364', 0.4)
      s.box(u + 4, v + 5, 9, 1, 'c3e4cb', 0.6)
    }
  }
function steps(x, y, w) {
  for (let i = 0; i < 3; i++) {
    s.box(x, y + i * 5, w, 5, ink)
    s.box(x, y + i * 5, w, 3, '7c9690')
    s.box(x, y + i * 5, w, 1, 'c5ccb5')
    for (let j = 0; j < w; j += 19) s.box(x + j, y + i * 5, 1, 3, '394754')
    for (const j of [3, w - 7]) s.box(x + j, y + i * 5, 4, 3, brass[3])
  }
}
steps(73, 313, 65)
steps(672, 320, 160)
for (const x of [240, 304, 464, 608]) {
  const start = x === 304 || x === 608 ? x : x - 10
  for (let j = 0; j < 3; j++) {
    const xx = start + j * 4
    s.box(xx, 240, 4, 48, ink)
    s.box(xx, 240, 2, 48, '96aca1')
    for (let i = 0; i < 48; i += 9) s.box(xx, 240 + i, 2, 4, brass[3])
  }
}
for (const [x, w] of [
  [240, 64],
  [464, 144],
]) {
  for (const y of [239, 287]) {
    s.box(x, y - 2, w, 5, deep)
    s.box(x, y - 1, w, 2, brass[3])
    for (let i = x; i < x + w; i += 8) s.dot(i, y - 1, cream)
  }
  for (let i = x + 12; i < x + w - 3; i += 18) {
    s.line(i, 260, i + 4, 264, 'd7d0ac')
    s.line(i + 4, 264, i, 268, 'd7d0ac')
  }
}
// A double rail with cross ties, brass spikes and brackets.
for (let x = 111; x < 425; x += 9) {
  s.box(x, 197, 6, 20, deep)
  s.box(x + 1, 198, 4, 17, '88543f')
  s.box(x + 1, 198, 1, 16, 'cc8a56')
  s.box(x + 1, 216, 6, 3, deep, 0.48)
}
for (const y of [199, 211]) {
  s.box(110, y, 313, 5, deep)
  s.box(110, y + 1, 313, 1, 'd7cabe')
  s.box(110, y + 2, 313, 1, '6b8085')
  for (let x = 113; x < 423; x += 18) s.box(x, y + 1, 2, 2, brass[3])
}
for (const x of [106, 420]) {
  s.panel(x - 4, 188, 12, 29, brass)
  s.panel(x - 7, 179, 18, 24)
  lamp(x + 2, 190, true)
}
// The opening is blue even at low tide. Door sprites cover this recess.
s.box(225, 144, 94, 54, deep)
s.oval(272, 163, 47, 38, deep)
s.glow(272, 193, 51, 59, '0279bc', 0.96)
s.glow(272, 194, 41, 26, '0cdce4', 0.84)
for (let x = 234; x < 313; x += 3) s.box(x, 146 + rand(34), rand(2) + 1, 26, '36c7ea', 0.32)
// Moorings and pipework cut across the foreground.
function bollard(x, y) {
  s.oval(x + 2, y, 11, 4, deep, 0.55)
  s.panel(x - 7, y - 10, 15, 12)
  s.panel(x - 5, y - 18, 11, 17, brass)
  s.panel(x - 8, y - 19, 17, 6)
  s.oval(x, y - 19, 7, 2, iron[4])
  s.oval(x, y - 19, 4, 1, ink)
}
function fence(a, b, y) {
  for (let i = a; i < b; i += 32)
    for (let j = 0; j < 32; j++) {
      const yy = y - 14 + Math.round(Math.sin((Math.PI * j) / 32) * 6)
      s.box(i + j, yy, 1, 3, deep)
      s.dot(i + j, yy, j % 3 === 0 ? brass[3] : brass[2])
    }
  for (let x = a; x <= b; x += 32) bollard(x, y)
}
for (const [a, b, y] of [
  [71, 71, 318],
  [136, 136, 318],
  [408, 440, 319],
  [650, 746, 350],
  [807, 839, 350],
])
  fence(a, b, y)
for (const x of [8, 42, 402, 429, 472, 552, 896]) {
  pipe(x, 329, 72, 23, false, iron)
  pipe(x + 5, 321, 58, 12)
  s.panel(x - 3, 338, 29, 22)
}
for (const x of [10, 451, 502, 600, 925]) {
  s.gear(x, 361, 48, 18, iron, Math.PI)
  s.gear(x, 361, 29, 12, brass, Math.PI)
}
function crate(x, y) {
  s.oval(x + 14, y + 16, 18, 6, deep, 0.42)
  s.panel(x, y, 26, 19, brass)
  s.panel(x, y - 6, 26, 8, stone)
  for (const i of [4, 19]) s.box(x + i, y - 5, 3, 23, ink)
  letter(x + 8, y + 5)
}
for (const [x, y] of [
  [65, 218],
  [88, 213],
  [67, 232],
  [424, 216],
  [427, 235],
  [610, 197],
  [875, 196],
  [860, 315],
])
  crate(x, y)
for (const x of [228, 316, 459, 611, 890]) lamp(x, 298, true)
for (const x of [88, 398, 575, 905]) chain(x, 12, 105)
// Light pools from the sconces wash across flagged stone and wet edges.
for (const [x, y] of [
  [147, 222],
  [390, 226],
  [652, 208],
  [762, 208],
  [870, 209],
]) {
  s.glow(x, y, 56, 48, '75e8fa', 0.18)
}
for (const [x, y] of [
  [228, 298],
  [316, 298],
  [459, 298],
  [611, 298],
  [890, 298],
]) {
  s.glow(x, y, 40, 44, 'ffa469', 0.29)
}
for (const x of [70, 448, 632, 868]) {
  s.glow(x, 248, 65, 56, '032639', 0.44)
}
for (const x of [86, 418, 645, 857]) {
  for (let y = 244; y < 312; y++) {
    const k = Math.floor((y - 244) / 3)
    s.box(x - 13 + k, y, 22, 1, '062436', 0.23)
    s.box(x - 20 + k, y, 3, 1, '062436', 0.2)
  }
}
for (const x of [96, 350, 688, 769]) {
  const y = x > 330 ? 270 : 289
  for (let j = -11; j <= 11; j++) {
    const w = 12 - Math.abs(j)
    s.box(x - w, y + j, 2 * w, 1, '354d54', 0.55)
  }
  s.mark(x, y, 'c6cfad')
  for (const d of [-1, 1])
    for (let i = 0; i < 5; i++) s.box(x + d * (14 + i * 4), y, 3, 1, 'ced0ac', 0.72)
}
for (const x of [112, 360, 688, 772]) {
  for (let i = 0; i < 25; i++) {
    const x0 = x + rand(27),
      y = 254 + rand(38)
    s.box(x0, y, 1 + rand(4), 1, '274c56', 0.44)
    s.dot(x0, y + 1, 'b6c4ac', 0.75)
  }
}
for (const x of [156, 220, 324, 374, 694, 745, 805]) {
  s.box(x - 12, 224, 28, 2, deep, 0.4)
  s.box(x, 227, 22, 1, 'bef4ee', 0.6)
}
// A few drifting reeds and mineral stains at the tide line.
for (const [x, y] of [
  [82, 342],
  [347, 332],
  [212, 333],
  [326, 331],
  [492, 302],
  [813, 361],
]) {
  for (let i = 0; i < 22; i++) {
    const yy = y + rand(7),
      xx = x + rand(17)
    s.box(xx, yy, 2 + rand(4), 1, i % 2 ? '43ada2' : 'b5d993', 0.66)
  }
}
// The lip and side fenders meet the same inner edges as the static boxes.
const basin = map.layers[1].objects.find((o) => o.type === 'Basin')
const { x: bx, y: by, width: bw, height: bh } = basin
s.box(bx, by, bw, bh, '095060')
for (let x = bx; x < bx + bw; x += 32) {
  s.glow(x + 16, by + 19, 30, 22, '138e86', 0.45)
  s.panel(x, by + bh, 32, 14, iron)
  s.box(x + 3, by + bh + 4, 26, 6, deep)
  for (let i = 4; i < 29; i += 4) s.box(x + i, by + bh + 4, 2, 6, iron[2])
  s.bolt(x + 1, by + bh + 6)
}
s.glow(272, by, 52, bh, '16b3de', 0.47)
s.box(bx, by, bw, 2, '082f41', 0.65)
for (let i = 0; i < 330; i++) {
  const x = bx + rand(bw),
    y = by + rand(bh)
  s.box(
    x,
    y,
    Math.min(2 + rand(12), bx + bw - x),
    1,
    ['193949', '50c7b1', '078e9e', '0a3446'][rand(4)],
    0.55,
  )
}
for (const x of [bx - 8, bx + bw]) {
  s.panel(x, by, 8, bh + 4, brass)
  for (let i = 0; i < 3; i++) s.panel(x, by + 3 + i * 13, 8, 11, iron)
  s.bolt(x + 4, by + bh)
}
for (const x of [bx + 3, bx + bw - 24]) {
  s.panel(x, by - 13, 21, 13, iron)
  for (let i = 0; i < 4; i++) s.box(x + 3 + 4 * i, by - 9, 3, 7, deep)
  s.box(x + 3, by - 2, 15, 1, sea)
  s.glow(x + 10, by, 13, 15, sea, 0.29)
}
pipe(bx - 3, by + bh + 7, bw + 6, 7, true)
s.save('gallery')
