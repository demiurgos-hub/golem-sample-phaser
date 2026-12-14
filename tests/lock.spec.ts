import { test, expect, type Page } from '@playwright/test'
import { spawn, execFileSync, type ChildProcess } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { createSocket } from 'node:dgram'
import { randomInt } from 'node:crypto'
import { once } from 'node:events'
import type Phaser from 'phaser'
import type { EntityViewMount } from 'golem-phaser'
import type { Client } from '../web/src/protocol/client'

type Probe = { client: Client; scene: Phaser.Scene; mount: EntityViewMount<Client> }
declare global {
  interface Window {
    probe: Probe
    previous: Probe
    splashes: number[]
    blueEntry?: number
  }
}

const binary = '.tmp/lock-test' + (process.platform === 'win32' ? '.exe' : '')
let server: ChildProcess, addr: string, url: string
async function start() {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GOLEM_')))
  const env = { ...clean, GOLEM_ADDR: addr, GOLEM_HTTP_ADDR: addr, GOWORK: 'off' }
  server = spawn(binary, [], { env, windowsHide: true, stdio: 'inherit' })
  await expect
    .poll(async () =>
      fetch(url + 'api/realtime-config')
        .then((r) => r.status)
        .catch(() => 0),
    )
    .toBe(200)
}
async function stop() {
  if (!server || server.exitCode !== null || server.signalCode) return
  const exit = once(server, 'exit')
  server.kill('SIGKILL')
  await exit
}
// A free TCP port may be reserved for UDP on Windows. Check both listeners.
async function availableAddress() {
  for (let n = 0; n < 20; n++) {
    const port = randomInt(18000, 32000)
    const tcp = createServer(),
      udp = createSocket('udp4')
    try {
      tcp.listen(port, '127.0.0.1')
      await once(tcp, 'listening')
      udp.bind(port, '127.0.0.1')
      await once(udp, 'listening')
      return '127.0.0.1:' + port
    } catch (error) {
      if (!['EADDRINUSE', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error
    } finally {
      tcp.close()
      udp.close()
    }
  }
  throw Error('No common TCP and UDP port available')
}
test.beforeEach(async () => {
  mkdirSync('.tmp', { recursive: true })
  execFileSync('go', ['build', '-o', binary, './cmd/server'], { env: { ...process.env, GOWORK: 'off' } })
  addr = await availableAddress()
  url = 'http://' + addr + '/'
  await start()
})
test.afterEach(stop)

async function observe(page: Page) {
  await page.waitForFunction(
    () =>
      window.probe?.mount.isMounted &&
      [...window.probe.client.entities.getAll().values()].some((e) => 'self' in e && e.self),
  )
  await page.evaluate(() => {
    const { client, scene } = window.probe
    window.splashes = []
    client.events.onSplash((_, event) => window.splashes.push(event.cycle))
    client.entities.onSpawn((e) => {
      if ('blue' in e && e.blue) window.blueEntry = e.posX * 16 - scene.cameras.main.worldView.right
    })
  })
}
async function state(page: Page) {
  return page.evaluate(() => {
    const { client, scene } = window.probe
    const manager = client.entities
    const all = [...manager.getAll().values()]
    const me = all.find((e) => 'self' in e && e.self)
    const gate = all.find((e) => 'aperture' in e)
    const cart = all.find((e) => 'progress' in e)
    const blue = all.find((e) => 'blue' in e && e.blue)
    const crates = all
      .filter((e) => 'vx' in e)
      .map((e) => ({
        id: e.entityId,
        x: e.posX,
        y: e.posY,
        angle: e.angle,
        vx: e.vx,
        vy: e.vy,
        frame: (scene.children.getByName('view-' + e.entityId) as Phaser.GameObjects.Sprite | null)
          ?.frame.name,
      }))
      .sort((a, b) => a.id - b.id)
    const views = scene.children.list
      .filter((o) => o.name.startsWith('view-'))
      .map((o) => o.name)
      .sort()
    return {
      ids: all.map((e) => 'view-' + e.entityId).sort(),
      views,
      self: me?.entityId,
      x: me?.posX,
      owners: all.filter((e) => 'self' in e && e.self).length,
      couriers: all.filter((e) => 'self' in e).length,
      blue: blue?.entityId,
      gate: gate?.entityId,
      aperture: gate?.aperture,
      motion: gate?.motion,
      cycle: gate?.cycle,
      cart: cart?.progress,
      cartX: cart?.posX,
      crates,
      effects: window.splashes,
      transport: client.connectedTransport,
    }
  })
}
async function checkViews(page: Page, count: number) {
  await expect
    .poll(
      async () => {
        const s = await state(page)
        return (
          s.couriers === count && s.owners === 1 && JSON.stringify(s.views) === JSON.stringify(s.ids)
        )
      },
      { timeout: 10000 },
    )
    .toBe(true)
}
async function walk(page: Page, to: number) {
  const right = (await state(page)).x! < to
  const key = right ? 'd' : 'ArrowLeft'
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(
      ({ to, right }) => {
        const me = [...window.probe.client.entities.getAll().values()].find((e) => 'self' in e && e.self)
        return me && (right ? me.posX >= to : me.posX <= to)
      },
      { to, right },
      { timeout: 11000 },
    )
  } finally {
    await page.keyboard.up(key)
  }
  await page.waitForFunction(() =>
    [...window.probe.client.entities.getAll().values()].some((e) => 'self' in e && e.self && !e.walking),
  )
}
async function settled(page: Page, cycle: number) {
  const end = cycle % 2
  await expect.poll(() => state(page)).toMatchObject({ cycle, motion: 0, aperture: end, cart: end })
}
async function flowing(page: Page, direction: 1 | -1) {
  await expect
    .poll(
      async () =>
        (await state(page)).crates.some((c) => direction * c.vx > 2 && Math.abs(c.angle) > 0.02),
      { intervals: [50, 100, 150] },
    )
    .toBe(true)
}
async function resting(page: Page) {
  await expect
    .poll(async () => (await state(page)).crates.filter((c) => c.vx === 0 && c.vy === 0))
    .toHaveLength(4)
  const crates = (await state(page)).crates
  for (const c of crates) expect(Number(c.frame)).toBe((64 + Math.round((c.angle * 32) / Math.PI)) % 64)
  return crates
}
test('interest, shared physics, re-entry, scene backfill and reconnect', async ({ browser }) => {
  const a = await browser.newPage()
  const b = await browser.newPage()
  const errors: string[] = []
  for (const p of [a, b]) p.on('pageerror', (err) => errors.push(err.message))
  // Model an unsupported browser. The official connection plan selects the fallback.
  await b.addInitScript(() => Object.defineProperty(window, 'WebTransport', { value: undefined }))
  let plans = 0
  b.on('request', (r) => {
    if (r.url().endsWith('/api/realtime-config')) plans++
  })
  try {
    await a.goto(url + '?probe')
    await observe(a)
    await expect(a.locator('#action')).toHaveText('EOpen sluice')
    await b.goto(url + '?probe')
    await observe(b)
    await checkViews(a, 2)
    await checkViews(b, 2)
    const initial = await state(a)
    console.log('Transports', initial.transport, (await state(b)).transport)
    expect((await state(b)).transport).toBe('websocket')
    expect(initial.self).not.toEqual((await state(b)).self)
    expect(initial.blue).toBeUndefined()
    expect(await resting(b)).toEqual(await resting(a))
    await b.keyboard.press('i')
    await expect(b.locator('#crates')).toHaveText('4 · at rest')
    await b.keyboard.press('e')
    await Promise.all([flowing(a, 1), flowing(b, 1)])
    await expect(b.locator('#crates')).toContainText('4 · max')
    await settled(a, 1)
    await settled(b, 1)
    for (const p of [a, b]) expect((await state(p)).effects).toEqual([1])
    await walk(b, 17)
    await a.keyboard.press('i')
    await a.keyboard.press('e')
    await expect(a.locator('#decision')).toContainText('Crossing occupied')
    await a.keyboard.press('i')
    await walk(b, 46)
    const far = await state(b)
    expect(far.gate).toBeUndefined()
    expect(far.cart).toBeUndefined()
    expect(far.crates).toEqual([])
    await expect(b.locator('#crates')).toHaveText('Outside interest')
    const firstStroke = await resting(a)
    expect(firstStroke.every((c) => c.x > 17)).toBe(true)
    expect(far.blue).toBeDefined()
    expect(await b.evaluate(() => window.blueEntry)).toBeGreaterThan(0)
    expect((await state(a)).gate).toBe(initial.gate)
    await checkViews(b, 1)
    await checkViews(a, 1)
    await expect(b.locator('#gate')).toContainText('Last · Open')
    console.log('Far bay, B', far.ids, 'A', (await state(a)).ids)
    for (const cycle of [2, 3]) {
      await a.keyboard.press('e')
      await flowing(a, cycle === 2 ? -1 : 1)
      await settled(a, cycle)
    }
    await walk(b, 21.5)
    await settled(b, 3)
    const returned = await resting(b)
    expect(returned).toEqual(await resting(a))
    expect(returned).not.toEqual(firstStroke)
    const back = await state(b)
    expect(back.blue).toBeUndefined()
    expect(back.gate).toBe(initial.gate)
    expect(back.cartX).toBeCloseTo(21.9)
    expect(back.effects).toEqual([1])
    await expect(b.locator('#blue')).toContainText('outside interest')
    await checkViews(b, 2)
    console.log('Re-entry', back)
    // Tear down the real Phaser scene without cycling the network session.
    await b.evaluate(() => {
      window.previous = window.probe
      window.probe.scene.scene.restart()
    })
    await b.waitForFunction(() => !window.previous.mount.isMounted && window.probe.mount.isMounted)
    expect(await b.evaluate(() => window.previous.client === window.probe.client)).toBe(true)
    await checkViews(b, 2)
    expect((await state(b)).self).toBe(back.self)
    expect(await resting(b)).toEqual(returned)
    await b.keyboard.press('e')
    await Promise.all([flowing(a, -1), flowing(b, -1)])
    await settled(a, 4)
    await settled(b, 4)
    await expect(b.locator('#effect')).toHaveText('1 received · last #4')
    expect((await state(b)).effects).toEqual([1, 4])
    expect((await state(a)).effects).toEqual([1, 2, 3, 4])
    await a.keyboard.press('e')
    await settled(a, 5)
    await b.reload()
    await observe(b)
    await settled(b, 5)
    await checkViews(a, 2)
    await checkViews(b, 2)
    expect((await state(b)).effects).toEqual([])
    expect((await state(b)).self).not.toBe(back.self)
    const reloaded = await resting(b)
    expect(reloaded).toEqual(await resting(a))
    await b.keyboard.down('d')
    await b.waitForFunction(() =>
      [...window.probe.client.entities.getAll().values()].some(
        (e) => 'self' in e && e.self && e.walking,
      ),
    )
    await b.evaluate(() => window.dispatchEvent(new Event('blur')))
    await b.waitForFunction(() =>
      [...window.probe.client.entities.getAll().values()].some(
        (e) => 'self' in e && e.self && !e.walking,
      ),
    )
    const stopped = await state(b)
    await b.waitForTimeout(500)
    expect((await state(b)).x).toBe(stopped.x)
    await b.keyboard.up('d')
    await b.keyboard.press('h')
    await expect(b.locator('header')).toBeHidden()
    await b.evaluate(() => window.probe.scene.golem.disconnect())
    await expect(b.locator('#retry')).toBeVisible()
    await checkViews(a, 1)
    expect((await state(b)).views).toEqual([])
    await b.locator('#retry').click()
    await checkViews(b, 2)
    await settled(b, 5)
    expect(await resting(b)).toEqual(reloaded)
    await a.reload()
    await observe(a)
    await settled(a, 5)
    await checkViews(b, 2)
    await checkViews(a, 2)
    expect((await state(a)).effects).toEqual([])
    await a.close()
    await checkViews(b, 1)
    await stop()
    await expect(b.locator('#state')).toContainText('Reconnecting')
    await start()
    await checkViews(b, 1)
    await settled(b, 0)
    expect(await resting(b)).toEqual(initial.crates)
    expect(plans).toBeGreaterThanOrEqual(4)
    console.log('Fresh plans fetched by B', plans)
    expect(errors).toEqual([])
  } finally {
    await a.close()
    await b.close()
  }
})

test('opening shot with survey closed', async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto(url + '?probe')
  await observe(page)
  await expect(page.locator('#inside')).toBeHidden()
  await page.keyboard.press('e')
  await page.waitForFunction(() =>
    [...window.probe.client.entities.getAll().values()].some(
      (e) => 'progress' in e && e.progress >= 0.28 && e.progress < 0.72,
    ),
  )
  const path = process.env.CAPTURE === '1' ? 'docs/showcase.png' : info.outputPath('showcase.png')
  await page.screenshot({ path })
  expect((await state(page)).motion).toBe(1)
  await settled(page, 1)
  expect((await state(page)).effects).toEqual([1])
})
