---
title: Session Planner — Agreed MVP Spec
type: reference
status: active
created: 2026-07-05
last_updated: 2026-07-06
---

# Session Planner — Agreed MVP Spec

A local-first, single-user clone of SessionLab's agenda builder, for Ady's workshop planning. Functionality agreed in the 2026-07-05 grill session. Vocabulary in [[Session-Planner/_CONTEXT|_CONTEXT]], decisions in [[Session-Planner/_DECISIONS|_DECISIONS]]. Visual reference: `reference-layout.png` (Ady's real SessionLab "Product Jam" session — replicate this layout).

## MVP

### Session
- Fields: title, short description, optional session date, **start time** (header field, default 09:00)
- **No locks** (revised 2026-07-06): block-level locks removed as over-complicated. The header start time is the single timing input; header also shows a computed summary chip ("14:00 → 16:45 · 2h 45m")
- Auto-tracked last-edited timestamp
- Single-day only (multi-day deliberately cut — see decisions)

### Timeline structure
- Ordered list of items; an item is a **block** or a **group** (mixed, one level — groups contain only blocks, no nesting)
- All start/end times auto-calculate cascading from the session start time — each block starts where the previous one ends; times are display-only

### Blocks
- Fields: title, description, additional info, duration (minutes), colour
- Description supports lightweight formatting: lines starting `- ` render as bullets (no rich-text editor)
- Drag to reorder (within and between groups); inline edit; duplicate; delete; quick ±5 min adjust

### Groups
- Named, collapsible container of blocks (chevron)
- Header shows start time (= first block's time) and total duration of contained blocks, e.g. "(1h 15m)"
- Blocks rendered inside a light tinted band (as in reference screenshot)

### Colour legend
- One **global** editable legend: each colour has an Ady-defined label; shown at the top of the plan
- Defaults (from Ady's SessionLab setup): blue = Theory, green = Exercise, red = Discussion/Debriefing, yellow = Break
- Colour renders as a thin vertical bar left of the block title; grey when unset

### Layout (replicate reference screenshot)
- Table-style rows; columns: TIME (start time stacked over duration) | TITLE AND DESCRIPTION | ADDITIONAL INFO
- Person/assignee column from SessionLab: dropped
- Session header: title + short description; legend row below

### Sessions home screen
- Flat list of all sessions, sorted by last edited
- Create, rename, duplicate, delete
- Everything auto-saves

### Storage & launch
- Tiny local server; data in a plain JSON file on disk in this folder
- Started via a double-clickable `.command` launcher that starts the server (if not running) and opens the browser tab
- No accounts, no login

## v1.1 candidates (agreed, not first)
- Parallel tracks/columns
- Attach files/links to blocks
- Undo/redo
- Markdown export (data is already on disk)
- Multi-day sessions (model days as first-class containers when it comes)

## Out of scope
- Print/PDF view
- Methods library, templates
- Collaboration, sharing, comments, accounts, multi-user
