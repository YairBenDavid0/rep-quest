# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner, training at home or in a gym with a pull-up bar, dip bars, resistance bands and a weight vest/belt. Intermediate level at start (roughly 5–9 pull-ups, 8–14 dips, 13–19 push-ups). Uses the app on an Android phone during workouts: glancing at it between sets, tapping with sweaty hands, often at arm's length.

## Product Purpose

A personal training app that gets the owner to 15 pull-ups, 20 dips and 25 push-ups in one set each, all with clean form, in about 12 weeks. Success is hitting those three numbers with strict form.

## Positioning

The plan is built from the owner's own tested maxes and adjusts itself: a set only counts when the owner rates it clean, and only clean sets move the targets and records.

## Operating Context

Three sessions a week, about 45 minutes. A session is a guided list of sets with rest timers, timed holds and a tempo guide for slow negatives. The phone sits nearby or on the floor between sets. Installed as a PWA from GitHub Pages, works offline.

## Capabilities and Constraints

- 12-week program in three phases (volume, weighted strength, endurance) with re-tests in weeks 4, 8 and 12; Day 1 is a baseline max test.
- Auto-progression: +1 rep or +2.5 kg after a session where every set of an exercise was clean; step back after two misses in a row.
- Logging per set: reps (or seconds), form rating (clean, sloppy, fail).
- Records, weekly streak (3 sessions a week), progress charts, session log, exercise swaps, settings, JSON export/import.
- All data stays on the device (IndexedDB). No accounts, no server.
- Editable goals (default 15/20/25), kg or lb.

## Brand Commitments

- Name: REP QUEST (kept from v1).
- No gamification: no bosses, XP, levels or badges (owner removed them 2026-12-01). Records and streak stay.

## Product Principles

- Clean form over more reps: the app never rewards a sloppy set.
- Readable mid-workout: the next action and the number that matters are legible at arm's length.
- The plan does the thinking; the owner only lifts and rates.
- Personal and private: nothing leaves the phone unless the owner exports it.

## Accessibility & Inclusion

Large tap targets for sweaty hands; strong contrast for bright gym lighting; respects reduced motion.
