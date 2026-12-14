import Phaser from 'phaser'
import { defineEntityViews } from './phaser/GolemPhaser'
import type { SyncedEntity } from './protocol/EntityManager'
import type { SyncedSluice } from './protocol/SluiceSynced'

export const tile = 16
const position = (e: SyncedEntity) => ({ x: e.posX * tile, y: e.posY * tile })
export type Stations = Record<string, { x: number; y: number }>
const image = (s: Phaser.Scene, key: string) => new Phaser.GameObjects.Image(s, 0, 0, key)

let audio: AudioContext | undefined
export function unlockSound() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
function clank() {
  if (!audio || audio.state !== 'running') return
  const t = audio.currentTime
  for (const [hz, length] of [
    [165, 0.32],
    [510, 0.42],
    [1120, 0.24],
    [1500, 0.1],
  ]) {
    const note = audio.createOscillator(),
      gain = audio.createGain()
    note.frequency.value = hz
    gain.gain.setValueAtTime(0.055, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    note.connect(gain).connect(audio.destination)
    note.start(t)
    note.stop(t + length)
  }
}

function splash(s: Phaser.Scene, x: number, y: number) {
  clank()
  for (let i = 0; i < 78; i++) {
    const sign = i % 2 ? 1 : -1,
      speed = 12 + Math.random() * 36
    const u = x + sign * (4 + Math.random() * 25),
      v = y + Math.random() * 7
    const drop = s.add
      .rectangle(u, v, 1 + Math.floor(Math.random() * 3), 2, i % 3 ? 0xfff1d0 : 0x72ffff)
      .setOrigin(0)
      .setDepth(5)
    s.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 540 + Math.random() * 410,
      onUpdate: (tween) => {
        const t = tween.getValue()!
        drop.setPosition(
          Math.round(u + sign * t * speed),
          Math.round(v - 4 * t * (1 - t) * speed + t * 12),
        )
        drop.setAlpha(Math.min(1, 2 - t * t * 2))
      },
      onComplete: () => drop.destroy(),
    })
  }
}

// A complete pose is derivable on spawn, even if this scene missed the command.
class Mechanism extends Phaser.GameObjects.Container {
  leaves = image(this.scene, 'leaves').setPosition(-41, -126).setOrigin(0)
  arch = image(this.scene, 'arch').setPosition(-72, -156).setOrigin(0)
  barrier = image(this.scene, 'barrier')
  weight = image(this.scene, 'weight').setOrigin(0.5, 1)
  wheels = [image(this.scene, 'wheel'), image(this.scene, 'wheel')]
  constructor(scene: Phaser.Scene, e: SyncedSluice, points: Stations) {
    super(scene, e.posX * tile, e.posY * tile)
    this.setName('view-' + e.entityId).setDepth(2)
    this.wheels.forEach((wheel, i) => {
      const p = points[i ? 'east' : 'west']
      wheel.setOrigin(0.5, 0.88).setPosition(p.x - this.x, p.y - this.y)
    })
    this.add([this.leaves, this.arch, this.weight, this.barrier, ...this.wheels])
  }
  pose(e: SyncedSluice) {
    const f = Math.round(e.aperture * 24)
    this.leaves.setFrame(f)
    this.arch.setFrame(f)
    this.barrier.setFrame(f)
    this.weight.setPosition(-224, -19 - f * 2)
    for (const wheel of this.wheels) wheel.setFrame(f % 8)
  }
}

export function views(points: Stations) {
  return defineEntityViews((v) => ({
    Crate: v.Crate.sprite({
      texture: 'flotsam',
      position,
      interpolation: 50,
      onSpawn: (sprite, e) => sprite.setName('view-' + e.entityId),
      sync(sprite, e) {
        const frame = Math.round((e.angle * 32) / Math.PI)
        sprite.setFrame((frame + 64) % 64).setDepth(3 + e.posY / 100)
      },
    }),
    Courier: v.Courier.sprite({
      texture: 'courier',
      position,
      interpolation: 55,
      onSpawn: (sprite, e) => sprite.setOrigin(0.53, 0.9).setName('view-' + e.entityId),
      sync(sprite, e) {
        const direction = (e.self ? 0 : 12) + (e.facing === 2 ? 8 : e.facing === 0 ? 0 : 4)
        sprite.setFlipX(e.facing === -1).setDepth(e.posY + 10)
        if (e.walking) sprite.play('walk' + direction, true)
        else sprite.stop().setFrame(direction)
      },
    }),
    Sluice: v.Sluice.prefab({
      create: (scene, e) => new Mechanism(scene, e, points),
      sync: (view, e) => view.pose(e),
      events: {
        Splash(view, e, event) {
          view.scene.events.emit('foam', event.cycle)
          splash(view.scene, view.x, view.y - 69)
        },
      },
    }),
    ParcelCart: v.ParcelCart.sprite({
      texture: 'cart',
      position,
      interpolation: 55,
      onSpawn(sprite, e) {
        sprite
          .setName('view-' + e.entityId)
          .setDepth(6)
          .setOrigin(0.5, 0.86)
        const label = sprite.scene.add.image(sprite.x, sprite.y - 40, 'label').setDepth(7)
        const follow = () => label.setPosition(Math.round(sprite.x), Math.round(sprite.y) - 40)
        const events = sprite.scene.events
        events.on('postupdate', follow)
        sprite.once('destroy', () => {
          events.off('postupdate', follow)
          label.destroy()
        })
      },
    }),
    Sorter: v.Sorter.sprite({
      texture: 'sorter',
      position,
      interpolation: 65,
      onSpawn: (sprite, e) =>
        sprite
          .setName('view-' + e.entityId)
          .setOrigin(0.5, 0.85)
          .play(e.blue ? 'cobalt' : 'brass'),
      sync: (sprite, e) => sprite.setDepth(e.posY + 10).setFlipX(e.posX * tile < sprite.x),
    }),
  }))
}

// Reflections slide along the waterline in short, staggered bands.
export function reflections(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1.5)
  return (time: number) => {
    g.clear()
    const phase = Math.floor(time / 90)
    for (const x of [11, 98, 177, 273, 387, 471, 564]) {
      for (let i = 0; i < 17; i++) {
        const w = Math.round(4 + 3 * Math.sin(i + phase / 4))
        const x0 = x + Math.round(Math.sin(i * 42 + phase * 0.14) * 28)
        const y = 188 + ((i * 17 + phase) % 33)
        if (y > 195 && x0 >= 105 && x0 <= 425) continue
        g.fillStyle(i % 4 === 0 ? 0xb7ffff : 0x33caff, 0.55).fillRect(x0, y, w, 1)
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = 246 + ((i * 19 + phase) % 49)
      const y = 218 + ((i * 31 + phase) % 18)
      g.fillStyle(i % 2 ? 0x8feaff : 0x39ccaa, 0.6).fillRect(x, y, 2 + ((i * 3) % 9), 1)
    }
    for (let i = 0; i < 84; i++) {
      const x = (i * 117 + phase) % 950,
        y = 353 + ((i * 19) % 48)
      g.fillStyle(0x74fff4, 0.45).fillRect(x, y, 3 + (i % 6), 1)
    }
    for (const [x, y] of [
      [271, 315],
      [55, 266],
      [453, 277],
      [490, 316],
      [601, 223],
      [565, 339],
      [903, 292],
    ]) {
      const f = (phase + x) % 16
      g.fillStyle(0x8be5cd, 1 - f / 16)
        .fillRect(x - 2 - f, y, 5 + f, 1)
        .fillRect(x + 5, y - 3, 3 + f, 1)
      if (f < 7) g.fillRect(x + 1, y - f, 1, 2)
    }
  }
}
