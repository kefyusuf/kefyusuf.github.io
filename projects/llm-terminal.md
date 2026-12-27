---
outline: [2, 3]
title: llm-terminal case study
description: A terminal workspace in Python that searches five model registries and estimates which local LLMs fit the user's hardware.
---

# llm-terminal — AI Model Explorer

![Python](https://img.shields.io/badge/Python-3.10--3.14-3776AB?logo=python&logoColor=white)
![UI](https://img.shields.io/badge/TUI-Textual-4B8BBE)
![Tests](https://img.shields.io/badge/tests-1040-brightgreen)

**Repository:** [github.com/kefyusuf/llm-terminal](https://github.com/kefyusuf/llm-terminal)

A terminal-first workspace for people who run local LLMs. **AI Model Explorer** answers three practical questions in one place: which models are worth trying, which will actually fit your hardware, and how to download or compare them — without bouncing between five different tools.

## What it does

### Discovery across five registries

Search runs **in parallel** across Ollama, Hugging Face, LM Studio, Docker Model Runner and MLX, behind a `BaseProvider` ABC + provider registry — adding a registry means adding one provider module. A provider that fails is reported instead of looking like an empty result. Filters cover use case (coding, chat, vision, reasoning, math, embedding, general), and a hidden-gem detector surfaces high-download, low-visibility Hugging Face models. If a live search fails, the TUI can show a matching older result from its cache.

### Hardware-aware scoring

Every model is scored on four dimensions, then weighted per use case. The scores are estimates for ranking, not benchmark results:

| Dimension | Measures |
| --- | --- |
| **Quality** | Parameter count and quantization quality |
| **Speed** | Estimated tokens/sec: `(GPU bandwidth / model size) × efficiency factor` |
| **Fit** | VRAM utilization efficiency (sweet spot 50–80%) |
| **Context** | Estimate from the model size, not the real token limit |

A chat query weights speed at 0.35; a reasoning query weights quality at 0.55. **Plan mode** (`P`) inverts the question — given a model and quantization, show what GPU you need.

### Three surfaces, one core

- **Textual TUI** — keyboard-driven app with theming, side-by-side comparison of up to 4 models, and download management.
- **CLI** — `search`, `fit`, `recommend`, `plan`, `scores`, `system` for scripting.
- **REST API** — local server (port 8787) for system, model, score and plan data. Model search over REST covers Ollama and Hugging Face.

## Engineering practices

- **1,040 tests** and 82% branch coverage, [measured in December 2026](https://github.com/kefyusuf/llm-terminal#readme); `scripts/dev.py verify` runs pytest + import smoke + ruff in order, `smoke` checks CLI, API server, TUI startup and download service offline.
- **Committed lock files for Windows and Linux** — bootstrap installs from them. macOS resolves its dependencies at install time. Python 3.10–3.14 is supported.
- Pydantic-settings configuration, modular package layout (screens, widgets, providers, downloads, scoring).

## Run it

```bash
git clone https://github.com/kefyusuf/llm-terminal.git
cd llm-terminal
python scripts/dev.py bootstrap   # creates .venv
python scripts/dev.py verify      # pytest + smoke + ruff
python scripts/dev.py smoke       # offline process checks
python main.py                    # launch the TUI
```

```bash
ai-model-explorer-cli fit --perfect -n 5   # best-fitting models for this machine
ai-model-explorer-cli plan "llama-3-8b"    # hardware requirements analysis
```

There is no packaged release yet; run it from source.

*Last reviewed on 23 December 2026 against commit [`9b1c530`](https://github.com/kefyusuf/llm-terminal/tree/9b1c530).*
