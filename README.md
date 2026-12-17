# Golem Dispatch / 01 — Sluice Vault

**Sluice Vault** is a multiplayer sample game for [Golem Engine](https://github.com/demiurgos-hub/golem-engine). The Go server validates player actions, simulates the lock and decides which entities each player receives. A Phaser 4 client written in TypeScript brings the depot to life in your browser.

![A courier opens the sluice as parcel D-07 rolls through the arch and four crates drift east](docs/showcase.png)

**What happens when another player changes a room while you're away?** Golem sends each courier only the entities within their field of interest. Walk back into range and you get the current gate, cart and crate positions. The splash happened while you were away, so you won't see it again.

[Download the 10-second demo (WebM, 3.5 MB)](https://raw.githubusercontent.com/demiurgos-hub/golem-sample-phaser/main/docs/route.webm) · [Try two windows](#two-windows-two-entity-managers) · [Trace the code](#follow-one-press-of-e) · [Golem docs](https://golemengine.dev/docs/)

## Run locally

You'll need **Go 1.26+**, **Node.js 24** with npm and a desktop browser. The sample includes the generated client and server code, map and art. It uses published Golem packages.

```sh
git clone https://github.com/demiurgos-hub/golem-sample-phaser.git
cd golem-sample-phaser
npm ci
npm run demo
```

`npm run demo` builds the Phaser client and starts the Go server. Open [127.0.0.1:8111](http://127.0.0.1:8111/) and press **E** to open the sluice. Press **I** to see what the server sent you. Open the same URL in a second window to join as another courier. Stop the server with Ctrl+C.

If you're inside a parent Go workspace, set `GOWORK=off` before running the commands. Use `$env:GOWORK = 'off'` in PowerShell or `export GOWORK=off` in a POSIX shell.

## Thirty seconds in the vault

1. **Press E** as soon as the courier appears. Watch the counterweight rise and D-07 roll east. In the foreground, the current pushes four mail crates into each other and the quay. The striped arms release the crossing when the cart parks.
2. Tap **I**. **Inside Golem** shows the wheel request, server decision, replicated poses and one splash. The number after `#` identifies the gate operation. Press **E** again to reverse the current. Watch the velocity arrows swing west as the crates spin and rebound. Reopen to cross.
3. Hold **D** for about six seconds. Look for the blue sorter in the inset just before it enters the camera. Continue to the mail shelves. The sluice row now says **Last** and its marker is gone.
4. Hold **A** to return. Stop at the first wheel after the long bridge and press **E** to close. Reopen from here, cross the short bridge and close from the other side.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk. Your scarf is coral. Other couriers wear blue. |
| E | Operate the wheel in reach. Step clear of the short crossing to close. |
| I | Toggle Inside Golem, collision outlines and velocity arrows. |
| H | Hide or restore the HUD. Connection problems remain visible. |

## Two windows, two entity managers

Start with the sluice closed. Place two browser windows side by side and press **I** in both. Leave A by the starting wheel. Each window's **Inside Golem** panel reads the entities its client has actually received.

| Try this | In window A | In window B |
| --- | --- | --- |
| B opens the sluice. | The gate opens and the splash count reaches 1. | The server confirms **Opening**. B sees the same gate, crates and splash. |
| B stands on the short crossing. A tries to close. | The server replies **Crossing occupied**. | The crossing stays open. |
| B walks east to the blue beetle. | **7 members** — A, the gate, the cart and four crates. | **5 members** — B and four sorters. The gate marker disappears. |
| A closes the sluice while B is away. | The cart returns west, the crates drift west and the splash count reaches 2. | The gate row still says **Last · Open**. The splash count stays at 1. |
| B walks back to the east wheel. | A can see B again. | B receives **Closed**, **West stop** and the crates' current poses. The splash count is still 1. |
| B reopens the sluice. | The splash count reaches 3. | The splash count reaches 2. |

This is the difference between **replicated state** and a **scoped event**. The gate's position matters to anyone arriving later. Each splash matters only to nearby players at that instant. Reload either window to join the current scene with a fresh courier and no past splashes.

### Reading the inset

The diamond is you. The ivory rectangle is the camera. Watch the blue sorter appear on the inset before it reaches the screen edge. Golem already sent the entity, so Phaser can draw it as soon as the camera catches up.

The solid circle marks the **17-tile entry radius** around your feet. An entity stays in the client until it crosses the dashed **19-tile exit boundary**. That two-tile margin prevents repeated spawns when you move back and forth near the edge. The static map stays loaded throughout.

## Follow one press of E

Start in [schemas/](schemas/) to see the network contract, [internal/vault/](internal/vault/) for the Go simulation and [web/src/](web/src/) for Phaser. Golem generates the code that connects them from [golem.yaml](golem.yaml) and the schemas.

| Stage | Code to follow |
| --- | --- |
| Input | [input.ts](web/src/input.ts) picks `west` or `east` from the map, shows **Pending** and calls [sendOperateWheelOrdered](web/src/protocol/client.js). The [command](schemas/commands/operate_wheel.yaml) targets your [Courier](schemas/entities/courier.yaml). Its owner-only `self` field identifies you. |
| Authority | The [generated router](internal/synced/golem_helpers.go) checks the sender's ownership. [Start and operate](internal/vault/game.go) validate the courier, rate, station, side, distance, current motion and crossing occupancy on the tick. A [Decision](schemas/events/decision.yaml) goes only to the sender. |
| Replication | At 20 Hz, [step](internal/vault/game.go) sets [Sluice](schemas/entities/sluice.yaml) aperture, direction and cycle, plus [ParcelCart](schemas/entities/parcel_cart.yaml) position and progress. Golem uses a spatial grid with 28-tile cells and a circular field of interest on each session avatar. |
| Physics | [basin.go](internal/vault/basin.go) turns gate travel into a brief force on each [Crate](schemas/entities/crate.yaml). Golem's Chipmunk adapter steps the bodies and writes back their centres. The server also syncs angle and velocity. |
| Presentation | The [generated Phaser registry](web/src/phaser/GolemPhaser.ts) types all five [view definitions](web/src/views.ts). `Mechanism.pose` can render any received state. Only the [FOI-scoped Splash](schemas/events/splash.yaml) fires foam and a synthesized clank. [survey.ts](web/src/survey.ts) reads live membership independently of camera bounds. |
| Lifetime | [main.ts](web/src/main.ts) starts one game-wide plugin. Each Phaser scene mounts over its existing client. Shutdown removes that scene's views, input, timers, map and listeners. [The browser test](tests/lock.spec.ts) restarts the scene and checks backfill against the same client. |

[The host](cmd/server/main.go) seeds once through `AfterRestore`. There is no database or restart recovery. Leave `GOLEM_SNAPSHOT_DIR` unset. All five entity types are nonpersistent. The [Tiled source](schemas/world/vault.yaml) carries the [60 × 26 map](art/vault.tmj) with an embedded tileset definition. [Go](internal/vault/map.go) reads wall flags, points, rails, the basin and crate rectangles from those bytes. Phaser mounts the same bytes with `loadTiledWorld` and [masonry.png](web/public/masonry.png). Positions use tiles on the wire and 16 pixels per tile in the scene.

## What the water simulates

![Inside Golem showing the four moving crates, their collision outlines and velocity arrows](docs/physics.png)

The Go server runs one shared 2D rigid-body simulation using Golem's `collision/cp` adapter v0.4.1. A short off-centre force models the current. Chipmunk resolves impacts, spin, friction and damping in six substeps per 20 Hz tick. The four walls stay on the server. Each crate has a different mass and keeps its pose between strokes.

Phaser interpolates each centre and uses the angle in radians to select one of 64 [pixel-art frames](art/sprites.mjs). [water.ts](web/src/water.ts) draws wakes and, with **I** open, the basin boundary and crate footprints. Each arrow shows how far a crate would travel in 0.18 seconds at its current velocity. The **Crates** row reports the count and peak speed among crates in your manager.

The [Go physics test](internal/vault/basin_test.go) checks impact impulses, rebounds, rotation, containment and settling across eight strokes. The [browser test](tests/lock.spec.ts) compares both clients' crate poses and sprite frames after re-entry, scene remount, reload and retry.

## Try changing the exit margin

Change the map property `margin` from `2` to `4` in [art/map.mjs](art/map.mjs). Stop the host, then run these commands from the root.

```sh
node art/map.mjs
go tool golem-bake
npm run check
npm run demo
```

The dashed exit ring expands to 21 tiles. Return to the bay and watch the gate stay in B's manager longer. Entry remains at 17. To change the drawn architecture, also run `npm run art` after rebuilding the map. The map script rewrites the TMJ, so keep authored layout changes in the script.

## Verify or regenerate

The root module pins Golem Engine and its bake tool at v0.4.1. npm pins `golem-engine` and `golem-phaser` at 0.4.1 and Phaser at 4.3.0. After changing [schemas](schemas/) or [golem.yaml](golem.yaml), run `go tool golem-bake`. Keep [Go](internal/synced/), [protocol reference](internal/entities.proto), [JS](web/src/protocol/) and [Phaser](web/src/phaser/) output together. The baker uses TypeScript from the root install.

```sh
npm ci
go tool golem-bake --check
go test ./...
go build ./cmd/server
npm run build
npm run check
npm test
npx playwright install chromium
npm run test:browser
```

Install Chromium once per Playwright version. On Linux CI use `npx playwright install --with-deps chromium`. [CI](.github/workflows/check.yml) also checks map regeneration and module integrity. `npm run check` checks TypeScript and bake drift. `npm test` runs Go and asset tests. The browser suite builds a temporary host on a free loopback TCP/UDP port, uses independent contexts and tests fallback, reconnect, late join, scene remount and input release. Only `?probe` exposes the live client, scene and mount to tests. Screenshots normally go to ignored `test-results/`. Set `CAPTURE=1` for the browser command to refresh the tracked hero image during a real opening stroke.

## Runtime notes and credits

- [LocalDevelopment](cmd/server/main.go) configures WebTransport with a loopback development certificate and WebSocket fallback at `/api/ws`. Every attempt fetches `/api/realtime-config` again. The badge reports the selected transport. To change the local port, set both `GOLEM_HTTP_ADDR` and `GOLEM_ADDR` to the same loopback address, for example `127.0.0.1:8211`. Standard host settings such as `GOLEM_PUBLIC_URL` and `GOLEM_WS_FALLBACK_URL` are respected.
- Desktop keyboard controls and a 16:9 canvas. Browser audio requires a user gesture. Press a key in each window to enable the clank. Background tabs can suspend rendering and timers. Motion expires after 350 ms of silence. The client also renews idle intent. After six silent seconds the server closes an abandoned session, including a tab whose WebTransport worker missed its close frame. Use **Retry** if a suspended browser returns disconnected.
- Original art and procedural audio for this sample. [Pixel primitives](art/pixel.mjs), [sprite sheets](art/sprites.mjs) and [vault scenery](art/draw.mjs) reproduce the PNGs with `npm run art`. [views.ts](web/src/views.ts) animates reflections and foam and synthesizes the clank. No third-party art, fonts or recordings are bundled.
- Golem Engine and its adapters use [Apache 2.0](docs/licenses/Golem.txt). [Chipmunk for Go](docs/licenses/Chipmunk.txt), [Phaser](docs/licenses/Phaser.txt), [EventEmitter3](docs/licenses/EventEmitter3.txt) and the [pngjs](docs/licenses/pngjs.txt) asset writer use MIT licenses. Other tooling is recorded in [package-lock.json](package-lock.json) and [go.mod](go.mod).
