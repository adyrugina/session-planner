---
title: Session Planner — Decision Log
type: reference
status: active
created: 2026-07-05
last_updated: 2026-07-06
---

# Session Planner — Decision Log

Significant decisions, newest first. Each entry records what was decided and why, so the reasoning doesn't have to be reconstructed (or re-argued) later.

## 2026-07-06 — Locks removed entirely; one session-level start time

**Status:** decided (supersedes 2026-07-05 "first block's lock is the session start")

Block-level locks (fixed clock times mid-session) are gone — in practice they complicated the model instead of clarifying it: the always-locked-first-block invariant, anchor inheritance on reorder/delete, conflict warnings, and slack gaps all existed to serve them. The session now has a single **start time** field in the header (default 09:00); every block simply starts where the previous one ends. Consequences: no conflicts or slack gaps (there is nothing to conflict with), block times are display-only, and "aim at a hard finish" is read off the header summary chip rather than enforced. Existing data migrates automatically on load (first block's lock → session `startTime`; all `lockedAt` fields stripped). If mid-session anchors are ever wanted again, the superseded entries below record the semantics that were tried.

## 2026-07-05 — No header start/target times; the first block's lock is the session start

**Status:** superseded 2026-07-06 (locks removed entirely; the header start time field is back)

Header-level "Starts" and "Target end" inputs removed — they duplicated lock semantics and created two sources of truth. The first block of a session is **always locked**: that lock is the session start, editable by clicking its time, never removable. When a structural change (reorder/delete) makes a different block first, it inherits an anchor computed so **existing locks never move** (next downstream lock − intervening durations; with no downstream lock, its previous start). Target end is gone: to aim at a hard finish, lock the closing block — overruns then warn in red like any lock conflict. The header keeps a computed summary chip ("14:00 → 16:45 · 2h 45m"). Existing data migrates automatically on load (startTime → first block's lock).

## 2026-07-05 — Zero-dependency stack (Node built-ins + vanilla ES modules)

**Status:** decided (implemented)

The app is a dependency-free Node server (`app/server.js`, http/fs only) serving a vanilla ES-module frontend (`app/public/`) — no npm install, no build step, no node_modules. **Why:** the tool is used once every few weeks and must keep working for years; a Vite/React toolchain (the earlier loose recommendation) adds a build pipeline that can rot between uses. Fonts (Familjen Grotesk, IBM Plex Sans/Mono) are vendored locally so the app works offline. Server port: 7345.

## 2026-07-05 — Timeline never auto-adjusts durations

**Status:** decided (lock-conflict specifics moot since 2026-07-06 — locks removed; the principle that the tool never rewrites Ady's durations stands)

When content overflows past a locked block's time, the planner warns (red, with overflow amount) and does nothing else; underruns show as visible slack gaps. Ady's durations are never rewritten by the tool — the value of a lock is surfacing the conflict so Ady decides what to cut. Do not "fix" this later by adding auto-compress or anchor-pushing; both were considered and rejected.

## 2026-07-05 — Local server with JSON on disk, launched on demand

**Status:** decided

Data lives in a plain JSON file inside this folder, served by a tiny local server started via a double-clickable `.command` launcher. **Options considered:** browser IndexedDB (rejected — data invisible, tied to one browser profile, lost on browser-data clear); always-on launchd service (rejected — tool is used once every few weeks, no need for a permanent background process). Plans stay as visible files that ride along with vault backups and keep Markdown export trivial later.

## 2026-07-05 — MVP scope boundaries

**Status:** decided

The MVP is the agenda builder only, single-user, single-day. Explicitly out: multi-day sessions (too complex for now — will be days-as-first-class-containers if added), print/PDF view, methods library, templates, and all collaboration/sharing/accounts. These are deliberate no's from the 2026-07-05 grill, not omissions. This is a personal tool for Ady, not a Product Makers community product — it lives under 08-Learn-Develop.
