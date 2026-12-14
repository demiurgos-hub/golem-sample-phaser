package main

import (
	"context"
	"log"
	"os"
	"strings"

	"github.com/demiurgos-hub/golem-engine/golem"
	"github.com/demiurgos-hub/golem-engine/golem/host"
	"golem-sample-phaser/internal/synced"
	"golem-sample-phaser/internal/vault"
)

func main() {
	const local = "127.0.0.1:8111"
	cfg, opts := host.LocalDevelopment(
		golem.ServerConfig{Addr: local, TickRate: 20, CellSize: vault.CellSize, Transport: golem.TransportWebTransport},
		synced.HostOptions{Name: "Sluice Vault", HTTPAddr: local, AssetsDir: "web/dist"},
	)
	_, rt := synced.NewServer(cfg)
	opts.AfterRestore = func(restored bool) error {
		return vault.Start(rt, "art/vault.tmj")
	}
	addr := strings.TrimSpace(os.Getenv(host.EnvHTTPAddr))
	if addr == "" {
		addr = opts.HTTPAddr
	}
	scheme := "http"
	if cfg.TLSCertFile != "" {
		scheme = "https"
	}
	log.Printf("Sluice Vault   %s://%s", scheme, addr)
	if err := rt.Host(context.Background(), opts); err != nil {
		log.Fatal(err)
	}
}
