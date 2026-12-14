# Tideledger — bank the catch, or fish the ebb

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/geeldorus/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/geeldorus/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200)
(referral: https://make.fun/r/wrkfr1gn).

**The tide lends you fish.** Every fish you land goes into the creel
unbanked. Keep fishing and the creel's freshness bonus grows — but each
new cast risks the ebb snatching the whole creel. Bank it at the dock,
or fish the ebb and lose it. That carry-or-bank decision is the game.

## What's in it

- **128 fish** — 32 species × 4 tide-variants (plain, Brine, Gilt, Moon),
  each with its own silhouette, pattern, temperament, depth band and hours
- **64 water forms** — 16 named waters from the Millpond to Leviathan
  Deep, each in 4 tide forms (dawn, noon, dusk, night) that really move
  the pay multiplier and the ebb's greed, on top of each water's own
  palette and temper
- **144 orders** from 12 buyers, **52 gear items** (10 rods, 14 baits,
  12 lures, 16 kit upgrades), **36 feats**, a 120-entry day log
- **6 named rival anglers** with readable states racing you in the daily
  contest; day/night and weather change what bites
- Cast power and depth choice, a strike window on the bite, and a
  tension fight: hold to reel in the green, ease off when the fish runs,
  leaps or sulks — strain snaps the line, slack shakes the hook
- Every landed fish is a priced four-way choice — **sell now, keep in
  the creel, enter the contest, or release for respect** — with a PLAN
  forecast line computed from live state: KEEP's expected value at the
  grown freshness multiplier against the ebb-snatch probability, versus
  SELL and BANK CREEL as certain money
- Code-drawn art and WebAudio synthesis only; no network, no build step.
  Progress saves to localStorage.

## Controls

- Hold **SPACE** (or the CAST button) to charge, release to cast
- **SPACE** on the bobber dip to strike; hold to reel, release on the run
- **1/2/3/4** sell / keep / contest / release a landed fish
- **B** bank the creel · **S** shop · **C** codex · **O** orders · **M** mute
- Click waters on the left to travel; mouse aims the cast

## Run it

Serve `game/` with any static server and open `index.html`, or hand the
entry in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed. All names, art and sounds are original.
