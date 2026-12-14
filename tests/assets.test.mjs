import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'

test('series mark uses exactly the nine supplied rows', () => {
  const { width, height, data } = PNG.sync.read(readFileSync('web/public/insignia.png'))
  assert.equal(width, 9)
  assert.equal(height, 9)
  const rows = Array.from({ length: 9 }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => (data[(y * 9 + x) * 4 + 3] ? '#' : '.')).join(''),
  )
  assert.deepEqual(rows, [
    '....#....',
    '...###...',
    '..##.##..',
    '.##...##.',
    '##..#..##',
    '.##...##.',
    '..##.##..',
    '...###...',
    '....#....',
  ])
})

test('embedded Tiled tileset matches the client texture and map', () => {
  const {
    tilesets: [set],
    layers: [layer],
    width,
    height,
  } = JSON.parse(readFileSync('art/vault.tmj'))
  const image = PNG.sync.read(readFileSync(new URL('../art/' + set.image, import.meta.url)))
  assert.equal(image.width, set.imagewidth)
  assert.equal(image.height, set.imageheight)
  assert.equal(layer.data.length, width * height)
  assert.ok(layer.data.every((gid) => gid >= set.firstgid && gid < set.firstgid + set.tilecount))
})

test('crate bodies match the planked lid and every rotation has a complete sprite', () => {
  const { layers } = JSON.parse(readFileSync('art/vault.tmj'))
  const boxes = layers
    .find((layer) => layer.name === 'Stations')
    .objects.filter((o) => o.type === 'Crate')
  assert.equal(boxes.length, 4)
  assert.ok(boxes.every((box) => box.width === 18 && box.height === 14))
  const { width, height, data } = PNG.sync.read(readFileSync('web/public/flotsam.png'))
  assert.equal(width, 32 * 64)
  assert.equal(height, 32)
  for (let f = 0; f < 64; f++) {
    const opaque = (x, y) => data[4 * (y * width + 32 * f + x) + 3] === 255
    assert.ok(opaque(16, 16))
    for (let i = 0; i < 32; i++) {
      assert.ok(!opaque(0, i) && !opaque(31, i) && !opaque(i, 0) && !opaque(i, 31))
    }
  }
})
