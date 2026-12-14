package vault

import (
	"log"
	"math"

	"github.com/demiurgos-hub/golem-engine/golem"
	"golem-sample-phaser/internal/synced"
)

const CellSize = 28
const travelSeconds = 2.4
const speed = 5.8

type player struct {
	*synced.SyncedCourier
	session             *golem.Session
	silent              float64
	dx, dy              float32
	remaining, cooldown float64
	moves, actions      int
}
type beetle struct {
	*synced.SyncedSorter
	home point
}
type lock struct {
	*layout
	gate            *synced.SyncedSluice
	cart            *synced.SyncedParcelCart
	players         map[int64]*player
	beetles         []beetle
	elapsed, travel float64
}

func newLock(l *layout) *lock {
	p, q := l.points["sluice"], l.points["origin"]
	v := &lock{
		layout:  l,
		gate:    synced.NewSyncedSluice(p.x, p.y, 0, 0, 0),
		cart:    synced.NewSyncedParcelCart(q.x, q.y, 0),
		players: make(map[int64]*player),
	}
	for _, name := range []string{"brass1", "brass2", "brass3", "blue"} {
		h := l.points[name]
		v.beetles = append(v.beetles, beetle{synced.NewSyncedSorter(h.x, h.y, name == "blue"), h})
	}
	return v
}

// Start runs once in AfterRestore. Lifecycle and command callbacks run on Golem's tick.
func Start(rt *synced.Runtime, path string) error {
	l, err := load(path)
	if err != nil {
		return err
	}
	v := newLock(l)
	s := rt.Server
	s.World.Set(l.data)
	for _, e := range []golem.Entity{v.gate, v.cart} {
		if err := s.CreateEntity(e); err != nil {
			return err
		}
	}
	for _, b := range v.beetles {
		if err := s.CreateEntity(b.SyncedSorter); err != nil {
			return err
		}
	}
	water, err := newBasin(s, l)
	if err != nil {
		return err
	}
	s.SetCollisionBackend(water)
	s.OnConnect(func(sess *golem.Session) {
		p := v.points["spawn"]
		// Leave the first courier readable when a second tab opens.
		for _, other := range v.players {
			x, y := other.Position()
			if math.Hypot(float64(x-p.x), float64(y-p.y)) < 1.3 {
				p.x += 1.55
				p.y += .45
				break
			}
		}
		avatar := synced.NewSyncedCourier(p.x, p.y, true, 0, false)
		if err := s.SpawnAvatar(sess, avatar, golem.AvatarOptions{FOIRadius: float64(l.data.Radius), FOIMargin: float64(l.data.Margin)}); err != nil {
			log.Print(err)
			sess.Close()
			return
		}
		v.players[sess.ID] = &player{SyncedCourier: avatar, session: sess}
	})
	s.OnDisconnect(func(sess *golem.Session) { delete(v.players, sess.ID) }) // SpawnAvatar owns registry and FOI cleanup
	rt.Commands.OnMove(func(id int64, c *synced.SyncedCourier, cmd *synced.MoveCommand) {
		if p := v.players[id]; p != nil && p.SyncedCourier == c {
			p.intent(cmd.Dx, cmd.Dy)
		}
	})
	rt.Commands.OnOperateWheel(func(id int64, c *synced.SyncedCourier, cmd *synced.OperateWheelCommand) {
		p := v.players[id]
		if p == nil || p.SyncedCourier != c || p.actions >= 2 {
			return
		}
		p.actions++
		result := v.operate(p, cmd.Station)
		if err := rt.Events.SendDecision(id, v.gate.Cycle(), result); err != nil {
			log.Print(err)
		}
	})
	rt.Commands.BindAllHandlers(nil)
	s.OnTick(func(dt float64, _ *golem.Server) {
		splash := v.step(dt)
		water.drive(v.gate.Motion(), v.travel)
		if splash {
			if err := rt.Events.BroadcastSplash(v.gate.EntityID(), v.gate.Cycle()); err != nil {
				log.Print(err)
			}
		}
	})
	return nil
}

// The generated router already enforces ownership of the command's Courier.
// The separately supplied wheel still needs server-side validation.
func (v *lock) operate(p *player, station string) string {
	if station != "west" && station != "east" {
		return "Unknown station"
	}
	x, y := p.Position()
	axle := v.points["sluice"].x
	if (station == "west") != (x < axle) {
		return "Wrong side"
	}
	wheel := v.points[station]
	if math.Hypot(float64(x-wheel.x), float64(y-wheel.y)) > 3 {
		return "Too far away"
	}
	if v.gate.Motion() != 0 || p.cooldown > 0 {
		return "Wheel busy"
	}
	direction := int32(1)
	if v.gate.Aperture() == 1 {
		for _, other := range v.players {
			ox, _ := other.Position()
			if math.Abs(float64(ox-axle)) <= 2+foot {
				return "Crossing occupied"
			}
		}
		direction = -1
	}
	p.cooldown = .35
	v.gate.SetCycle(v.gate.Cycle() + 1)
	v.gate.SetMotion(direction)
	if direction > 0 {
		return "Opening"
	}
	return "Closing"
}

func (p *player) intent(dx, dy float32) {
	if !(dx >= -1 && dx <= 1 && dy >= -1 && dy <= 1) {
		return
	} // also excludes NaN and infinities
	p.silent = 0
	if dx == 0 && dy == 0 {
		p.dx, p.dy, p.remaining = 0, 0, 0
		return
	}
	if p.moves >= 4 {
		return
	}
	p.moves++
	scale := float32(max(1, math.Hypot(float64(dx), float64(dy))))
	p.dx, p.dy, p.remaining = dx/scale, dy/scale, .35
}

func (v *lock) walk(p *player, dt float64) {
	// A browser can terminate the transport worker before its close frame
	// reaches us. Bound orphan lifetime even in an otherwise quiet room.
	p.silent += dt
	if p.silent > 6 && p.session != nil {
		p.session.RequestCloseWithReason("courier input expired")
		p.session = nil
	}
	p.moves, p.actions = 0, 0
	p.cooldown -= dt
	x, y := p.Position()
	if p.remaining <= 0 {
		p.SetWalking(false)
		return
	}
	// Substeps keep a low tick-rate override from tunnelling through the barrier.
	distance := min(dt, p.remaining) * speed
	p.remaining -= dt
	open := v.gate.Motion() == 0 && v.gate.Aperture() == 1
	ox, oy := x, y
	for distance > 0 {
		step := float32(min(.15, distance))
		if nx := x + p.dx*step; v.walkable(nx, y, open) {
			x = nx
		}
		if ny := y + p.dy*step; v.walkable(x, ny, open) {
			y = ny
		}
		distance -= .15
	}
	p.SetWalking(x != ox || y != oy)
	if p.dx > 0 {
		p.SetFacing(1)
	} else if p.dx < 0 {
		p.SetFacing(-1)
	} else if p.dy < 0 {
		p.SetFacing(2)
	} else {
		p.SetFacing(0)
	}
	p.SetPosition(x, y)
}

func smooth(x float64) float32 {
	x = max(0, min(1, x))
	return float32(x * x * (3 - 2*x))
}

// step returns true exactly when the leaves break the waterline in either direction.
// Both poses are absolute, so a client entering mid-stroke needs no event history.
func (v *lock) step(dt float64) bool {
	v.elapsed += dt
	for _, p := range v.players {
		v.walk(p, dt)
	}
	for i, b := range v.beetles {
		t := v.elapsed*.87 + float64(i)*2.4
		x, y := b.home.x+1.6*float32(math.Sin(t)), b.home.y+.8*float32(math.Sin(2*t))
		if v.walkable(x, y, true) {
			b.SetPosition(x, y)
		}
	}
	motion := v.gate.Motion()
	if motion == 0 {
		return false
	}
	old := v.travel
	v.travel = max(0, min(1, v.travel+float64(motion)*dt/travelSeconds))
	if v.travel < 1e-8 {
		v.travel = 0
	}
	if v.travel > 1-1e-8 {
		v.travel = 1
	}
	v.gate.SetAperture(smooth(v.travel / .96))
	progress := smooth((v.travel - .25) / .75)
	v.cart.SetProgress(progress)
	a, b := v.points["origin"], v.points["destination"]
	v.cart.SetPosition(a.x+(b.x-a.x)*progress, a.y+(b.y-a.y)*progress)
	if v.travel == 0 || v.travel == 1 {
		v.gate.SetMotion(0)
	}
	return (old < .41) != (v.travel < .41)
}
