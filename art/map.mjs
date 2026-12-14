// Author the lock in tile units. Tiled stores object positions in pixels.
import { writeFileSync } from 'node:fs'
const width = 60,
  height = 26
const tiles = Array(width * height).fill(1)
function deck(left, top, right, bottom, id) {
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) tiles[y * width + x] = id ?? 2 + ((x * 31 + y * 5 + x * y) % 4)
}
deck(0, 0, 60, 12, 7)
deck(4, 14, 15, 18)
deck(4, 18, 9, 20)
deck(15, 15, 19, 18, 6)
deck(19, 14, 29, 18)
deck(25, 18, 29, 20)
deck(29, 15, 38, 18, 6)
deck(38, 13, 56, 20)
deck(42, 12, 52, 13)
deck(40, 20, 54, 22)
deck(7, 14, 9, 16, 8)
deck(26, 18, 28, 19, 8)
deck(40, 14, 42, 19, 8)
deck(52, 14, 54, 19, 8)
const points = {
  spawn: [10.75, 16.75],
  west: [13, 15.38],
  east: [21, 15.38],
  sluice: [17, 16.5],
  origin: [12.1, 13],
  destination: [21.9, 13],
  brass1: [41, 14.4],
  brass2: [47, 19.5],
  brass3: [53, 16],
  blue: [49, 15.6],
}
const objects = Object.entries(points).map(([name, [x, y]], i) => ({
  id: i + 1,
  name,
  point: true,
  x: x * 16,
  y: y * 16,
  width: 0,
  height: 0,
  rotation: 0,
  visible: true,
  type: '',
}))
// Pixel rectangles are both the art guides and the Chipmunk fixtures.
function rectangle(type, x, y, width, height) {
  const id = objects.length + 1
  objects.push({ id, name: type + id, type, x, y, width, height, rotation: 0, visible: true })
}
rectangle('Basin', 144, 300, 256, 42)
for (const [x, y] of [
  [152, 304],
  [179, 324],
  [210, 308],
  [244, 319],
]) {
  rectangle('Crate', x, y, 18, 14)
}
const layers = [
  { id: 1, name: 'Vault', type: 'tilelayer', data: tiles, width, height },
  { id: 2, name: 'Stations', type: 'objectgroup', draworder: 'topdown', objects },
].map((l) => ({ ...l, opacity: 1, visible: true, x: 0, y: 0 }))
const tilesets = [
  {
    firstgid: 1,
    name: 'masonry',
    image: '../web/public/masonry.png',
    columns: 8,
    imagewidth: 128,
    imageheight: 16,
    tilewidth: 16,
    tileheight: 16,
    margin: 0,
    spacing: 0,
    tilecount: 8,
    tiles: [0, 6].map((id) => ({ id, properties: [{ name: 'wall', type: 'bool', value: true }] })),
  },
]
writeFileSync(
  new URL('vault.tmj', import.meta.url),
  JSON.stringify({
    type: 'map',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    width,
    height,
    tilewidth: 16,
    tileheight: 16,
    infinite: false,
    version: '1.10',
    tiledversion: '1.11.2',
    properties: [
      { name: 'radius', type: 'float', value: 17 },
      { name: 'margin', type: 'float', value: 2 },
    ],
    nextobjectid: objects.length + 1,
    nextlayerid: 3,
    layers,
    tilesets,
  }) + '\n',
)
