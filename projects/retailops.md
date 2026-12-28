---
outline: [2, 3]
title: RetailOps AI case study
description: An agent system that suggests stock transfers between stores and writes to the ERP only after a manager approves. Design, measurements and limits.
---

# RetailOps AI — Case Study

[![CI](https://github.com/kefyusuf/retailops/actions/workflows/ci.yml/badge.svg)](https://github.com/kefyusuf/retailops/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/kefyusuf/retailops)](https://github.com/kefyusuf/retailops/releases/latest)

**Repository:** [github.com/kefyusuf/retailops](https://github.com/kefyusuf/retailops) · **Stack:** Python · FastAPI · LangGraph · PostgreSQL · Vue 3

A store has two units of a product left, enough for half a day. Another store in the same region has a hundred. RetailOps AI finds the gap, suggests a transfer with the figures behind it, and sends the request to the ERP only after a manager approves it.

<img class="shot shot-light" src="/retailops/transfer-waiting-light.png" width="1920" height="1290" alt="A run that waits for approval. It suggests moving 26 units from the South store to the North store and shows the stock of both stores now and after the move.">
<img class="shot shot-dark" src="/retailops/transfer-waiting-dark.png" width="1920" height="1290" alt="A run that waits for approval. It suggests moving 26 units from the South store to the North store and shows the stock of both stores now and after the move.">

::: info What is real here
This is a reference implementation that runs on one machine, not a customer project. The data is synthetic, the ERP is a simulated service, and the default model provider is a deterministic fake.
:::

## The problem

A chatbot that gives a wrong answer is annoying. An agent that writes a wrong transfer to an ERP costs money, and three things make that likely:

- The model can invent a number.
- The model can be talked into something the user may not do.
- A network timeout can make the system send the same request twice.

The project is about these three risks. The language model has a small part in it.

## How it works

1. An analyst asks: `Transfer SKU-1042 from IST-002 to IST-001`.
2. The model picks a route. Code reads stock and sales, checks the policy and calculates the quantity.
3. The run stops. A manager of the region sees the stock of both stores before and after the move.
4. After approval, a worker checks everything again, creates one request in the ERP and reads it back.

<img class="shot shot-light" src="/retailops/approval-light.png" width="1920" height="1290" loading="lazy" alt="The approval screen of the manager with the stock of both stores, the deadline and the buttons Approve transfer and Reject transfer.">
<img class="shot shot-dark" src="/retailops/approval-dark.png" width="1920" height="1290" loading="lazy" alt="The approval screen of the manager with the stock of both stores, the deadline and the buttons Approve transfer and Reject transfer.">

## Decisions that matter

### The model routes, code calculates

The model never produces a quantity. It chooses between a few fixed routes, and normal functions do the arithmetic. A wrong route is easy to see and to test. An invented stock figure looks like any other number.

The cost is flexibility: the system answers only the kinds of questions it was built for.

### An approval belongs to one exact payload

The manager approves a digest of the payload, not "a transfer". If the quantity, the stores or the policy version changes, the approval no longer fits and the write fails. It expires after 30 minutes, and nobody can approve their own request.

### Messages may arrive twice

The queue only carries run ids; PostgreSQL holds the state. Workers take a lease, and a fencing token stops a slow worker that lost its lease. Each write uses a stable key, so the ERP recognises a repeat. After a timeout the system does not guess. It looks the request up by its key.

### Access rules live outside the prompt

The region of the user limits database queries, policy search and event streams on the server. A prompt injection cannot widen it, because the model has no say in it.

## The hardest problem: citing the right policy

Each policy answer must cite its source. In the first release candidate, only 13 of 27 citations were correct, although search always found the right document.

| Step | Citation precision |
| --- | --- |
| First release candidate | 0.481 (13 of 27) |
| Better ranking and stricter selection | 0.714 (10 of 14) |
| Language model as a judge | no improvement |
| Cross-encoder reranker | no improvement |
| Policy owner names the authoritative document | 1.000 (10 of 10) |

The two model-based steps failed for the same reason. Several documents state the same rule, so all of them are relevant. The question was not which text fits best, but which document has authority. That is a decision for the owner of the policies, so it became explicit data instead of a smarter model.

The last figure has a limit. The authority map covers the same small set of documents and questions that the measurement uses, so it does not predict the result for a new set of policies.

Records: [ranking](https://github.com/kefyusuf/retailops/blob/v0.4.0/planning/evidence-issue41-citation-2026-12-10.md), [judge](https://github.com/kefyusuf/retailops/blob/v0.4.0/planning/evidence-issue41-judge-2026-12-11.md), [reranker](https://github.com/kefyusuf/retailops/blob/v0.4.0/planning/evidence-issue41-crossencoder-2026-12-11.md), [authority](https://github.com/kefyusuf/retailops/blob/v0.4.0/planning/evidence-issue41-authority-2026-12-11.md).

## Measured results

| What | Result for v0.4.0 |
| --- | --- |
| Quality gates with the fake provider | [10 of 10 pass](https://github.com/kefyusuf/retailops/blob/v0.4.0/evaluations/reports/2026-12-23-v0.4.0/report.md) |
| Automated tests | [175 deterministic, 92 with a real PostgreSQL, 96 web unit, 9 in a browser](https://github.com/kefyusuf/retailops/blob/v0.4.0/planning/evidence-issue92-release-2026-12-23.md) |
| Threats mapped to tests | [12](https://github.com/kefyusuf/retailops/blob/v0.4.0/docs/security/THREAT-TEST-MAP.md) |

The current release, v0.4.1, fixes only how the containers restart. The application code is the same, so the measurements were not repeated.

The gates show that routing, access rules and recovery behave as designed. They do not show how good a live model is. A local `qwen3:8b` completed [12 of 12 cases](https://github.com/kefyusuf/retailops/blob/v0.4.0/evaluations/reports/2026-12-10-local/report.md) once, which is a small sample.

A simpler single-agent version ran on the 16 cases that apply to it and passed them all. For these tasks, several agents gave no measurable advantage.

## What is missing

- TLS, single sign-on, high availability and real load tests
- A connection to a real ERP
- A background service that settles unclear ERP results; today this is a function that tests and operators call
- A larger measurement with live models

## Run it

You need Docker. No API key is needed. The [quickstart](https://github.com/kefyusuf/retailops#quickstart) has the commands.

*Last reviewed on 28 December 2026 against [v0.4.1](https://github.com/kefyusuf/retailops/releases/tag/v0.4.1).*

<style scoped>
.shot { border: 1px solid var(--vp-c-divider); border-radius: 8px; height: auto; margin: 24px 0; }
.shot-dark { display: none; }
:global(.dark .shot-light) { display: none; }
:global(.dark .shot-dark) { display: block; }
</style>
