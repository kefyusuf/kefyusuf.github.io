---
outline: [2, 3]
title: winscp-filezilla-migrator case study
description: A Go desktop app and CLI that move saved WinSCP sessions to FileZilla. How the import works, which binaries exist and what to watch for.
---

# winscp-filezilla-migrator

![Go](https://img.shields.io/badge/Go-1.26-00ADD8?logo=go&logoColor=white)
![GUI](https://img.shields.io/badge/GUI-Gio-00ADD8)
![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey)

**Repository:** [github.com/kefyusuf/winscp-filezilla-migrator](https://github.com/kefyusuf/winscp-filezilla-migrator)

A cross-platform **desktop application** that migrates saved FTP/SFTP server configurations from WinSCP to FileZilla. Pick your `WinSCP.ini`, preview the servers, export to FileZilla's format — through a native GUI, a headless CLI, or an optional web interface. Three frontends, one Go core.

## Why Go + Gio

Most "small desktop tool" stories reach for Electron. This one uses **Go with Gio** and has no browser runtime. GoReleaser builds one binary per platform. The Windows app and the CLI build without CGO; the Linux app needs it.

## How it works

A three-stage pipeline in a clean `domain/` core, independent of all three frontends:

1. **Parse** — `WinSCP.ini` via `go-ini`, extracting `[Sessions\*]` sections.
2. **Decrypt** — WinSCP's original XOR-based password algorithm (`PW_MAGIC=0xA3`, `PW_FLAG=0xFF`) recovers stored passwords.
3. **Export** — FileZilla-compatible `sites.xml` with base64-encoded passwords and the original folder hierarchy, written to a date-stamped `WinSCP-YYYY-MM-DD_HHMM` folder.

### The messy-reality details

Real INI files are not clean, and the parser handles the mess:

- **Encoding detection** — UTF-8 vs **Windows-1254 (Turkish)**, with BOM stripping.
- **URL decoding** of non-ASCII characters stored as `%XX`.
- Scheme-prefix filtering (`ftp:` etc. stripped from session names) and mixed `\` / `/` folder separators.

## Three frontends

| Surface | Entry point | Use |
| --- | --- | --- |
| Native GUI | `main.go` (Gio) | Interactive migration |
| CLI | `cmd/cli` (Cobra) | Scripting and automation |
| Web | `web/` (embedded static assets) | Browser-based, HTTP integration tested |

```sh
# headless migration with defaults
winscp-filezilla-migrator-cli migrate

# explicit paths
winscp-filezilla-migrator-cli migrate --in "%APPDATA%\WinSCP.ini" --out sites.xml

# inspect without writing
winscp-filezilla-migrator-cli list --in "%APPDATA%\WinSCP.ini"
```

## Engineering practices

- Domain-driven layout (`domain/models`, `domain/parser`, `domain/exporter`) keeps the pipeline testable without a GUI.
- HTTP integration tests cover the web server; sample `testdata/` INI files exercise the parser edge cases.
- GoReleaser-managed cross-platform releases.

## Get it

| Platform | GUI | CLI and web |
| --- | --- | --- |
| Windows | amd64, arm64 | amd64, arm64 |
| Linux | amd64 | amd64, arm64 |
| macOS | build from source | amd64 |

Prebuilt binaries are on the [releases page](https://github.com/kefyusuf/winscp-filezilla-migrator/releases). To build the GUI from source, run `go build .`.

::: warning
The export contains your passwords as base64, which is not encryption. Delete the file after you import it.
:::

*Last reviewed on 23 December 2026 against commit [`0e1812e`](https://github.com/kefyusuf/winscp-filezilla-migrator/tree/0e1812e) and release v1.0.0.*
