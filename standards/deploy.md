---
id: delivery/deploy
type: standard
title: Deploying a change to a live system
version: 1.0.0
status: enforced
owner: yusuf
applies_to:
  system: [website]
  environment: [production]
rules:
  - id: change-has-fixed-fields
    stage: request
    level: MUST
    statement: A routine change MUST arrive as named fields, not as free text.
    why: The same fields give the same result; free text has to be interpreted.
    check: {kind: automated, name: change-form}
  - id: bad-input-is-refused-first
    stage: validate
    level: MUST
    statement: Missing or wrong input MUST be refused before anything changes.
    why: A refused change costs nothing; a half-applied one has to be cleaned up.
    check: {kind: automated, name: input-check}
  - id: change-touches-only-its-target
    stage: validate
    level: MUST
    statement: An automated change MUST touch only the value it was asked to change.
    why: A tool that edits more than it says cannot be trusted without a review.
    check: {kind: automated, name: change-guard}
  - id: build-is-repeatable
    stage: build
    level: MUST
    statement: Packages, tools and build actions MUST be pinned to exact versions.
    why: Going back means building an old version again and getting the same site.
    check: {kind: automated, name: pinned-versions}
  - id: failed-check-stops-deploy
    stage: check
    level: MUST
    statement: A failed test or a broken inside link MUST stop the deploy.
    why: The live site stays as it was until the new one is known to be sound.
    check: {kind: automated, name: build-and-tests}
  - id: outside-links-answer
    stage: check
    level: SHOULD
    statement: Links to other sites SHOULD answer when the site is built.
    why: Another site being down is not a fault in this change, so it only warns.
    check: {kind: automated, name: link-report}
  - id: owner-starts-the-change
    stage: approve
    level: MUST
    statement: A deploy MUST start from the main branch, by a push or by a person pressing the button.
    why: Pressing the button is the approval, so there is no second question.
    check: {kind: automated, name: main-only}
  - id: one-deploy-at-a-time
    stage: deploy
    level: MUST
    statement: Deploys MUST run one after another, never side by side.
    why: Two at once can leave the older version live.
    check: {kind: automated, name: single-queue}
  - id: live-site-is-checked
    stage: verify
    level: MUST
    statement: After a deploy, every live file MUST equal the file that was built.
    why: A deploy that reports success can still serve old or partial pages.
    check: {kind: automated, name: live-check}
  - id: failed-live-check-rolls-back
    stage: roll back
    level: MUST
    statement: A deploy that fails its live check MUST be replaced by the last good version.
    why: The last good version is known to work, so going back is the safe default.
    check: {kind: automated, name: rollback}
  - id: every-deploy-leaves-a-record
    stage: record
    level: MUST
    statement: Every run MUST record who, what, when and which checks ran.
    why: Without a record, a failure cannot be explained later.
    check: {kind: automated, name: record}
---

# Deploying a change to a live system

These rules decide how a change reaches the website. Code applies them; no model takes part when a
deploy runs.

`scripts/test/standard.test.mjs` fails when a MUST rule names a check that does not exist, or when the
step behind a check is removed from the workflows. `release.policy.json` holds this site's own
settings, such as the sites a link may point to and how long the live check waits.

This file is meant to move to the shared standards folder in engram. Until then, this is its home.
