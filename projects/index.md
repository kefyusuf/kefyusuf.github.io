---
description: 'Projects by Kef Yusuf: an agent system for retail stock, a REST API in Go, an MCP server for search and memory, and desktop and terminal tools.'
---

# Projects

A selection of repositories that show how I build — each one developed layer by layer or shipped as a complete tool, with design decisions kept inspectable in branch and PR history.

## Featured

### [RetailOps AI](/projects/retailops)

**Python · FastAPI · LangGraph · PostgreSQL · Vue 3**

An agent system that suggests stock transfers between stores and writes to the ERP only after a manager approves. The model picks the route, code calculates the numbers. A local demo with synthetic data and a simulated ERP.

[Read the case study →](/projects/retailops)

### [go-rest-api](/projects/go-rest-api)

**Go · PostgreSQL · Redis · Kafka · Kubernetes**

A REST API built through 15 layers — JWT auth, Redis-backed caching, rate limiting, idempotency keys, background jobs, an event outbox, Prometheus metrics, CI/CD and Kubernetes manifests.

[Read the case study →](/projects/go-rest-api)

## Tools

Shipped, installable applications.

### [search-memory-mcp](/projects/search-memory-mcp)

**TypeScript · MCP · SQLite · Playwright**

MCP server for web search, page reading, a local knowledge base and memory. No API key is required. It replaces the archived [local-websearch-mcp](/projects/local-websearch-mcp).

[Case study →](/projects/search-memory-mcp)

### [llm-terminal](/projects/llm-terminal)

**Python · Textual TUI · REST API**

AI Model Explorer: discover, score, compare and download local LLM models across Ollama, Hugging Face, LM Studio, Docker Model Runner and MLX — with hardware-aware score estimates.

[Case study →](/projects/llm-terminal)

### [winscp-filezilla-migrator](/projects/winscp-filezilla-migrator)

**Go · Gio GUI · Cobra CLI**

Native desktop app and CLI that migrates WinSCP sessions to FileZilla — password decryption, folder hierarchy preserved, released for Windows, Linux and macOS (macOS: CLI and web only).

[Case study →](/projects/winscp-filezilla-migrator)

## Guides & resources

| Resource | What it covers | Link |
| --- | --- | --- |
| **tdd-project** | Practical guide to TDD, BDD, ATDD and DDD with a full applied case study | [Repo](https://github.com/kefyusuf/tdd-project) · [Live docs](https://kefyusuf.github.io/tdd-project) |
| **software-patterns-playbook** | Real-world software patterns with runnable Go and TypeScript examples | [Repo](https://github.com/kefyusuf/software-patterns-playbook) |

## Private work

| Project | Stack |
| --- | --- |
| E-commerce platform | Full-stack, commercial |
| Node.js Kafka reference system | Node.js, Kafka, PostgreSQL |
| Node.js RabbitMQ order system | Node.js, RabbitMQ |
| Laravel API-first platforms | PHP, Laravel |

All public repositories: [github.com/kefyusuf](https://github.com/kefyusuf?tab=repositories).
