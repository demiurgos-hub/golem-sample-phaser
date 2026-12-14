import Phaser from 'phaser'
import { SyncedCrate } from './protocol/CrateSynced'
import { tile } from './views'

// Only the server integrates the bodies. Wakes follow the interpolated sprites.
export function basinEffects(scene: Phaser.Scene, bounds: Phaser.Types.Tilemaps.TiledObject) {
  const left = bounds.x!,
    top = bounds.y!,
    width = bounds.width!,
    height = bounds.height!
  const water = scene.add.graphics().setDepth(1.7)
  const debug = scene.add.graphics().setDepth(9)
  return (time: number, inspect: boolean) => {
    water.clear()
    debug.clear()
    const t = Math.floor(time / 65)
    for (let i = 0; i < 32; i++) {
      const x = left + ((i * 71 + t) % (width - 9))
      const y = top + ((i * 31 + t) % height)
      water.fillStyle(0x53e1cb, 0.43).fillRect(x, y, 2 + (i % 8), 1)
    }
    if (inspect) debug.lineStyle(1, 0x39ccaa).strokeRect(left + 0.5, top + 0.5, width, height)
    for (const c of scene.golem.client.entities.getAll().values()) {
      if (!(c instanceof SyncedCrate)) continue
      const view = scene.children.getByName('view-' + c.entityId) as Phaser.GameObjects.Sprite
      if (!view) continue
      const x = Math.round(view.x),
        y = Math.round(view.y)
      const speed = Math.hypot(c.vx, c.vy)
      water.fillStyle(0x061924, 0.54).fillEllipse(x, y + 3, 23, 14)
      if (speed > 1) {
        // The two trailing corners shed little streaks along the wake.
        for (const side of [-1, 1]) {
          for (let j = 0; j < 5; j++) {
            const age = (t + j * 3 + c.entityId) % 15
            const u = Math.round(x - c.vx * (0.58 + age * 0.16))
            const v = Math.round(y - c.vy * age * 0.16 + side * (5 + age * 0.34))
            if (u > left && u < left + width - 6 && v > top && v < top + height) {
              water
                .fillStyle(age % 3 ? 0x75fff1 : 0xfff1d0, (1 - age / 16) * Math.min(1, speed / 6))
                .fillRect(u, v, 6 - (age % 5), 1)
            }
          }
        }
      }
      for (let j = 0; j < 12; j++) {
        const age = (j * 7 + t) % 12
        const side = j % 2 ? 1 : -1
        const dx = c.vx * age * 0.19,
          dy = c.vy * age * 0.19
        const u = Math.round(x - dx + side * (9 + (j % 3)))
        const v = Math.round(y - dy + ((j * 5 + t) % 14) - 6)
        if (u > left && u < left + width - 4 && v > top && v < top + height) {
          water
            .fillStyle(j % 3 ? 0x8cfff3 : 0xfff1d0, (1 - age / 12) * Math.min(1, 0.52 + speed / 10))
            .fillRect(u, v, 1 + (j % 4), 1)
        }
      }
      if (!inspect) continue
      // Draw the footprint at water level and project 0.18 seconds of velocity.
      const w = c.width * tile,
        h = c.height * tile
      debug.save().translateCanvas(x, y).rotateCanvas(c.angle)
      debug
        .lineStyle(1, 0x70ffda)
        .strokeRect(-w / 2, -h / 2, w, h)
        .restore()
      if (speed < 0.15) continue
      const dx = c.vx * tile * 0.18,
        dy = c.vy * tile * 0.18
      debug.save().translateCanvas(x, y).rotateCanvas(Math.atan2(dy, dx))
      const length = Math.hypot(dx, dy)
      for (const [size, color] of [
        [3, 0x102832],
        [1, 0xfff1d0],
      ]) {
        debug.lineStyle(size, color).lineBetween(0, 0, length, 0)
        if (length > 5)
          debug.lineBetween(length - 4, -3, length, 0).lineBetween(length - 4, 3, length, 0)
      }
      debug.restore()
    }
  }
}
