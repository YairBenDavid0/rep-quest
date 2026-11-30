# REP QUEST

Retro arcade calisthenics app. Goal: **15 pull-ups · 20 dips · 25 push-ups**, clean form, in 12 weeks.
Installable PWA, works offline, data stays on the phone (export a save file from Settings now and then).

## Run locally
```
npm install
npm run dev      # http://localhost:5173 (also on your LAN IP for phone testing)
npm test         # training engine + game logic tests
npm run build
```

## Put it on your Android phone (GitHub Pages)
1. Create an empty GitHub repo (e.g. `rep-quest`) and push this folder to its `main` branch.
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. The `Deploy to GitHub Pages` workflow builds and publishes to `https://<you>.github.io/rep-quest/`.
4. Open that URL in Chrome on the phone → ⋮ menu → **Install app** (or Add to Home screen).

## How the program works
- Day 1 baseline test sets your tested max (TM) for each lift.
- World 1 (wk 1–4) volume · World 2 (wk 5–8) weighted strength · World 3 (wk 9–12) ladders, EMOMs, circuits.
- Weeks 4 and 8 end with a boss fight (re-test → new TM); week 12 is the final boss.
- Hit every set of an exercise clean → next time +1 rep (or +2.5 kg). Two misses in a row → step back.
- Only CLEAN sets count for records. New records damage the bosses (boss HP = reps still missing).

Code map: `src/program` (exercises, plan, progression) · `src/game` (XP, bosses, badges) · `src/screens` · `src/db` (IndexedDB).
