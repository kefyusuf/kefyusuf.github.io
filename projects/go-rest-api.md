---
outline: [2, 3]
title: go-rest-api case study
description: A REST API in Go built through 15 reviewable layers, from a net/http skeleton to auth, caching, idempotency and an event outbox. Design and limits.
---

# go-rest-api — Case Study

[![CI](https://github.com/kefyusuf/go-rest-api/actions/workflows/ci.yml/badge.svg)](https://github.com/kefyusuf/go-rest-api/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/kefyusuf/go-rest-api)](https://github.com/kefyusuf/go-rest-api/releases/latest)
![Go](https://img.shields.io/badge/Go-1.26-00ADD8?logo=go&logoColor=white)

**Repository:** [github.com/kefyusuf/go-rest-api](https://github.com/kefyusuf/go-rest-api) · **Stack:** Go · PostgreSQL · Redis · Kafka · Kubernetes

A REST API built **incrementally through 15 layers** (0 to 14). The repository starts as a ~200-line `net/http` skeleton and grows, layer by layer, into a backend with JWT auth, Redis caching, rate limiting, idempotency keys, background jobs, an event outbox, Prometheus metrics, CI/CD and Kubernetes manifests.

::: info Scope
One person writes and merges every pull request, and CI checks it. There is no external review and no production traffic. The Kubernetes manifests and the Helm chart are written but were never tested on a cluster. The public demo was removed in September 2026, and the API runs locally with Docker.
:::

## Why it is built in layers

Most portfolio APIs are a single snapshot: you see the result but not the reasoning. This repository keeps the process inspectable:

- Every layer lands on its own **branch**, merged through its own **pull request**.
- The branches of layers 2 to 13 are still in the repository — `git checkout layer/03-auth-jwt` shows the exact state of the codebase when auth was introduced.
- PR descriptions and diffs form an **audit trail of design decisions**: why the error envelope looks like this, why the cache wraps only `GetByID`, why idempotency got its own middleware.

## The fifteen layers

| # | Layer | What it adds |
| --- | --- | --- |
| 0 | Baseline (`main`) | Health endpoint, users CRUD, Swagger, Postgres/in-memory store switch, Docker, integration tests, request logging |
| 1 | API consistency | Standard error envelope, field-level validation details, content-type enforcement, `204 No Content` deletes, `data/meta` list envelope with `nextCursor` |
| 2 | Config & logger | Typed env config, `slog` structured logging, `X-Request-Id` propagation |
| 3 | Server hardening | Read/write/idle timeouts, graceful shutdown, panic recovery, body size limits |
| 4 | Auth: JWT | Login, `/me`, access-token issuance, route classification (public / authenticated) |
| 5 | Auth: sessions | Register, refresh tokens, logout, forgot/reset password flow |
| 6 | Observability | Prometheus `/metrics`, `/health/live` + `/health/ready` (Postgres ping), slog access log |
| 7 | Performance: cache | `MemoryCache` + `RedisCache`, `CachedUserStore` with read-through and write invalidation, configurable TTL |
| 8 | API hardening | Per-IP token-bucket rate limiting (global + stricter auth bucket), opt-in CORS, security headers, correct `Allow` header on 405 |
| 9 | Idempotency | `Idempotency-Key` middleware with memory + Redis stores so retried POSTs stay consistent |
| 10 | Async processing | Background job manager, worker registry, retries and a dead-letter store |
| 11 | Event-driven | Outbox + dispatcher; Kafka is a drop-in behind the `Publisher` interface |
| 12 | Delivery platform | GitHub Actions CI + release pipelines, Dependabot auto-merge, curated `golangci-lint` ruleset, Makefile mirroring CI |
| 13 | K8s & cloud | Kustomize bundle (non-root Deployment with a read-only file system, HPA, Ingress, NetworkPolicy, PDB, ServiceMonitor) + Helm chart |
| 14 | Users CRUD auth | Every `/v1/users` endpoint requires a valid access token; closes a gap found on the first live demo |

Every layer above is already merged into `main`. A bonus layer adds a **welcome-email on registration** through the pluggable `email.Sender` interface (SMTP in production, log sender in development).

## Architecture highlights

### Consistency as a contract

The API commits to one error envelope and one list envelope everywhere. Validation failures return field-level details; deletes return `204`; paginated lists return `data` + `meta.nextCursor`. Clients never guess.

### Auth done end to end

JWT issuance is isolated so every later layer can decide whether a route is public or authenticated. There are no roles yet. Sessions add refresh-token rotation, logout and a forgot/reset flow — including Redis-backed reset-token and blacklist stores.

### Caching with bounded staleness

`CachedUserStore` wraps only `GetByID` with read-through caching (memory or Redis) and invalidates on writes. If the cache fails, the read goes to the database. A failed invalidation can leave an old value for up to the five-minute TTL.

### Defensive by default

Per-IP token-bucket rate limiting (separate, tighter budget for auth endpoints), optional CORS allow-list, security headers, request body limits and timeouts at the server boundary.

### Consistency under retries

An `Idempotency-Key` middleware records responses per key (memory or Redis, 24h TTL) and replays them for a retried POST. The same key with a different body returns `409`. If the store is down, requests still go through, so duplicates are possible during a Redis outage.

### Async work that fails safely

A job manager runs registered workers with retries; exhausted jobs land in a dead-letter list for inspection.

Domain events go through an outbox table in PostgreSQL and are deleted only after they are published, so delivery is at-least-once. It is **not** a transactional outbox: the event is written after the user row commits, and a crash between the two loses the event. [ADR-0003](https://github.com/kefyusuf/go-rest-api/blob/main/docs/adr/0003-idempotency-and-outbox-position.md) records this gap and the fix.

## Operations & delivery

- **Docker** — multi-stage build (`golang:1.26-alpine` → `alpine:3.22`), `-trimpath -ldflags="-s -w"`, runs as non-root user `10001`, container `HEALTHCHECK` against `/health/live`.
- **CI** — GitHub Actions with a real **Postgres 17 service container**: `go vet`, `go test -race`, coverage report, then a build job gated behind tests and lint.
- **Linting** — curated `golangci-lint` ruleset; `make verify` mirrors CI locally.
- **Release** — tag `v*.*.*` → Buildx image pushed to GHCR with semver + `latest` tags and GHA layer cache.
- **Kubernetes** — Kustomize bundle with HPA, Ingress, NetworkPolicy, PDB and a Prometheus `ServiceMonitor`, plus a Helm chart. CI does not check either of them.
- **Configuration** — every timeout, TTL and limit is environment-tunable (see `.env.example`); missing SMTP config degrades to a log sender instead of blocking startup.

## Quality signals

| Signal | Value |
| --- | --- |
| Test files | 27 `_test.go` files across auth, cache, config, email, events, handlers, idempotency, jobs, observability, ratelimit, server, store |
| Integration tests | HTTP-level suites run against both the in-memory store and real PostgreSQL (CI service container) |
| Race safety | Full suite runs under `-race` in CI |
| Documentation | ~2,600 lines: `LAYERS`, `ARCHITECTURE`, `OPERATIONS`, `REFERENCE`, `DEVELOPMENT`, and three decision records |
| Swagger | Generated API reference via `swaggo` |

## Run it locally

```bash
git clone https://github.com/kefyusuf/go-rest-api.git
cd go-rest-api
cp .env.example .env
docker compose up -d --build
curl http://localhost:8080/health/live
```

Or pull the released image:

```bash
docker pull ghcr.io/kefyusuf/go-rest-api/api:latest
```

## Explore further

- **Repository:** [github.com/kefyusuf/go-rest-api](https://github.com/kefyusuf/go-rest-api)
- **Layer branches:** browse [`layer/*`](https://github.com/kefyusuf/go-rest-api/branches/all) to read any stage in isolation
- **Pull requests:** the [layer table](https://github.com/kefyusuf/go-rest-api#learning-layers) links each layer to its diff
- **Decisions:** [token revocation, cache failures and the outbox](https://github.com/kefyusuf/go-rest-api/tree/main/docs/adr)

*Last reviewed on 23 December 2026 against commit [`76a4f10`](https://github.com/kefyusuf/go-rest-api/tree/76a4f10).*
