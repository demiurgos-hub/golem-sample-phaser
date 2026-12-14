// Package vault simulates the lock in tiles. Couriers use their feet and crates use their centres.
package vault

import (
	"encoding/json"
	"fmt"
	"math"

	"github.com/demiurgos-hub/golem-engine/golem/tiled"
	"golem-sample-phaser/internal/synced"
)

type point struct{ x, y float32 }
type rect struct{ x, y, w, h float64 }
type layout struct {
	data   *synced.VaultData
	floor  *tiled.Layer
	walls  map[int]bool
	points map[string]point
	bounds rect
	boxes  []rect
}

func load(path string) (*layout, error) {
	data, err := synced.LoadVaultData(path)
	if err != nil {
		return nil, err
	}
	m, err := tiled.Parse(data.TileData)
	if err != nil {
		return nil, err
	}
	l := &layout{data: data, floor: m.LayerByName("Vault"), walls: map[int]bool{0: true}, points: make(map[string]point)}
	stations := m.LayerByName("Stations")
	if l.floor == nil || stations == nil || m.TileWidth <= 0 || m.TileHeight != m.TileWidth ||
		l.floor.Width*l.floor.Height != len(l.floor.Data) || data.Radius <= 0 || data.Margin < 0 {
		return nil, fmt.Errorf("invalid vault layers, scale or interest distances")
	}
	// The engine's Tiled reader exposes the tileset header but not per-tile flags.
	var extra struct {
		Tilesets []struct {
			FirstGID int
			Tiles    []struct {
				ID         int
				Properties []tiled.Property
			}
		}
	}
	if err = json.Unmarshal(data.TileData, &extra); err != nil {
		return nil, err
	}
	for _, set := range extra.Tilesets {
		for _, tile := range set.Tiles {
			for _, p := range tile.Properties {
				if p.Name == "wall" && p.BoolValue() {
					l.walls[set.FirstGID+tile.ID] = true
				}
			}
		}
	}
	for _, o := range stations.Objects {
		unit := float64(m.TileWidth)
		r := rect{o.X / unit, o.Y / unit, o.Width / unit, o.Height / unit}
		switch o.Type {
		case "Basin":
			l.bounds = r
		case "Crate":
			l.boxes = append(l.boxes, r)
		default:
			l.points[o.Name] = point{float32(r.x), float32(r.y)}
		}
	}
	b := l.bounds
	if b.w <= 0 || b.h <= 0 || len(l.boxes) == 0 {
		return nil, fmt.Errorf("missing crate basin or crates")
	}
	for _, r := range l.boxes {
		if r.w <= 0 || r.h <= 0 || r.x < b.x || r.y < b.y || r.x+r.w > b.x+b.w || r.y+r.h > b.y+b.h {
			return nil, fmt.Errorf("invalid crate in basin: %+v", r)
		}
	}
	for _, name := range []string{"spawn", "west", "east", "sluice", "origin", "destination", "brass1", "brass2", "brass3", "blue"} {
		if _, ok := l.points[name]; !ok {
			return nil, fmt.Errorf("missing station %q", name)
		}
	}
	return l, nil
}

func (l *layout) solid(x, y float32) bool {
	if !(x >= 0 && y >= 0 && x < float32(l.floor.Width) && y < float32(l.floor.Height)) {
		return true
	}
	return l.walls[l.floor.Data[int(y)*l.floor.Width+int(x)]]
}

const foot = 0.18

func (l *layout) walkable(x, y float32, open bool) bool {
	if !open && math.Abs(float64(x-l.points["sluice"].x)) < .42+foot {
		return false
	}
	for _, dx := range []float32{-foot, foot} {
		if l.solid(x+dx, y-foot) || l.solid(x+dx, y+foot) {
			return false
		}
	}
	return true
}
