package vault

import (
	"math"
	"slices"
	"testing"

	"github.com/demiurgos-hub/golem-engine/golem"
	"github.com/demiurgos-hub/golem-engine/golem/interest"
	"github.com/demiurgos-hub/golem-engine/golem/registry"
	"golem-sample-phaser/internal/synced"
)

func TestCommandRequiresOwner(t *testing.T) {
	v, p := fixture(t)
	srv, rt := synced.NewServer(golem.ServerConfig{CellSize: CellSize})
	if err := srv.CreateEntity(p.SyncedCourier, 1); err != nil {
		t.Fatal(err)
	}
	rt.Commands.OnOperateWheel(func(_ int64, _ *synced.SyncedCourier, cmd *synced.OperateWheelCommand) {
		v.operate(p, cmd.Station)
	})
	cmd := &synced.OperateWheelCommand{EntityId: p.EntityID(), Station: "west"}
	frame := (&synced.ClientMessage{Payload: &synced.ClientMessage_OperateWheelCommand{OperateWheelCommand: cmd}}).Marshal()
	for _, sender := range []int64{2, 1} {
		if err := rt.Commands.Dispatch(sender, frame); err != nil {
			t.Fatal(err)
		}
		if (v.gate.Motion() == 1) != (sender == 1) {
			t.Fatalf("incorrect authority for session %d", sender)
		}
	}
}

func fixture(t *testing.T) (*lock, *player) {
	t.Helper()
	l, err := load("../../art/vault.tmj")
	if err != nil {
		t.Fatal(err)
	}
	if len(l.data.TileData) > 8192 {
		t.Fatal("keep map compact")
	}
	v := newLock(l)
	q := l.points["spawn"]
	p := &player{SyncedCourier: synced.NewSyncedCourier(q.x, q.y, true, 0, false)}
	v.players[1] = p
	return v, p
}

func TestCollisionAndStaleIntent(t *testing.T) {
	v, p := fixture(t)
	for _, x := range []float32{2, float32(math.NaN()), float32(math.Inf(1))} {
		p.intent(x, 0)
	}
	if p.remaining > 0 {
		t.Fatal("invalid intent accepted")
	}
	p.intent(1, 0)
	for range 20 {
		v.step(.05)
	}
	x, y := p.Position()
	if p.Walking() || x-v.points["spawn"].x > 2.04 {
		t.Fatal("intent did not expire")
	}
	for range 100 {
		p.intent(1, 0)
		v.step(.05)
	}
	x, _ = p.Position()
	if x >= v.points["sluice"].x || p.Walking() {
		t.Fatal("crossed closed sluice")
	}
	p.SetPosition(10, y)
	for range 100 {
		p.intent(0, -1)
		v.step(.05)
	}
	_, y = p.Position()
	if y < 14+foot || y > 14.5 || !v.solid(10, 13) || !v.solid(-1, 17) {
		t.Fatal("escaped deck", y)
	}
}

func TestOperateWheel(t *testing.T) {
	v, p := fixture(t)
	for _, name := range []string{"east", "unknown"} {
		v.operate(p, name)
		if v.gate.Motion() != 0 {
			t.Fatal("invalid station accepted")
		}
	}
	p.SetPosition(45, 16)
	if got := v.operate(p, "east"); got != "Too far away" {
		t.Fatal(got)
	}
	p.SetPosition(13, 16)
	for i := range 6 {
		if got := v.operate(p, "west"); got != "Opening" {
			t.Fatal(got)
		}
		if got := v.operate(p, "west"); got != "Wheel busy" {
			t.Fatal(got)
		}
		hits := 0
		for range 48 {
			if v.step(.05) {
				hits++
			}
		}
		if hits != 1 || v.cart.Progress() != 1 || v.gate.Motion() != 0 {
			t.Fatal("opening", i, hits)
		}
		p.SetPosition(21, 16)
		v.players[2] = &player{SyncedCourier: synced.NewSyncedCourier(17, 16, false, 0, false)}
		if got := v.operate(p, "east"); got != "Crossing occupied" {
			t.Fatal(got)
		}
		delete(v.players, 2)
		if got := v.operate(p, "east"); got != "Closing" {
			t.Fatal(got)
		}
		for range 48 {
			if v.step(.05) {
				hits++
			}
		}
		if hits != 2 || v.cart.Progress() != 0 || v.gate.Aperture() != 0 {
			t.Fatal("closing", i, hits)
		}
		p.SetPosition(13, 16)
	}
}

func TestInterestThresholds(t *testing.T) {
	v, p := fixture(t)
	reg := registry.NewRegistry()
	p.SetEntityID(1)
	v.gate.SetEntityID(2)
	if err := reg.Add(p.SyncedCourier); err != nil {
		t.Fatal(err)
	}
	if err := reg.Add(v.gate); err != nil {
		t.Fatal(err)
	}
	m := interest.NewManager(CellSize)
	r, b := v.data.Radius, v.data.Margin
	m.AssignFOI(1, 1, float64(r), float64(b))
	x, y := v.gate.Position()
	for _, tc := range []struct {
		distance float32
		want     string
	}{
		{r + .1, "absent"}, {r - .1, "enter"}, {r + b - .1, "stay"}, {r + b + .1, "exit"}, {r + .1, "absent"}, {r - .1, "enter"},
	} {
		p.SetPosition(x+tc.distance, y)
		m.UpdateGrid(reg)
		d := m.ComputeDiffs()[1]
		got := "absent"
		for key, ids := range map[string][]int64{"enter": d.Entered, "stay": d.Stayed, "exit": d.Exited} {
			if slices.Contains(ids, 2) {
				got = key
			}
		}
		if got != tc.want {
			t.Fatalf("distance %.2f got %s want %s", tc.distance, got, tc.want)
		}
	}
}
