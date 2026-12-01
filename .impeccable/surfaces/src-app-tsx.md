---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/screens"]
---

Scope: whole app shell and all screens (home, workout, rest, results, stats, plan, settings). Mode: Operate.
Job: run a guided workout and read progress toward 15/20/25 at arm's length.

## Direction contract

THESIS: A training log set like a sports daily's results page: the three goal numbers are scorelines in huge condensed type, everything else is a strict ruled grid. Refuses the fitness-app default of rounded cards, rings and gradients.

OWN-WORLD: White newsprint ground and solid black ink at full contrast (black fields for the active set and primary actions), one cobalt accent reserved for "now" and records. League Gothic for numerals and headlines, Archivo for text and controls. 1px and 3px black rules, square corners, no shadows, no cards. Signature move: the rep ruler, a row of ticks one per goal rep, filled to the best clean set.

STORY: Owner opens the app, sees the three scorelines with rep rulers and the next session, taps start, steps through sets with a big target numeral and rest countdown, rates each set, sees records at the end.

FIRST VIEWPORT: Masthead "REP QUEST" with week and phase on one line; three full-width scoreline rows (lift name, huge best/goal numerals, rep ruler); next-session block with its exercise list and a full-width black Start button pinned above the tab bar.

FORM: pinned by owner, "Huge condensed numerals, strict grid, high contrast black/white with one accent. Feels like a sports magazine." seed: none (pinned)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
