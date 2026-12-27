---
outline: [2, 3]
title: local-websearch-mcp (archived)
description: The archived first version of an MCP server for web search without an API key. Development continues in search-memory-mcp.
---

# local-websearch-mcp

::: warning Archived
Development moved to [search-memory-mcp](/projects/search-memory-mcp). Use that project today. This page describes the earlier version.
:::

![TypeScript](https://img.shields.io/badge/TypeScript-Node.js-3178C6?logo=typescript&logoColor=white)
![MCP](https://img.shields.io/badge/protocol-MCP-8A2BE2)
![API keys](https://img.shields.io/badge/API_keys-none-success)

**Repository:** [github.com/kefyusuf/local-websearch-mcp](https://github.com/kefyusuf/local-websearch-mcp)

An offline-first **MCP server for web search and content fetching that requires no external API keys**. It gave MCP-capable LLM clients (Claude Desktop, Cursor, and friends) a web tool that runs on the user's machine — with local models handling intent classification, optional cross-lingual query expansion, semantic re-ranking, and extractive deep-search answers.

## The problem it solves

Cloud-hosted search APIs mean API keys, quotas, per-call cost and data leaving the machine. For an AI assistant used locally, most queries don't need a hosted intelligence layer — they need a disciplined pipeline: search → fetch → clean → cache → rank. This server moves that pipeline on-device. Search queries still go to public search engines.

## How it works

### Layered fetching strategy

`fetch_content` is deliberately cheap before it is expensive:

1. **Fast paths first** — GitHub blob/tree/raw URLs resolve via `raw.githubusercontent.com`; RSS/Atom feeds convert directly into Markdown item lists.
2. **HTTP-first extraction** — regular pages go through Readability + JSDOM + Turndown for clean Markdown, no browser needed.
3. **Playwright fallback** — only JS-rendered pages open a browser, served from a **persistent context pool** instead of cold-starting a page each call.

### Search with health-tracked fallback

Search providers are configurable with health tracking; when one degrades, traffic shifts to the next. A `domain` argument scopes results to a single site (`react.dev`, `github.com`), and `deep=true` fetches the top result pages and extracts a source-backed text answer — while the client LLM stays responsible for final reasoning.

### Caching and privacy

- **Semantic cache** backed by SQLite + `sqlite-vec`, so repeated or paraphrased queries skip the network.
- **SSRF protection** — `fetch_content` blocks localhost and private-network targets.
- **Token-bucket rate limiting** on both search and fetch tools.

Optional cross-lingual expansion runs through **local Transformers.js models**, so the expansion step sends nothing out.

## Tools surface

| Tool | What it returns |
| --- | --- |
| `web_search` | Ranked results; `domain` scoping, `deep=true` source-backed answers, freshness warnings on stale-dated snippets |
| `fetch_content` | Clean Markdown with caching, charset handling, fast paths, Playwright fallback |
| `server_status` | Provider availability, cache stats, browser state, feature flags, uptime |

## Engineering practices

- Typed end-to-end: `npm run build` + `typecheck` gates.
- An offline-safe smoke suite (`smoke:mcp`) boots the compiled server over stdio, verifies `tools/list`, calls `server_status`, and asserts `fetch_content` rejects localhost.
- Dependency audits enforced in CI (`npm audit --audit-level=moderate`).
- Packaged as npm-installable server with Docker option.

*Archived in October 2026. Last reviewed on 23 December 2026.*
