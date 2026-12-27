---
description: About Kef Yusuf, a backend engineer who works on API design, data consistency and delivery. Skills, working method and selected projects.
---

# About

I'm a backend engineer focused on building systems that survive contact with production — not just demos that work on a laptop. My work centers on API design, data consistency and delivery: the parts of a system that decide whether it can be operated, debugged and extended months later.

## How I build

I develop projects in **reviewable layers**. Each layer lands on its own branch with its own pull request, so the history reads like the design process it was: baseline first, then API consistency, configuration, auth, observability, caching, hardening, async processing, events, delivery platform, and finally Kubernetes. Anyone — including future me — can `git checkout` any layer and read the code in the order it was written.

## Stack

| Area | Technologies |
| --- | --- |
| Backend | Go, Python (FastAPI), Node.js (TypeScript), PHP / Laravel |
| Data | PostgreSQL, Redis, Kafka, RabbitMQ |
| Auth & Security | JWT, sessions, bcrypt, rate limiting, idempotency keys |
| Observability | Prometheus, slog structured logging, health probes |
| Delivery | Docker, GitHub Actions, Kubernetes (Kustomize), Helm, GHCR |
| Frontend (when needed) | Vue, Next.js, Filament |

## Selected work

- **[RetailOps AI](/projects/retailops)** — an agent system for stock transfers between stores, with manager approval, duplicate-safe ERP writes and measured quality gates. A local demo with synthetic data.
- **[go-rest-api](/projects/go-rest-api)** — a Go REST API built through 15 layers, from a 200-line `net/http` skeleton to a service with auth, caching, metrics and Kubernetes manifests.
- **[search-memory-mcp](/projects/search-memory-mcp)** — an MCP server that gives AI assistants web search without an API key, plus a knowledge base and memory stored on the user's machine.
- **[llm-terminal](/projects/llm-terminal)** — a Textual TUI + CLI + REST API for discovering, scoring and downloading local LLM models across five registries, with hardware-aware score estimates.
- **[winscp-filezilla-migrator](/projects/winscp-filezilla-migrator)** — a native Go app (Gio) and CLI that migrate WinSCP sessions to FileZilla.
- **Node.js event systems** — Kafka and RabbitMQ order-processing references covering producers, consumers, retries and dead-letter flows.
- **Laravel platforms** — API-first applications with multi-tenancy, sharding strategies and health monitoring tooling.

Some client and commercial work is private; the public repositories are where the reference implementations and learning layers live.

## Find me

- GitHub: [github.com/kefyusuf](https://github.com/kefyusuf)
