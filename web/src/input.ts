import { sendMoveOrdered, sendOperateWheelOrdered } from './protocol/client'
import { local, sluice, el, write } from './survey'
import { tile, unlockSound, type Stations } from './views'

export function controls(scene: Phaser.Scene, points: Stations) {
  const client = scene.golem.client,
    held = new Set<string>()
  const action = el('action'),
    verb = action.querySelector('strong')!
  let pending = false,
    message = '',
    until = 0
  function nearby() {
    const me = local(client),
      gate = sluice(client)
    if (!me || !gate) return
    const station = me.posX < gate.posX ? 'west' : 'east'
    const p = points[station]
    if (Math.hypot(me.posX - p.x / tile, me.posY - p.y / tile) <= 3) return { me, gate, station, p }
  }
  const send = () => {
    const me = local(client)
    if (!client.connected || !me) return
    const down = (key: string, arrow: string) => Number(held.has(key) || held.has(arrow))
    sendMoveOrdered(
      client,
      me.entityId,
      down('d', 'arrowright') - down('a', 'arrowleft'),
      down('s', 'arrowdown') - down('w', 'arrowup'),
    )
  }
  const reset = () => {
    held.clear()
    send()
  }
  const moveKeys = ['a', 'd', 'w', 's', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
  function key(e: KeyboardEvent) {
    const k = e.key.toLowerCase()
    if (e.type === 'keydown' && (e.altKey || e.ctrlKey || e.metaKey || e.repeat)) return
    if (e.type === 'keydown') unlockSound()
    if (moveKeys.includes(k)) {
      e.preventDefault()
      if (e.type === 'keydown') held.add(k)
      else held.delete(k)
      send()
      return
    }
    if (e.type !== 'keydown') return
    if (k === 'h') document.body.classList.toggle('hidden')
    if (k === 'i') el('inside').hidden = !el('inside').hidden
    if (k !== 'e' || pending || !client.connected) return
    const target = nearby()
    if (!target || target.gate.motion) return
    pending = true
    write('input', 'OperateWheel · ' + target.station)
    write('decision', 'Pending…')
    sendOperateWheelOrdered(client, target.me.entityId, target.station)
  }
  const offDecision = client.events.onDecision((e) => {
    pending = false
    write('decision', e.result + ' #' + e.cycle)
    if (!['Opening', 'Closing'].includes(e.result)) {
      message = e.result
      until = performance.now() + 1400
    }
  })
  const offStatus = scene.golem.onStatus((s) => {
    if (s.type === 'connected') {
      write('input', 'E at either wheel')
      write('decision', '—')
      until = 0
    }
    if (s.type !== 'connected') {
      held.clear()
      if (pending) write('decision', 'Connection lost')
      pending = false
    }
  })
  // Renew neutral intent once a second too. A lost tab cannot leave an avatar
  // on the crossing until the underlying transport times out.
  let last = 0
  const refresh = window.setInterval(() => {
    if (held.size || performance.now() - last >= 1000) {
      send()
      last = performance.now()
    }
  }, 100)
  const visibility = () => {
    if (document.hidden) reset()
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', visibility)
  scene.events.once('shutdown', () => {
    reset()
    window.clearInterval(refresh)
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', key)
    window.removeEventListener('blur', reset)
    document.removeEventListener('visibilitychange', visibility)
    offDecision()
    offStatus()
    action.hidden = true
  })
  return () => {
    const target = nearby()
    action.hidden = !target
    if (!target) return
    const { p, gate } = target,
      cam = scene.cameras.main
    const moving = gate.motion !== 0
    const error = performance.now() < until
    action.classList.toggle('busy', moving || pending || error)
    const text = error
      ? message
      : pending
        ? 'Requested…'
        : moving
          ? gate.motion > 0
            ? 'Opening sluice…'
            : 'Closing sluice…'
          : gate.aperture === 1
            ? 'Close sluice'
            : 'Open sluice'
    if (verb.textContent !== text) verb.textContent = text
    action.style.left = ((p.x - cam.scrollX) / cam.width) * 100 + '%'
    action.style.top = Math.min(81, ((p.y + 36 - cam.scrollY) / cam.height) * 100) + '%'
  }
}
