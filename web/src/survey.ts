import type { Client } from './protocol/client'
import type { SyncedEntity } from './protocol/EntityManager'
import { SyncedCourier } from './protocol/CourierSynced'
import { SyncedSluice } from './protocol/SluiceSynced'
import { SyncedSorter } from './protocol/SorterSynced'
import { SyncedParcelCart } from './protocol/ParcelCartSynced'
import { SyncedCrate } from './protocol/CrateSynced'
import { tile } from './views'

export const el = (id: string) => document.getElementById(id)!
export function write(id: string, value: string) {
  const node = el(id)
  if (node.textContent !== value) node.textContent = value
}
function label(e: SyncedEntity) {
  if (e instanceof SyncedCrate) return 'Mail crate'
  if (e instanceof SyncedCourier) return e.self ? 'You' : 'Courier'
  if (e instanceof SyncedSorter) return e.blue ? 'Blue sorter' : 'Brass sorter'
  return e instanceof SyncedSluice ? 'Sluice' : 'D-07'
}
export function local(client: Client) {
  for (const e of client.entities.getAll().values()) if (e instanceof SyncedCourier && e.self) return e
}
export function sluice(client: Client) {
  for (const e of client.entities.getAll().values()) if (e instanceof SyncedSluice) return e
}
function gateState(e: SyncedSluice) {
  const state =
    e.motion === 0 ? (e.aperture === 1 ? 'Open' : 'Closed') : e.motion > 0 ? 'Opening' : 'Closing'
  return state + ' · ' + Math.round(e.aperture * 100) + '%  #' + e.cycle
}

// Names are retained only for reporting a removal. The markers and count always
// come from the generated manager, independently of camera culling.
export function survey(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap) {
  const client = scene.golem.client,
    entities = client.entities
  const names = new Map<number, string>()
  let lastGate = '',
    effects = 0
  const remember = (e: SyncedEntity) => {
    if (e instanceof SyncedSluice) lastGate = gateState(e)
  }
  const enter = (e: SyncedEntity) => {
    names.set(e.entityId, label(e))
    write('change', '+ Entered · ' + label(e) + ' #' + e.entityId)
    remember(e)
  }
  const cleanups = [
    entities.onSpawn(enter),
    entities.onUpdate(remember),
    entities.onRemove((id) => {
      write('change', '− Exited · ' + names.get(id) + ' #' + id)
      names.delete(id)
    }),
  ]
  for (const e of entities.getAll().values()) {
    names.set(e.entityId, label(e))
    remember(e)
  }
  write('effect', 'None received')
  const foam = (cycle: number) => write('effect', ++effects + ' received · last #' + cycle)
  scene.events.on('foam', foam)
  scene.events.once('shutdown', () => {
    scene.events.off('foam', foam)
    cleanups.forEach((fn) => fn())
  })
  const canvas = el('survey') as HTMLCanvasElement
  const g = canvas.getContext('2d')!
  const scale = canvas.width / (map.width + 20)
  const floor = map.layers[0].data
  return () => {
    if (el('inside').hidden) return
    const world = client.world.vault,
      me = local(client),
      all = entities.getAll()
    const cam = scene.cameras.main
    let crates = 0,
      fastest = 0
    write('count', all.size + ' MEMBERS')
    g.resetTransform()
    g.fillStyle = '#061823'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.translate(10 * scale, 36)
    g.fillStyle = '#0c2431'
    g.fillRect(0, 0, map.width * scale, map.height * scale)
    for (const row of floor)
      for (const t of row) {
        if (t.index === 1 || t.index === 7) continue
        g.fillStyle = t.index === 6 ? '#466167' : '#284653'
        g.fillRect(t.x * scale, t.y * scale, scale, scale)
      }
    const circle = (x: number, y: number, r: number) => {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
    }
    if (me && world) {
      write('entry', '○ Enter ' + world.radius)
      write('exit', '┄ Exit ' + (world.radius + world.margin))
      for (const margin of [0, world.margin]) {
        g.setLineDash(margin ? [9, 7] : [])
        g.lineWidth = 3
        g.strokeStyle = margin ? '#f57558' : '#39ccaa'
        circle(me.posX * scale, me.posY * scale, (world.radius + margin) * scale)
        if (!margin) {
          g.fillStyle = '#39ccaa19'
          g.fill()
        }
        g.stroke()
      }
    }
    g.setLineDash([])
    g.lineWidth = 2
    g.strokeStyle = '#fff1d0'
    g.strokeRect(
      (cam.scrollX / tile) * scale,
      (cam.scrollY / tile) * scale,
      (cam.width / tile) * scale,
      (cam.height / tile) * scale,
    )
    let blue = 'Blue sorter · outside interest',
      cart = 'Outside interest'
    let gate = lastGate ? 'Last · ' + lastGate : 'Outside interest'
    for (const e of all.values()) {
      const x = e.posX * scale,
        y = e.posY * scale
      g.fillStyle = '#fff1d0'
      g.strokeStyle = '#061823'
      g.lineWidth = 3
      if (e instanceof SyncedCrate) {
        crates++
        fastest = Math.max(fastest, Math.hypot(e.vx, e.vy))
        g.save()
        g.translate(x, y)
        g.rotate(e.angle)
        g.fillStyle = '#ffbb88'
        g.fillRect(-4, -3, 8, 6)
        g.lineWidth = 1
        g.strokeRect(-4, -3, 8, 6)
        g.restore()
        continue
      }
      if (e instanceof SyncedSorter) {
        g.fillStyle = e.blue ? '#53bcff' : '#e6a668'
        if (e.blue) {
          const visible = cam.worldView.contains(e.posX * tile, e.posY * tile)
          blue = 'Blue sorter · ' + (visible ? 'in camera' : 'received off camera')
          circle(x, y, 13)
          g.strokeStyle = '#77caff'
          g.stroke()
          g.strokeStyle = '#061823'
        }
      }
      if (e instanceof SyncedParcelCart) {
        g.fillStyle = '#ffb52e'
        cart =
          e.progress === 1
            ? 'East stop'
            : e.progress === 0
              ? 'West stop'
              : Math.round(e.progress * 100) + '% along rail'
      }
      if (e instanceof SyncedSluice) {
        gate = gateState(e)
        g.fillStyle = '#f57558'
      }
      if (e === me) {
        g.fillStyle = '#39ccaa'
        g.beginPath()
        g.moveTo(x, y - 11)
        g.lineTo(x + 10, y)
        g.lineTo(x, y + 11)
        g.lineTo(x - 10, y)
        g.closePath()
      } else circle(x, y, 7)
      g.fill()
      g.stroke()
    }
    write('blue', blue)
    write('gate', gate)
    write('parcel', cart)
    write(
      'crates',
      crates
        ? crates + (fastest < 0.05 ? ' · at rest' : ' · max ' + fastest.toFixed(1) + ' tiles/s')
        : 'Outside interest',
    )
  }
}
