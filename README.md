# TIDEBREAKERS — every kill raises the tide that drowns your own high ground: 6 maps, 5 hero classes, 5 foe kinds, 6 upgrades, 1 rising tide

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/emasinves0-commits/tidebreakers-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/emasinves0-commits/tidebreakers-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign on Vesskar, the Drowned Ledger Coast. Command Mara (Warden), Ivo (Needle), Sella (Bellringer), Bram (Sapper) and Noor (Tidecaller) against Vesska the Ledger-Keeper and her named captains — Rook, Yara, Oss, Lume, Vane, then Vesska herself.

**The twist:** every death is a debt in Vesska's ledger. Every 2 deaths the tide rises and low ground drowns — elevation 0 first, then 1. Kill fast and you flood your own retreat; climb first and kill from the high rock. Dashed tiles flood next, flooded tiles cost 3 to cross and bite for 3 HP, and Mara can shove foes into the water she helped raise.

**Depth:** speed-based initiative queue (heroes and foes interleave), terrain cover (pine −20 hit, ruin −30), elevation (+10 hit), line of sight, counters, and combining abilities — Ivo's mark (+25 hit/+20 crit for everyone), Noor's chain lightning through WET foes, Bram's cover-blasting salt charge, Sella's slowing toll, Mara's shield aura and bash. Between maps, spend bounty gold on 6 company upgrades.

**Feel:** hover any foe for a forecast that never lies — hit %, damage, crit, counter, kill flag, and every modifier named. The fight ledger explains each miss by roll and reason ("roll 73 vs 58% — pine cover −20").

Play: open `game/index.html` in a desktop browser (no network, no build step). Mouse or WASD/arrows + Enter, Q ability, Space end turn, H help, M mute.

Source layout: `game/src/data.js` (classes/maps), `rules.js` (movement/forecast/tide math), `state.js` (turn engine/combat), `ai.js` (foe brains), `render.js` (board + HUD), `main.js` (flow/input), `audio.js` (WebAudio bleeps). `main.ts` hands `game/` + `screenshots/` to the grader with the kit dossier.
