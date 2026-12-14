package vault

import (
	"math"
	"testing"

	"github.com/demiurgos-hub/golem-engine/golem"
	"github.com/jakecoffman/cp/v2"
	"golem-sample-phaser/internal/synced"
)

func TestCrateCurrent(t *testing.T) {
	v, p := fixture(t)
	srv, _ := synced.NewServer(golem.ServerConfig{CellSize: CellSize})
	b, err := newBasin(srv, v.layout)
	if err != nil {
		t.Fatal(err)
	}
	if len(b.crates) != 4 {
		t.Fatal("expected four floating crates")
	}
	r := v.bounds
	var bumped, wall, spin, bounced bool
	tick := func() {
		const dt = .05
		v.step(dt)
		b.drive(v.gate.Motion(), v.travel)
		b.Step(dt)
		b.ReadBack(func(id int64, x, y float64) {
			e, ok := srv.Get(id)
			if !ok {
				t.Fatalf("unregistered body %d", id)
			}
			e.(*synced.SyncedCrate).SetPosition(float32(x), float32(y))
		})
		for _, c := range b.crates {
			x, y := c.Position()
			a := float64(c.Angle())
			w, h := float64(c.Width()), float64(c.Height())
			dx := (math.Abs(math.Cos(a))*w + math.Abs(math.Sin(a))*h) / 2
			dy := (math.Abs(math.Sin(a))*w + math.Abs(math.Cos(a))*h) / 2
			// Allow two pixels of solver penetration at impact.
			const slack = .125
			if !(float64(x)-dx >= r.x-slack && float64(x)+dx <= r.x+r.w+slack &&
				float64(y)-dy >= r.y-slack && float64(y)+dy <= r.y+r.h+slack) {
				t.Fatalf("crate %d left basin at %.2f %.2f", c.EntityID(), x, y)
			}
			spin = spin || math.Abs(a) > .2
			c.body.EachArbiter(func(arb *cp.Arbiter) {
				a, b := arb.Bodies()
				if arb.TotalImpulse().Length() < .01 {
					return
				}
				if a.UserData == nil || b.UserData == nil {
					wall = true
				} else {
					bumped = true
				}
			})
			if v.gate.Motion() == 1 && c.Vx() < -1 {
				bounced = true
			}
		}
	}
	for range 20 {
		tick()
	}
	for cycle := range 8 {
		v.operate(p, "west")
		direction := float64(v.gate.Motion())
		if direction == 0 {
			t.Fatal("stroke rejected")
		}
		for range 48 {
			tick()
		}
		var centre float64
		for _, c := range b.crates {
			x, _ := c.Position()
			centre += float64(x) / float64(len(b.crates))
		}
		t.Logf("stroke %d centre %.2f", cycle+1, centre)
		if direction*(centre-r.x-r.w/2) < 2 {
			t.Fatal("crates did not follow reversed current")
		}
		// First pair reverses immediately, the next pair starts from rest.
		if cycle%2 == 0 {
			continue
		}
		for range 100 {
			tick()
		}
		for _, c := range b.crates {
			if !c.body.IsSleeping() || c.Vx() != 0 || c.Vy() != 0 {
				t.Fatal("crate did not settle")
			}
		}
	}
	if !bumped || !wall || !spin || !bounced {
		t.Fatalf("crate impact=%t wall impact=%t rotation=%t rebound=%t", bumped, wall, spin, bounced)
	}
}
