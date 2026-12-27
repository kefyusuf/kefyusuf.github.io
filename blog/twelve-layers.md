---
description: Why every feature of a Go REST API landed on its own branch and pull request, and what a smoke test of the live demo found.
---

# Shipping an API in twelve reviewable layers

*go-rest-api · design process · ~6 min read*

::: info Update, December 2026
This post describes the project in August 2026. The table in the repository now numbers the layers 0 to 14, and the public demo was removed in September 2026. The current state is in the [case study](/projects/go-rest-api).
:::

Most portfolio APIs are a snapshot. You clone the repo, see the finished result, and take the architecture on faith. What you cannot see is *why*: which decisions came first, what broke, what got reversed. The reasoning — the part that actually transfers to your next project — is invisible.

[go-rest-api](/projects/go-rest-api) is my attempt to keep that reasoning inspectable: the API grows **one layer at a time**, every layer lands on its own branch through its own pull request, and the branches are kept forever.

## The mechanics

The rules are simple:

1. Each layer adds exactly one production concern — nothing else rides along.
2. The layer lands as a pull request with its own review and diff.
3. `main` always stays deployable; the layer table in the README maps every row to a live branch and PR.

Anyone can `git checkout layer/03-auth-jwt` and read the codebase at the exact moment authentication was introduced — before caching existed, before rate limiting existed. It reads like the design process it was.

## What the layers taught

Condensing twelve layers into one paragraph each would be its own post; three examples of the kind of thing each step surfaced:

**API consistency (layer 1) came before auth.** Fixing the error envelope, validation details, list pagination and status codes on a small surface is easy; doing it after every route exists is a migration. Sequencing matters more than most "clean architecture" diagrams admit.

**Server hardening (layer 2b) is where demos become services.** Timeouts, graceful shutdown, panic recovery and body limits are unglamorous, untestable-by-screenshot concerns — exactly why they deserved a dedicated review instead of being sprinkled in "later".

**Idempotency (layer 8) is a client-experience feature.** Retried POSTs are not an edge case; they are the default behaviour of mobile networks. An `Idempotency-Key` middleware with memory and Redis stores turned duplicate submissions into replays.

## The demo twist: how layer fourteen happened

After twelve layers merged, the API went live on Render and I ran a smoke test against it — register, login, call `/me`, check the error contract.

One result stood out:

```
GET /users   → 200
```

Anonymous. No token. The full user list — emails included. Every auth layer had guarded `/me` and the session routes, but the baseline CRUD endpoints predated them and were never wired behind the middleware. Twelve reviewed layers and the gap survived all of them, because each layer's diff was scoped to *its own* concern.

That discovery became [layer fourteen](https://github.com/kefyusuf/go-rest-api/pull/30): all `/users` operations now require a valid access token (with a deliberate note on why ownership rules belong to a future roles layer). The fix took one evening. Finding it took a live demo.

Which is the real argument for this whole structure: layers make regressions *attributable*, and shipping makes them *visible*. Neither alone would have caught it.

## Try it

- Repository: [github.com/kefyusuf/go-rest-api](https://github.com/kefyusuf/go-rest-api)
- Case study: [/projects/go-rest-api](/projects/go-rest-api)
