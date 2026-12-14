package vault

import (
	"fmt"
	"math"

	"github.com/demiurgos-hub/golem-engine/golem"
	collisioncp "github.com/demiurgos-hub/golem-engine/golem/collision/cp"
	"github.com/jakecoffman/cp/v2"
	"golem-sample-phaser/internal/synced"
)

type floatingCrate struct {
	*synced.SyncedCrate
	body *cp.Body
}

// Golem calls Step once per game tick, then its normal ReadBack writes
// the centres into the generated entities before interest and replication.
type basin struct {
	*collisioncp.CpBackend
	crates  []floatingCrate
	current float64
}

func newBasin(s *golem.Server, l *layout) (*basin, error) {
	b := &basin{CpBackend: collisioncp.New()}
	space := b.Space()
	space.SetDamping(.16) // fraction of velocity remaining after one second
	space.SetCollisionSlop(.012)
	space.IdleSpeedThreshold = .1
	space.SleepTimeThreshold = .25

	// Thick static quay walls have no entity IDs and never replicate.
	r := l.bounds
	x, y, right, bottom := r.x, r.y, r.x+r.w, r.y+r.h
	for _, bb := range []cp.BB{
		cp.NewBB(x-1, y-1, x, bottom+1), cp.NewBB(right, y-1, right+1, bottom+1),
		cp.NewBB(x, y-1, right, y), cp.NewBB(x, bottom, right, bottom+1),
	} {
		wall := cp.NewBox2(space.StaticBody, bb, 0)
		wall.SetElasticity(.9)
		wall.SetFriction(.4)
		space.AddShape(wall)
	}

	for i, box := range l.boxes {
		cx, cy := box.x+box.w/2, box.y+box.h/2
		e := synced.NewSyncedCrate(float32(cx), float32(cy), 0, 0, 0, float32(box.w), float32(box.h))
		if err := s.CreateEntity(e); err != nil {
			return nil, err
		}
		mass := .88 + .09*float64(i)
		b.AddDynamic(e.EntityID(), golem.CollisionAABB{W: box.w, H: box.h}, 1, 1, false,
			mass, cp.MomentForBox(mass, box.w, box.h), cx, cy)
		// The adapter associates each Chipmunk body with its Golem entity ID.
		var body *cp.Body
		space.EachBody(func(p *cp.Body) {
			if p.UserData == e.EntityID() {
				body = p
			}
		})
		if body == nil {
			return nil, fmt.Errorf("missing crate body %d", e.EntityID())
		}
		body.EachShape(func(shape *cp.Shape) {
			shape.SetElasticity(.84)
			shape.SetFriction(.48)
		})
		b.crates = append(b.crates, floatingCrate{e, body})
	}
	return b, nil
}

// A brief surge, then free drift. A new stroke can reverse moving bodies.
func (b *basin) drive(direction int32, travel float64) {
	if direction < 0 {
		travel = 1 - travel
	}
	b.current = 0
	if direction != 0 && travel < .76 {
		b.current = float64(direction) * 24 * math.Sin(math.Pi*travel/.76)
	}
}

func (b *basin) Step(dt float64) []golem.CollisionContact {
	// Split the tick into short intervals so a corner can't skip a neighbour.
	n := max(1, int(math.Ceil(dt*120)))
	h := dt / float64(n)
	var contacts []golem.CollisionContact
	for i := range n {
		if b.current != 0 {
			for _, crate := range b.crates {
				body := crate.body
				p := body.Position()
				// Cross-currents at the sluice push slightly off centre.
				eddy := math.Sin(p.X*1.35 + p.Y*.65)
				force := cp.Vector{X: b.current, Y: b.current * .35 * eddy}
				body.ApplyForceAtWorldPoint(force, cp.Vector{X: p.X, Y: p.Y + .09*eddy})
			}
		}
		if i+1 < n {
			b.Space().Step(h)
		} else {
			contacts = b.CpBackend.Step(h)
		}
	}
	for _, c := range b.crates {
		velocity := c.body.Velocity()
		if c.body.IsSleeping() {
			velocity = cp.Vector{}
		}
		c.SetAngle(float32(math.Remainder(c.body.Angle(), 2*math.Pi)))
		c.SetVx(float32(velocity.X))
		c.SetVy(float32(velocity.Y))
	}
	return contacts
}
