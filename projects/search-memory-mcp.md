---
outline: [2, 3]
title: search-memory-mcp case study
description: An MCP server that gives AI assistants web search, page reading, a local knowledge base and memory, without a required API key.
---

# search-memory-mcp

[![npm](https://img.shields.io/npm/v/search-memory-mcp)](https://www.npmjs.com/package/search-memory-mcp)
![MCP](https://img.shields.io/badge/protocol-MCP-8A2BE2)

**Repository:** [github.com/kefyusuf/search-memory-mcp](https://github.com/kefyusuf/search-memory-mcp) · **Stack:** TypeScript · MCP · SQLite · Playwright

An MCP server that lets an AI assistant search the web, read pages, and keep what it learned. It works with clients such as Claude Desktop and Cursor and needs no API key. It continues [local-websearch-mcp](/projects/local-websearch-mcp), which is archived.

## The problem it solves

Hosted search APIs bring keys, quotas and a price per call. An assistant also forgets every page it read once the session ends. This server searches with public engines and stores pages, notes and an index on the user's machine.

## How it works

### Cheap steps first

A page goes through direct routes for GitHub and RSS, then a plain HTTP request. A real browser opens only when the page needs one. PDF, DOCX and EPUB files become text.

### Search that survives a blocked provider

Providers are tried in order, and each response lists which ones were tried and why any failed. The results of several providers can also be merged into one ranking.

### A knowledge base with sources

`ingest_document` and `index_url` store text in SQLite. `search_index` combines keyword and vector search and returns the source of each passage. The `research` tool checks this index first, then the web, and answers with citations.

### Web pages are untrusted input

Hidden text and invisible characters are removed, and web content is marked as data. Requests to localhost and private networks are blocked. This lowers the risk of prompt injection but does not remove it.

## What stays local

| Data | Where it goes |
| --- | --- |
| Cache, notes, index and models | On the user's machine |
| Search queries | To the search engines in use |
| Page requests | To the sites that are read |
| Optional API providers | Only when the user sets a key |

## Limits

- Search engines block scrapers. Without a key, results depend mostly on DuckDuckGo.
- Scanned PDFs are not read, because there is no OCR.
- The first run downloads a browser and small models.
- The repository also has code for a hosted version. It is not released.

## Run it

Add this to the configuration of your MCP client. You need Node.js 20.9 to 25.

```json
{
  "mcpServers": {
    "search-memory": {
      "command": "npx",
      "args": ["-y", "search-memory-mcp@latest"]
    }
  }
}
```

*Last reviewed on 23 December 2026 against version 1.2.0 and commit [`84c7873`](https://github.com/kefyusuf/search-memory-mcp/tree/84c7873).*
