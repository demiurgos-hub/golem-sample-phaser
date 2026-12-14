// Integer raster tools. The same seed gives the same stone chips and water glints.
import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const out = new URL('../web/public/', import.meta.url)
mkdirSync(out, { recursive: true })
let seed = 601
export const rand = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((n * seed) / 4294967296)
}
export const ink = '102832',
  cream = 'fff1d0',
  sea = '39ccaa',
  coral = 'f57558',
  yellow = 'ffb52e',
  deep = '081824'
export const brass = [deep, '583b37', '95603e', 'ce8b4e', 'f2bd72', 'ffe1a0']
export const iron = [deep, '173140', '23505a', '37717a', '64a499', '95c8b1']
export const stone = [deep, '293f4c', '486169', '748b87', 'a9b5a0', 'e6dabb']
const rgb = new Map()
function parse(hex) {
  if (!rgb.has(hex))
    rgb.set(
      hex,
      hex.match(/../g).map((v) => parseInt(v, 16)),
    )
  return rgb.get(hex)
}
export class Sheet {
  constructor(w, h) {
    this.png = new PNG({ width: w, height: h })
    this.w = w
    this.h = h
  }
  save(name) {
    writeFileSync(new URL(name + '.png', out), PNG.sync.write(this.png))
  }
  dot(x, y, c, a = 1) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (y * this.w + x) * 4,
      d = this.png.data
    if (!c) {
      d.fill(0, i, i + 4)
      return
    }
    const color = parse(c),
      back = (d[i + 3] / 255) * (1 - a),
      alpha = back + a
    for (let j = 0; j < 3; j++) d[i + j] = Math.round((color[j] * a + d[i + j] * back) / alpha)
    d[i + 3] = Math.round(alpha * 255)
  }
  box(x, y, w, h, c, a) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c, a)
  }
  line(x, y, r, b, c, a) {
    const n = Math.max(Math.abs(r - x), Math.abs(b - y), 1)
    for (let i = 0; i <= n; i++) this.dot(x + ((r - x) * i) / n, y + ((b - y) * i) / n, c, a)
  }
  oval(x, y, w, h, c, a) {
    for (let j = -h; j <= h; j++) {
      const l = Math.floor(w * Math.sqrt(1 - (j / h) ** 2) + 0.32)
      this.box(x - l, y + j, l * 2 + 1, 1, c, a)
    }
  }
  glow(x, y, w, h, c, strength) {
    for (let i = -w; i <= w; i++)
      for (let j = -h; j <= h; j++) {
        const v = 1 - ((i / w) ** 2 + (j / h) ** 2)
        if (v > 0) this.dot(x + i, y + j, c, strength * v * v)
      }
  }
  panel(x, y, w, h, p = iron) {
    this.box(x, y, w, h, p[0])
    this.box(x + 1, y + 1, w - 2, h - 2, p[1])
    this.box(x + 1, y + 1, w - 3, h - 3, p[3])
    this.box(x + 1, y + 1, w - 3, 1, p[5])
    this.box(x + 1, y + 2, 1, h - 4, p[4])
    this.box(x + 2, y + h - 3, w - 4, 1, p[2])
  }
  bolt(x, y, p = brass) {
    this.oval(x, y, 2, 2, p[0])
    this.oval(x, y, 1, 1, p[3])
    this.dot(x, y - 1, p[5])
  }
  gear(x, y, r, teeth, p = brass, start = 0) {
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        const angle = Math.atan2(j, i)
        const edge = r - (Math.cos(angle * teeth) > 0.12 ? 0 : r * 0.11)
        const dist = Math.hypot(i, j)
        if (dist > edge || dist < r * 0.71 || angle > start) continue
        const n = edge - dist,
          lit = Math.cos(angle + 0.95) < 0
        this.dot(
          x + i,
          y + j,
          p[
            n < 1 || dist < r * 0.74
              ? 0
              : n < 2
                ? lit
                  ? 5
                  : 2
                : dist < r * 0.8
                  ? lit
                    ? 1
                    : 4
                  : dist < r * 0.85
                    ? 2
                    : lit
                      ? 4
                      : 3
          ],
        )
      }
  }
  mark(x, y, c, center = c) {
    const rows = [
      '....#....',
      '...###...',
      '..##.##..',
      '.##...##.',
      '##..#..##',
      '.##...##.',
      '..##.##..',
      '...###...',
      '....#....',
    ]
    rows.forEach((s, j) =>
      [...s].forEach((v, i) => {
        if (v === '#') this.dot(x + i - 4, y + j - 4, i === 4 && j === 4 ? center : c)
      }),
    )
  }
  string(x, y, txt, c, k = 1) {
    const letters = {
      0: '69996',
      1: '26227',
      2: 'e168f',
      3: 'e161e',
      7: 'f1244',
      '-': '00e00',
      A: '69f99',
      B: 'e9e9e',
      C: '78887',
      D: 'e999e',
      E: 'f8e8f',
      G: '78b97',
      H: '99f99',
      I: '72227',
      L: '8888f',
      M: '9ff99',
      N: '9db99',
      O: '69996',
      P: 'e9e88',
      R: 'e9ea9',
      S: '7861e',
      T: '72222',
      U: '99996',
      V: '99996',
      W: '99ff9',
      Y: '99522',
      ' ': '00000',
    }
    for (const char of txt) {
      ;[...letters[char]].forEach((v, j) => {
        for (let i = 0; i < 4; i++)
          if (parseInt(v, 16) & (8 >> i)) this.box(x + i * k, y + j * k, k, k, c)
      })
      x += 5 * k
    }
  }
}
