---
description: 'The first release of a Go REST API: a tag-driven pipeline, an image on GHCR and a free demo host, as it worked in August 2026.'
---

# From tag to traffic: releasing v1.0.0 and hosting the demo

*go-rest-api · release engineering · ~5 min read*

::: info Update, December 2026
This post describes the setup of August 2026. The Render demo, its blueprint and the scheduled ping were [removed in September 2026](https://github.com/kefyusuf/go-rest-api/commit/2bfb41a9). The API now runs locally with Docker.
:::

A repository with CI badges tells you the code is tested. It does not tell you anyone ever shipped it. To close that loop for [go-rest-api](/projects/go-rest-api), I cut the first release and put a live instance behind it — here is the whole path, which costs exactly zero dollars.

## Tag → image

The release workflow was already in place from the delivery-platform layer: pushing a `v*.*.*` tag builds a multi-platform image with Buildx and pushes it to GHCR. First run:

```bash
git tag -a v1.0.0 -m "First stable release"
git push origin v1.0.0
```

Two details worth knowing:

- The version extraction strips the prefix (`${GITHUB_REF#refs/tags/v}`), so published tags are `1.0.0` and `latest` — not `v1.0.0`. Anyone scripting pulls against `v`-prefixed tags will get a `manifest unknown`.
- New container packages land **private by default**, even in public repos. Making the package public is a one-click settings change — but until you do it, anonymous `docker pull` fails while CI (authenticated) works fine, which is exactly the confusing state you want to avoid leaving public examples in.

## Blueprint → instance

Rather than pointing Render at the Dockerfile, the demo deploys **from the published image** via a committed [render.yaml](https://github.com/kefyusuf/go-rest-api/blob/ff76d510/render.yaml):

```yaml
services:
  - type: web
    name: go-rest-api-demo
    runtime: image
    image:
      url: ghcr.io/kefyusuf/go-rest-api/api:latest
    plan: free
    healthCheckPath: /health/live
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: go-rest-api-db
          property: connectionString
      - key: JWTSecret
        generateValue: true
      - key: APP_ENV
        value: production

databases:
  - name: go-rest-api-db
    databaseName: go_lang
    plan: free
```

The app reads migrations at boot (`RunMigrations` runs before listen), so no separate migrate job exists — the container comes up, migrates, and starts serving.

## Smoke testing the result

Health probes answered immediately, then a full flow: register → login → `/me` with the bearer token → a wrong-password login correctly rejected with the standard error envelope → Swagger UI reachable.

And one *unexpected* result — `GET /users` answering anonymously — which turned into [layer fourteen](/blog/twelve-layers). A smoke test against a real deployment found what twelve reviewed layers had missed.

## Keeping it warm

Render's free tier sleeps after fifteen idle minutes; the first visitor pays a cold start. A scheduled GitHub Actions job pings `/health/live` every five minutes so portfolio visitors mostly skip that wait. Trade-offs worth stating honestly:

- Scheduled workflows can be delayed a few minutes under load — this is warmth, not an SLA.
- GitHub auto-disables cron workflows after 60 days without repo activity.
- It is a hack that trades free compute minutes for latency; the honest production answer is a paid always-on instance.

## Totals

Release pipeline exercised, image published publicly, blueprint committed so anyone can redeploy their own instance, demo smoke-tested, monitoring wired. Bill: $0.

- Case study: [/projects/go-rest-api](/projects/go-rest-api)
