import Phaser from 'phaser'
import {
  GOLEM_PLUGIN_KEY,
  GOLEM_PLUGIN_MAPPING,
  GolemPlugin,
  loadTiledWorld,
  type GolemConnectionStatus,
} from 'golem-phaser'
import { connectPlanFromRealtimeConfig, fetchRealtimeConfig } from 'golem-engine'
import { createClient } from './protocol/client'
import type { VaultData } from './protocol/world_pb'
import { views, reflections, tile, type Stations } from './views'
import { survey, local, el, write } from './survey'
import { controls } from './input'
import { basinEffects } from './water'

function status(s: GolemConnectionStatus) {
  const online = s.type === 'connected'
  el('link').classList.toggle('online', online)
  el('retry').hidden = s.type !== 'failed' && s.type !== 'disconnected'
  el('transport').hidden = !online
  if (online) write('transport', s.transport === 'websocket' ? 'WebSocket' : 'WebTransport')
  switch (s.type) {
    case 'connecting':
      write('state', s.attempt > 1 ? 'Reconnecting…' : 'Connecting…')
      break
    case 'reconnecting':
      write('state', 'Reconnecting · attempt ' + s.attempt)
      break
    case 'connected':
      write('state', 'Connected')
      break
    case 'failed':
    case 'disconnected':
      write('state', 'Disconnected')
      break
  }
}
function fail(error: unknown) {
  el('error').hidden = false
  write('error', 'Could not load Sluice Vault · ' + String(error))
}

class Depot extends Phaser.Scene {
  draw?: (time: number) => void
  preload() {
    this.load.on('loaderror', (file: Phaser.Loader.File) => fail(file.key))
    for (const key of ['masonry', 'gallery', 'cart', 'label', 'weight'])
      if (!this.textures.exists(key)) this.load.image(key, '/' + key + '.png')
    const sheets: Record<string, number[]> = {
      courier: [40, 40],
      arch: [145, 97],
      leaves: [82, 63],
      barrier: [18, 72],
      wheel: [29, 35],
      sorter: [30, 26],
      flotsam: [32, 32],
    }
    for (const [key, [frameWidth, frameHeight]] of Object.entries(sheets))
      if (!this.textures.exists(key))
        this.load.spritesheet(key, '/' + key + '.png', { frameWidth, frameHeight })
  }
  create() {
    const plugin = this.golem,
      client = plugin.client
    const retry = () => plugin.connect()
    const leave = () => plugin.disconnect()
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) retry()
    }
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', resume)
    el('retry').addEventListener('click', retry)
    const offStatus = plugin.onStatus(status)
    if (client.connectedTransport) status({ type: 'connected', transport: client.connectedTransport })
    for (const [key, texture, first] of [
      ['walk0', 'courier', 0],
      ['walk4', 'courier', 4],
      ['walk8', 'courier', 8],
      ['walk12', 'courier', 12],
      ['walk16', 'courier', 16],
      ['walk20', 'courier', 20],
      ['cobalt', 'sorter', 4],
      ['brass', 'sorter', 0],
    ] as const) {
      if (!this.anims.exists(key))
        this.anims.create({
          key,
          frameRate: 10,
          repeat: -1,
          frames: this.anims.generateFrameNumbers(texture, { start: first, end: first + 3 }),
        })
    }
    let started = false,
      dead = false
    const start = async (data: VaultData) => {
      if (started) return
      started = true
      const { map } = await loadTiledWorld(this, 'depot', data, {
        tilesets: { masonry: { key: 'masonry' } },
        mode: 'cpu',
      })
      if (dead) return
      const points: Stations = {}
      const objects = map.getObjectLayer('Stations')!.objects
      for (const o of objects) if (o.point) points[o.name] = { x: o.x!, y: o.y! }
      const basin = basinEffects(this, objects.find((o) => o.type === 'Basin')!)
      this.add.image(0, 0, 'gallery').setOrigin(0).setDepth(1)
      const cam = this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      cam.roundPixels = true
      const water = reflections(this),
        hud = survey(this, map),
        prompt = controls(this, points)
      const mount = plugin.mount(this, views(points))
      if (location.search.includes('probe')) {
        Object.assign(window, { probe: { client, scene: this, mount } })
      }
      const follow = (x: number, y: number) => {
        // Initially look ahead to both wheels. Ease back to centre before the bay.
        const lead =
          15 * Phaser.Math.Clamp((43 - x / tile) / 9, 0, 1) +
          45 * Phaser.Math.Clamp((23 - x / tile) / 12, 0, 1)
        // Keep the entire basin above the control strip from either wheel.
        const centreY = Math.max(236, 236 + (y - 268) * 0.68)
        cam.centerOn(Math.round(x + lead), Math.round(centreY))
      }
      follow(points.spawn.x, points.spawn.y)
      this.draw = (time: number) => {
        const me = local(client)
        if (me) {
          const sprite = this.children.getByName('view-' + me.entityId) as Phaser.GameObjects.Sprite
          if (sprite) follow(sprite.x, sprite.y)
        }
        water(time)
        basin(time, !el('inside').hidden && !document.body.classList.contains('hidden'))
        prompt()
        hud()
      }
    }
    const offWorld = client.world.onVaultUpdate((data) => start(data).catch(fail))
    if (client.world.vault) start(client.world.vault).catch(fail)
    this.events.once('shutdown', () => {
      dead = true
      this.draw = undefined
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', resume)
      offWorld()
      offStatus()
      el('retry').removeEventListener('click', retry)
    })
  }
  update(time: number) {
    this.draw?.(time)
  }
}

new Phaser.Game({
  parent: 'game',
  type: Phaser.CANVAS,
  width: 464,
  height: 261,
  backgroundColor: '#102832',
  scene: [Depot],
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  banner: false,
  plugins: {
    global: [
      {
        key: GOLEM_PLUGIN_KEY,
        plugin: GolemPlugin,
        mapping: GOLEM_PLUGIN_MAPPING,
        start: true,
        data: {
          createClient,
          connectionOptions: async () =>
            connectPlanFromRealtimeConfig(await fetchRealtimeConfig('/api/realtime-config')),
          maxReconnectAttempts: 5,
          reconnectBaseDelay: 700,
        },
      },
    ],
  },
})
