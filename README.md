---
title: Session Planner — How to Run
type: reference
status: active
created: 2026-07-05
last_updated: 2026-07-05
---

# Session Planner — How to Run

Local-first agenda builder (SessionLab clone). Spec in [[Session-Planner/Spec|Spec]], vocabulary in [[Session-Planner/_CONTEXT|_CONTEXT]], decisions in [[Session-Planner/_DECISIONS|_DECISIONS]].

## Start

Double-click **`Session Planner.command`**. It starts the server if needed and opens http://localhost:7345 in the browser. Safe to double-click again anytime — it reuses a running server.

## Where things live

- **`data.json`** — all sessions and the colour legend, plain JSON in this folder (rides along with vault backups)
- **`data.json.bak`** — automatic last-good copy, written before every save
- **`app/`** — server (`server.js`, Node built-ins only, zero npm dependencies) and frontend (`app/public/`)
- **Log** — `/tmp/session-planner.log`

## Stop / restart

The server is tiny and idle when unused; there's no need to stop it. To stop anyway: `pkill -f "app/server.js"`. Next double-click starts it fresh.

## If the app shows "Could not load data"

`data.json` has a JSON syntax error (usually after hand-editing). Fix the file, or restore from `data.json.bak`. The app never overwrites a corrupt file.
