import { Sheet, deep, ink, cream, brass, iron, stone, coral, sea, yellow } from './pixel.mjs'
const ceramic = [deep, '6b5650', 'ab8863', 'dabc87', 'ffedc5', 'fffde1']
const teal = [deep, '0b3642', '12505a', '187275', '39aa99', '74dac2']
const blue = [deep, '132e66', '13589e', '2985f8', '5ecbff', 'c6faff']
const logo = new Sheet(9, 9)
logo.mark(4, 4, cream)
logo.save('insignia')

// The mechanism is centred at (72,72). Cut the leaves against the arched reveal
// in each pose so the rail can run in front and the glow can show through.
const gates = new Sheet(145 * 25, 97)
for (let f = 0; f <= 24; f++) {
  const x = 145 * f + 72,
    y = 72
  for (let j = 67; j >= 40; j--) {
    const c =
      j === 67 || j === 40
        ? deep
        : j > 63
          ? iron[2]
          : j > 53
            ? stone[2]
            : j > 47
              ? ink
              : j > 44
                ? brass[2]
                : j > 42
                  ? brass[4]
                  : ink
    for (let a = -j; a <= j; a++) {
      const top = y - Math.round(Math.sqrt(j * j - a * a))
      gates.box(x + a, top, 1, 92 - top, c)
    }
  }
  for (let i = -40; i <= 40; i++)
    for (let j = -40; j <= 18; j++) {
      if (Math.hypot(i, Math.min(0, j)) < 40) {
        // Restore the door pixels from the separate leaf drawing below.
        gates.dot(x + i, y + j, null)
      }
    }
  gates.gear(x, y, 68, 34, brass)
  for (let i = 0; i <= 16; i++) {
    const a = (Math.PI * i) / 16
    const u = (r) => x + Math.round(r * Math.cos(a)),
      v = (r) => y - Math.round(r * Math.sin(a))
    gates.line(u(48), v(48), u(55), v(55), deep)
    gates.bolt(u(51), v(51), i % 2 ? iron : brass)
  }
  for (const sign of [-1, 1]) {
    const a = x + sign * 51
    gates.panel(a - 11, 64, 23, 29, iron)
    gates.panel(a - 9, 68, 19, 17, brass)
    gates.panel(a - 6, 69, 13, 16)
    gates.box(a - 2, 72, 5, 9, deep)
    gates.box(a - 1, 73, 3, 7, f === 24 ? sea : coral)
    gates.panel(a - 13, 84, 27, 9, stone)
    gates.panel(a - 13, 60, 27, 9, brass)
    gates.bolt(a, 64)
  }
  gates.panel(x - 17, 9, 35, 23, brass)
  gates.panel(x - 14, 11, 29, 18, iron)
  gates.box(x - 12, 13, 24, 14, ink)
  gates.string(x - 9, 15, '01', cream, 2)
  for (let j = 0; j < 4; j++) gates.box(x - 4 + j, 32 + j, 9 - 2 * j, 1, brass[4 - j])
}
gates.save('arch')
const doors = new Sheet(82 * 25, 63)
for (let f = 0; f <= 24; f++) {
  const mid = f * 82 + 41,
    gap = Math.round((f * 41) / 24)
  for (let j = 0; j < 63; j++)
    for (let i = -41; i < 41; i++) {
      const d = Math.abs(i + 0.5) - gap
      if (d < 0 || Math.hypot(i, Math.min(0, j - 42)) > 41) continue
      const a = mid + i
      const n = Math.floor(d)
      doors.dot(a, j, teal[[0, 4, 3, 3, 2, 2, 2, 1, 1][n % 9]])
      if (j === 57 || j === 21 || j === 42) doors.box(a, j, 1, 6, brass[2])
      for (const k of [21, 42, 57])
        if (j >= k && j < k + 6) {
          doors.dot(a, j, brass[[0, 4, 3, 2, 1, 0][j - k]])
          if (j === k + 2 && n % 9 === 4) doors.dot(a, j, cream)
        }
      if (d < 5) doors.dot(a, j, brass[[0, 4, 3, 2, 1][n]])
      if (Math.abs(j - 34) + n < 12) doors.dot(a, j, brass[Math.abs(j - 34) + n >= 9 ? 4 : 1])
      if (Math.abs(j - 34) + n < 8) doors.dot(a, j, ink)
    }
}
doors.save('leaves')

const wheels = new Sheet(29 * 8, 35)
for (let f = 0; f < 8; f++) {
  const x = f * 29 + 14,
    y = 14
  wheels.oval(x, 30, 14, 4, ink, 0.55)
  wheels.panel(x - 9, 25, 19, 7, iron)
  wheels.panel(x - 5, 10, 11, 19, brass)
  for (let r = 12; r >= 9; r--)
    wheels.oval(x, y, r, r, r === 12 || r === 9 ? deep : brass[r === 10 ? 3 : 5])
  wheels.oval(x, y, 8, 8, iron[1])
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * (i + f / 8),
      u = (r) => x + Math.round(r * Math.cos(angle)),
      v = (r) => y + Math.round(r * Math.sin(angle))
    wheels.line(x, y + 1, u(11), v(11) + 1, deep)
    wheels.line(x, y, u(11), v(11), brass[4])
    wheels.bolt(u(12), v(12))
  }
  wheels.oval(x, y, 5, 5, deep)
  wheels.oval(x, y, 4, 4, brass[2])
  wheels.oval(x, y - 1, 3, 3, coral)
  wheels.dot(x - 1, y - 2, cream)
}
wheels.save('wheel')
const weight = new Sheet(28, 145)
for (const x of [9, 19])
  for (let i = 0; i < 112; i += 6) {
    weight.box(x - 2, i, 5, 6, deep)
    weight.box(x - 1, i, 3, 5, brass[3])
    weight.box(x, i + 1, 1, 3, deep)
    weight.box(x, i + 4, 1, 3, brass[1])
  }
weight.panel(4, 105, 20, 37, iron)
for (const y of [106, 113, 120, 127, 134]) weight.panel(1, y, 26, 8, brass)
weight.panel(6, 110, 16, 26)
weight.mark(13, 123, cream)
weight.save('weight')
// The striped arms telescope into the two quays, clear of the floating crates.
const barrier = new Sheet(18 * 25, 72)
for (let f = 0; f <= 24; f++) {
  const x = f * 18
  for (const side of [-1, 1]) {
    const tip = 36 + side * f
    const cap = side === 1 ? tip : tip - 10
    barrier.panel(x + 4, side === 1 ? tip : 0, 10, 36 - f, iron)
    for (let i = f + 12; i < 35; i += 6) {
      for (let j = 0; j < 3; j++) {
        const y = 36 + side * (i - j)
        barrier.line(x + 6, y, x + 11, y - 3 * side, coral)
      }
    }
    barrier.panel(x, cap, 18, 10, brass)
    barrier.box(x + 3, cap + 2, 12, 5, deep)
    barrier.box(x + 5, cap + 3, 8, 2, coral)
  }
}
barrier.save('barrier')

// D-07 has a 30 by 20 face and 20 units of depth projected onto 7 rows.
const c = new Sheet(42, 40)
c.oval(21, 36, 19, 3, deep, 0.8)
for (const x of [10, 31]) {
  c.oval(x, 34, 5, 5, deep)
  c.oval(x, 34, 3, 3, brass[3])
  c.bolt(x, 34, iron)
}
c.panel(1, 26, 40, 8, iron)
c.panel(3, 26, 36, 4, brass)
c.box(5, 1, 32, 27, deep)
c.box(6, 2, 30, 25, '9e4b25')
c.box(6, 2, 30, 6, 'ffd967')
c.box(6, 8, 30, 17, yellow)
c.box(6, 8, 30, 1, 'fff1a8')
c.box(7, 22, 28, 3, 'ee8a17')
for (const x of [11, 28]) {
  c.box(x, 2, 3, 25, ink)
  c.box(x, 2, 3, 5, '46606a')
  c.box(x, 19, 3, 3, brass[1])
  c.box(x, 19, 3, 1, brass[4])
}
for (const x of [6, 32])
  for (const y of [2, 8, 22]) {
    c.box(x, y, 4, 5, brass[1])
    c.box(x, y, 4, 4, cream)
    c.dot(x + 1, y + 2, ceramic[2])
  }
// A dark diamond enclosing a hot ivory square.
for (let j = -5; j <= 5; j++) c.box(21 - 5 + Math.abs(j), 16 + j, 11 - 2 * Math.abs(j), 1, ink)
c.mark(21, 16, '335058', cream)
c.box(20, 15, 3, 3, cream)
c.save('cart')
const label = new Sheet(27, 11)
label.panel(0, 0, 27, 11, iron)
label.box(2, 2, 23, 7, ink)
label.string(4, 3, 'D-07', cream)
label.save('label')

// Rotate just the planked lid in the plane of the canal. Extrude it down
// in screen space so the submerged edge always faces the viewer.
const flotsam = new Sheet(32 * 64, 32)
const lid = new Sheet(18, 14)
lid.panel(0, 0, 18, 14, brass)
for (const x of [4, 8, 12]) {
  lid.box(x, 2, 1, 10, '884737')
  lid.box(x + 1, 2, 1, 10, 'e29c5a')
}
for (const x of [1, 14]) {
  lid.box(x, 1, 3, 12, ink)
  lid.box(x + 1, 1, 1, 11, iron[3])
  for (const y of [2, 10]) lid.dot(x + 1, y, cream)
}
lid.box(4, 4, 10, 7, deep)
lid.box(5, 4, 8, 6, cream)
lid.line(5, 4, 9, 7, '975137')
lid.line(9, 7, 12, 4, '975137')
lid.box(8, 7, 2, 2, coral)
for (let frame = 0; frame < 64; frame++) {
  const a = (frame * Math.PI) / 32,
    cs = Math.cos(a),
    sn = Math.sin(a)
  for (let y = -12; y <= 12; y++)
    for (let x = -12; x <= 12; x++) {
      const u = Math.floor((x + 0.5) * cs + (y + 0.5) * sn + 9)
      const v = Math.floor((y + 0.5) * cs - (x + 0.5) * sn + 7)
      if (u < 0 || u >= 18 || v < 0 || v >= 14) continue
      const i = 4 * (u + 18 * v),
        xx = frame * 32 + 16 + x,
        yy = 13 + y
      flotsam.box(xx, yy + 1, 1, 5, deep)
      const band = u < 1 || u > 16 ? v < 3 || v >= 11 : u < 4 || u >= 14
      flotsam.box(xx, yy + 1, 1, 3, band ? ink : 'a6613b')
      flotsam.dot(xx, yy + 1, band ? iron[3] : 'd0884d')
      flotsam.dot(xx, yy + 3, band ? iron[1] : '743e31')
      flotsam.dot(xx, yy + 5, '287a75')
      flotsam.dot(xx, yy, lid.png.data.toString('hex', i, i + 3))
    }
}
flotsam.save('flotsam')

const courier = new Sheet(40 * 12, 80)
for (let frame = 0; frame < 24; frame++) {
  const f = frame % 12,
    remote = frame >= 12
  const x = f * 40 + 21,
    phase = f % 4,
    side = f >= 4 && f < 8,
    back = f >= 8,
    bob = phase % 2,
    y = 16 - bob + (remote ? 40 : 0)
  const cloth = remote ? blue : [deep, '972f30', 'b93632', 'e64d3b', coral, 'ffae71']
  const d = courier
  d.oval(x, y + bob + 20, 11, 3, deep, 0.54)
  // Fluttering, forked scarf tail.
  for (let i = 0; i < 16; i++) {
    const h = Math.round(Math.sin((i + phase * 2) * 0.45) * 2)
    d.box(x - 5 - i, y + 8 + h, 1, 6, deep)
    d.box(x - 5 - i, y + 9 + h, 1, 4, cloth[2])
    d.box(x - 5 - i, y + 9 + h, 1, 2, cloth[4])
  }
  for (const i of [-1, 1]) {
    const step = phase === 1 ? i : phase === 3 ? -i : 0
    const heel = y + bob + 14 - Math.max(0, step) * 3
    d.panel(x + i * 4 - 3 + step, heel, 7, 8, brass)
    d.box(x + i * 4 - 2 + step, heel + 4, 5, 2, ink)
  }
  d.panel(x - 7, y + 8, 15, 11, teal)
  d.box(x - 6, y + 14, 12, 2, brass[1])
  d.box(x - 1, y + 14, 3, 2, brass[4])
  d.panel(x - 10, y + 9 + (phase % 2), 5, 8, ceramic)
  if (!side) d.panel(x + 6, y + 9, 5, 8, ceramic)
  if (back || side) d.panel(x - (side ? 10 : 5), y + 9, 10, 9, brass)
  d.panel(x - 8, y + 6, 17, 6, cloth)
  // Wind key
  d.box(x - 1, y - 14, 3, 6, deep)
  d.box(x, y - 14, 1, 6, brass[5])
  for (const i of [-3, 3]) {
    d.oval(x + i, y - 12, 3, 3, deep)
    d.oval(x + i, y - 12, 2, 2, brass[4])
    d.dot(x + i, y - 12, deep)
  }
  d.oval(x, y - 1, 11, 10, deep)
  d.oval(x, y - 1, 10, 9, ceramic[2])
  d.oval(x, y - 3, 10, 7, cream)
  d.box(x - 5, y - 9, 8, 2, ceramic[5])
  d.box(x - 10, y - 2, 21, 2, brass[3])
  const u = x + (side ? 4 : 0)
  if (!back) {
    d.oval(u, y + 1, side ? 7 : 9, 6, brass[1])
    d.oval(u, y + 1, side ? 6 : 8, 5, deep)
    d.box(u - 4, y - 2, 8, 2, ink)
    for (const a of side ? [0, 4] : [-3, 3]) {
      d.box(u + a - 1, y, 2, 4, '61ffe5')
      d.box(u + a - 1, y, 2, 2, cream)
    }
  } else d.mark(x, y - 1, brass[2])
  d.bolt(x - 9, y + 1)
  if (!side) d.bolt(x + 9, y + 1)
}
courier.save('courier')
const bugs = new Sheet(30 * 8, 26)
for (let f = 0; f < 8; f++) {
  const x = f * 30 + 15,
    y = 12 - (f % 2),
    p = f < 4 ? brass : blue
  bugs.oval(x, 21, 13, 4, deep, 0.55)
  for (let i = -1; i < 2; i++) {
    const a = x + i * 8
    bugs.panel(a - 2 + (i === 0 ? 1 : -1) * (f % 2), y + 5, 5, 7, brass)
  }
  bugs.oval(x, y, 12, 10, deep)
  bugs.oval(x, y - 1, 11, 8, p[2])
  bugs.oval(x, y - 3, 10, 6, p[3])
  bugs.box(x - 7, y - 7, 7, 2, p[5])
  bugs.box(x - 1, y - 9, 2, 17, ink)
  bugs.oval(x + 7, y + 3, 7, 6, deep)
  bugs.box(x + 5, y + 2, 2, 3, cream)
  bugs.box(x + 10, y + 2, 2, 3, sea)
  bugs.line(x + 10, y - 1, x + 13, y - 9, brass[2])
  bugs.bolt(x + 12, y - 9)
  bugs.box(x - 8, y + 1, 10, 7, ink)
  bugs.box(x - 7, y + 2, 8, 5, cream)
  bugs.line(x - 7, y + 2, x - 3, y + 5, brass[1])
  bugs.line(x - 3, y + 5, x, y + 2, brass[1])
}
bugs.save('sorter')
