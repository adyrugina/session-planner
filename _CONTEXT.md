---
title: Session Planner — Context & Terminology
type: reference
status: active
created: 2026-07-05
last_updated: 2026-07-06
---

# Session Planner — Context & Terminology

Domain model for the Session Planner — Ady's local-first clone of SessionLab's agenda builder. The agreed functionality lives in [[Session-Planner/Spec|Spec]]; decisions in [[Session-Planner/_DECISIONS|_DECISIONS]].

## Terms

* **Session** = one workshop plan: title, description, optional date, start time, and an ordered timeline of items. Single-day.
* **Start time** = a single session-level field (header, default 09:00); the only timing input besides block durations.
* **Item** = a top-level entry in a session's timeline — either a Block or a Group.
* **Block** = the smallest planning unit: title, description, additional info, duration in minutes, colour.
* **Group** = a named, collapsible container of Blocks; displays the sum of its blocks' durations. Cannot contain other Groups.
* **Legend** = the single global palette: each colour paired with an Ady-defined label (defaults: Theory, Exercise, Discussion/Debriefing, Break).

## Relationships

- A **Session** contains ordered **Items**; an **Item** is exactly one of **Block** or **Group**; a **Group** contains only **Blocks** (one level deep, no nesting)
- All block times cascade from the Session's **start time** — each block starts where the previous one ends
- A **Group**'s start time is simply its first block's start time
- Each **Block** references at most one **Legend** colour; the Legend is global across all Sessions

## Flagged ambiguities

- **"Locks" / "anchors" / "conflicts" / "slack gaps"** — earlier designs let blocks (and before that, groups) be locked to fixed clock times, with conflict warnings and slack gaps. Locks were removed entirely on 2026-07-06 (see _DECISIONS). Read any mention of them in old notes as historical.
