# TIDEBREAKERS II — every kill raises the tide that drowns your own high ground: 12 maps, 5 heroes, 8 foe kinds, 12 upgrades, flank + overwatch

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/emasinves0-commits/tidebreakers-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/emasinves0-commits/tidebreakers-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign on Vesskar, the Drowned Ledger Coast. Command Mara (Warden), Ivo (Needle), Sella (Bellringer), Bram (Sapper) and Noor (Tidecaller) against Vesska the Ledger-Keeper and her named captains across 12 maps — Rook, Yara, Oss, Lume, Vane, Cinder, Sargasso, Mortar, Tolliver, Pyre, Vault, then Vesska herself.

**The twist:** every death is a debt in Vesska's ledger. Every 3 deaths the tide rises and low ground drowns — elevation 0 first, then 1. Kill fast and you flood your own retreat; climb first and kill from the high rock. Dashed tiles flood next, flooded tiles cost 3 to cross and bite for 3 HP, and Mara can shove foes into the water she helped raise. Captains answer at half HP with a tide-nova that blasts adjacent heroes — do not crowd a captain.

**Depth:** speed initiative queue, terrain cover (pine −20, ruin −30), elevation, line of sight, counters, **flanking** (+15 hit/+2 dmg/+10 crit when an ally stands beside your target), **overwatch** reaction shots, a **threat-zone** danger overlay, **undo move**, **party XP and levels**, and combining abilities — mark, chain lightning through WET foes, cover-blasting salt charge, slowing toll, shield aura and bash. Eight foe kinds (raiders, arbalests, brutes, hexers, ash lancers, tidehounds, bombardiers, captains); between maps, spend bounty gold on 12 company upgrades.

**Feel:** hover any foe for a forecast that never lies — hit %, damage, crit, counter, flank, kill flag, every modifier named. The fight ledger explains each miss by roll and reason ("roll 73 vs 58% — pine cover −20").

Play: open `game/index.html` in a desktop browser (no network, no build step). Mouse or WASD/arrows + Enter, Q ability, O overwatch, T threat zone, U undo, Space end turn, H help, M mute.

Source layout: `game/src/data.js` (12 maps/classes/upgrades), `rules.js` (movement/flank/threat/forecast/tide math), `state.js` (turn engine/combat/party levels/overwatch/boss nova), `ai.js` (foe brains), `render.js` (board + HUD), `main.js` (flow/input), `audio.js` (WebAudio bleeps). `main.ts` hands `game/` + `screenshots/` to the grader with the kit dossier.
