---
name: verify-mythos
description: Prove Mythos Atlas works by running the real web app, using it like a reader, and comparing what it shows and saves with the JSON catalog. Use for "verify mythos", "prove it works", "does this change actually work", or before calling a Mythos feature done.
---

# verify-mythos

Generated against: `ebfd379d` (chore/verify-skill from origin/main, 2026-12-29)

A claim without output from this run is unverified. Unit tests passing is not enough.
Scripts are in `.claude/skills/verify-mythos/scripts/`. Evidence goes to
`/Volumes/LizsDisk/_wt/verify-evidence/mythos/` (change it with `VERIFY_EVIDENCE_DIR`).

## Rules

- After 3 failed attempts at one step, stop. Report what you tried and what you saw.
- Never edit a check or a test to make it pass. Change one only when the check is wrong, and say so.
- Local only. Never use mythosatlas.com, paid APIs or a hosted store.

## Launch

```bash
S=.claude/skills/verify-mythos/scripts
L=/Volumes/LizsDisk/_wt/test-lock.sh   # shared machine lock for Playwright runs
node $S/app.mjs start                  # web app on port 3122, no database or API server
$L node $S/drive.mjs [word]            # feature checks, exit 1 on failure
$L node $S/walk.mjs [desktop|phone]    # rough use at 1280 and 390 wide
node $S/app.mjs stop                   # also undoes what next dev rewrote
```

Runs on this Mac only: it uses files outside the repo. Cloud sessions are not supported.
Run `pnpm install` first in a new worktree. `VERIFY_PORT` changes the port.

## Env

None needed. `app.mjs` blanks every name in `apps/web/.env.example`, so no key reaches a service.

## Feature map

Data is in `apps/web/src/data/*.json`. The browser keeps a reader's records in localStorage under
`mythos-atlas-*`. All entries below are seen in the running app (rung 5).

| Feature | Reach | Drive (`drive.mjs`) | Proof |
| --- | --- | --- | --- |
| Search | Ctrl+K | a name, an other name, a story title, nonsense | lands on the catalog entry's page; "No results" |
| Quick quiz | `/quiz/quick` | 4 right, 2 wrong, clock skipped to the end | score and saved best equal 4 |
| Mythology quiz | `/quiz` | 5 questions answered from the catalog | total, percent and saved percent match |
| Reading and progress | `/stories/*`, `/progress` | 2 stories, 1 deity | every story heading shown; counts match |
| Bookmarks | heart, `/bookmarks` | add 2, reload, remove 1 | list and saved records match |
| Myth Map | `/games/myth-map` | 3 pins near the answers, one with a hint | points match distance from `locations.json` |
| Flashcard review | `/review` | view a deity, rate 3 cards | answers right, next dates 3, 3 and 1 days |

The quiz can offer two true answers. Then the check accepts either and lists it under `ambiguous`.

## Rough-use walk (`walk.mjs`)

Double clicks (heart, pin, quiz answer, review rating), reload, Back, two tabs, a half-done quiz,
damaged saved data, symbols in search, and 9 screens checked for `NaN`, `undefined` and sideways
scroll. Then open the `rough-*.png` screenshots and look.

## Known app bugs on 2026-12-29 (these walk steps are red until fixed)

- Double-click a review rating: one card is reviewed twice (next date 8 days, not 3).
- "Next place" right after "Confirm guess" (desktop): the map stays zoomed on the last answer.
- Phone: the "Saved to Bookmarks" note starts off the left edge of the screen.

Not a walk step: a quiz question can have two true answers and mark one of them wrong.

## Not proved

Oracle chat, story practice quiz, newsletter, support and analytics (need keys). Also not driven:
memory game, relationship and personality quizzes, daily challenges, compare, atlas and graph views,
interactive stories, audio, export and backup restore, other languages, dark mode, the production
build, Safari and Firefox.

## Cleanup

Each check uses a fresh browser profile, so nothing is left behind. Run `app.mjs stop`.
