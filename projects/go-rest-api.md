---
outline: [2, 3]
---

# go-rest-api — Case Study

[![CI](https://github.com/kefyusuf/go-rest-api/actions/workflows/ci.yml/badge.svg)](https://github.com/kefyusuf/go-rest-api/actions/workflows/ci.yml)
![Go](https://img.shields.io/badge/Go-1.26-00ADD8?logo=go&logoColor=white)
![Image](https://img.shields.io/badge/image-GHCR-2088FF?logo=github&logoColor=white)
![Docs](https://img.shields.io/badge/docs-2%2C700%2B_lines-3F51B5)
[![Live demo](https://img.shields.io/badge/demo-live%20on%20Render-46E3B7?logo=render&logoColor=white)](https://go-rest-api-demo.onrender.com/swagger/index.html)

**Repository:** [github.com/kefyusuf/go-rest-api](https://github.com/kefyusuf/go-rest-api) · **Stack:** Go · PostgreSQL · Redis · Kafka · Kubernetes

> **[Try it live →](https://go-rest-api-demo.onrender.com)** — open the [Swagger UI](https://go-rest-api-demo.onrender.com/swagger/index.html), register your own account and walk the auth flow end to end. Hosted on Render's free tier with a managed Postgres: if nobody has called it recently, the first request may take up to a minute while the instance wakes up.

A production-shaped REST API built **incrementally through 12 learning layers**. The repository starts as a ~200-line `net/http` skeleton and grows, layer by layer, into a backend with JWT auth, Redis caching, rate limiting, idempotency keys, background jobs, a transactional outbox, Prometheus metrics, CI/CD and Kubernetes delivery.

## Why it is built in layers

Most portfolio APIs are a single snapshot: you see the result but not the reasoning. This repository keeps the process inspectable:

- Every layer lands on its own **branch**, merged through its own **pull request**.
- Branches are kept forever — `git checkout layer/03-auth-jwt` shows the exact state of the codebase when auth was introduced.
- PR conversations and diffs form an **audit trail of design decisions**: why the error envelope looks like this, why the cache wraps only `GetByID`, why idempotency got its own middleware.

## The twelve layers

| # | Layer | What it adds |
| --- | --- | --- |
| 0 | Baseline (`main`) | Health endpoint, users CRUD, Swagger, Postgres/in-memory store switch, Docker, integration tests, request logging |
| 1 | API consistency | Standard error envelope, field-level validation details, content-type enforcement, `204 No Content` deletes, `data/meta` list envelope with `nextCursor` |
| 2a | Config & logger | Typed env config, `slog` structured logging, `X-Request-Id` propagation |
| 2b | Server hardening | Read/write/idle timeouts, graceful shutdown, panic recovery, body size limits |
| 3 | Auth: JWT | Login, `/me`, access-token issuance, route classification (public / authenticated / admin) |
| 4 | Auth: sessions | Register, refresh tokens, logout, forgot/reset password flow |
| 5 | Observability | Prometheus `/metrics`, `/health/live` + `/health/ready` (Postgres ping), slog access log |
| 6 | Performance: cache | `MemoryCache` + `RedisCache`, `CachedUserStore` with read-through and write invalidation, configurable TTL |
| 7 | API hardening | Per-IP token-bucket rate limiting (global + stricter auth bucket), opt-in CORS, security headers, correct `Allow` header on 405 |
| 8 | Idempotency | `Idempotency-Key` middleware with memory + Redis stores so retried POSTs stay consistent |
| 9 | Async processing | Background job manager, worker registry, retries and a dead-letter store |
| 10 | Event-driven | Transactional outbox + dispatcher; Kafka is a drop-in behind the `Publisher` interface |
| 11 | Delivery platform | GitHub Actions CI + release pipelines, Dependabot auto-merge, curated `golangci-lint` ruleset, Makefile mirroring CI |
| 12 | K8s & cloud | Kustomize bundle (hardened Deployment, HPA, Ingress, NetworkPolicy, PDB, ServiceMonitor) + Helm chart |

Every layer above is already merged into `main`. A bonus layer adds a **welcome-email on registration** through the pluggable `email.Sender` interface (SMTP in production, log sender in development).

## Architecture highlights

### Consistency as a contract

The API commits to one error envelope and one list envelope everywhere. Validation failures return field-level details; deletes return `204`; paginated lists return `data` + `meta.nextCursor`. Clients never guess.

### Auth done end to end

JWT issuance is isolated so every later layer can decide whether a route is public, authenticated or admin. Sessions add refresh-token rotation, logout and a forgot/reset flow — including Redis-backed reset-token and blacklist stores.

### Caching without staleness surprises

`CachedUserStore` wraps only `GetByID` with read-through caching (memory or Redis) and invalidates on writes. Cache behavior stays observable and testable instead of leaking into handlers.

### Defensive by default

Per-IP token-bucket rate limiting (separate, tighter budget for auth endpoints), optional CORS allow-list, security headers, request body limits and timeouts at the server boundary.

### Consistency under retries

An `Idempotency-Key` middleware records responses per key (memory or Redis, 24h TTL) so network-retried POSTs cannot create duplicates.

### Async work that fails safely

A job manager runs registered workers with retries; exhausted jobs land in a dead-letter store for inspection. Domain events go through a **transactional outbox** — written atomically with state changes, dispatched afterwards — with Kafka available behind the `Publisher` interface without touching business code.

## Operations & delivery

- **Docker** — multi-stage build (`golang:1.26-alpine` → `alpine:3.22`), `-trimpath -ldflags="-s -w"`, runs as non-root user `10001`, container `HEALTHCHECK` against `/health/live`.
- **CI** — GitHub Actions with a real **Postgres 17 service container**: `go vet`, `go test -race`, coverage report, then a build job gated behind tests and lint.
- **Linting** — curated `golangci-lint` ruleset; `make verify` mirrors CI locally.
- **Release** — tag `v*.*.*` → Buildx image pushed to GHCR with semver + `latest` tags and GHA layer cache.
- **Kubernetes** — Kustomize bundle with hardened security context, HPA, Ingress, NetworkPolicy, PDB and a Prometheus `ServiceMonitor`; plus a packaged Helm chart.
- **Configuration** — every timeout, TTL and limit is environment-tunable (see `.env.example`); missing SMTP config degrades to a log sender instead of blocking startup.

## Quality signals

| Signal | Value |
| --- | --- |
| Test files | 25 `_test.go` files across auth, cache, config, email, events, handlers, idempotency, jobs, observability, ratelimit, server, store |
| Integration tests | HTTP-level suites run against both the in-memory store and real PostgreSQL (CI service container) |
| Race safety | Full suite runs under `-race` in CI |
| Documentation | ~2,750 lines: `LAYERS`, `ARCHITECTURE`, `OPERATIONS`, `REFERENCE`, `DEVELOPMENT` + README map |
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

- **Live demo:** [go-rest-api-demo.onrender.com](https://go-rest-api-demo.onrender.com) · [Swagger UI](https://go-rest-api-demo.onrender.com/swagger/index.html)
- **Repository:** [github.com/kefyusuf/go-rest-api](https://github.com/kefyusuf/go-rest-api)
- **Layer branches:** browse [`layer/*`](https://github.com/kefyusuf/go-rest-api/branches/all) to read any stage in isolation
- **Pull requests:** [#1 – #26](https://github.com/kefyusuf/go-rest-api/pulls?q=is%3Apr+is%3Aclosed) contain each layer's review and diff
