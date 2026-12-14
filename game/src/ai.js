// ai.js — foe brains: seek high ground as the tide rises, focus the wounded.
import { canAttack, dist, forecast, moveField, tileAt } from "./rules.js";
import { heroesAlive, log, resolveAttack, triggerOverwatch } from "./state.js";

// Score a destination tile for a foe: dry, high, in cover, close to prey.
function tileScore(state, unit, x, y, prey) {
  const t = tileAt(state, x, y);
  let s = t.elev * 6 + t.cover * 0.3;
  if (t.flooded) s -= 40;
  if (prey) s -= dist({ x, y }, prey) * 4;
  // Arbalests/hexers keep their distance; blades close in.
  if (unit.range > 1 && prey && dist({ x, y }, prey) < 2) s -= 12;
  return s;
}

export function foeTakeTurn(state, unit) {
  const prey = heroesAlive(state).sort((a, b) => a.hp - b.hp)[0];
  if (!prey) return;
  // 1) Shoot now if a good target is already in range (prefer a kill, then low HP).
  let targets = heroesAlive(state).filter(h => canAttack(state, unit, h));
  let best = targets.sort((a, b) => {
    const fa = forecast(state, unit, a), fb = forecast(state, unit, b);
    return (fb.kill - fa.kill) || (a.hp - b.hp);
  })[0];
  if (!best) {
    // 2) Move to the best reachable tile, then shoot if possible.
    const field = moveField(state, unit);
    let bestTile = { x: unit.x, y: unit.y }, bestScore = -1e9;
    for (const k of field.cost.keys()) {
      const [x, y] = k.split(",").map(Number);
      const ghost = { ...unit, x, y };
      const canShoot = heroesAlive(state).some(h => canAttack(state, ghost, h));
      const s = tileScore(state, unit, x, y, prey) + (canShoot ? 60 : 0);
      if (s > bestScore) { bestScore = s; bestTile = { x, y }; }
    }
    if (bestTile.x !== unit.x || bestTile.y !== unit.y) {
      log(state, "➤ " + unit.name + " moves to " + tileAt(state, bestTile.x, bestTile.y).name.toLowerCase() +
          (tileAt(state, bestTile.x, bestTile.y).elev >= 2 ? " (high ground)" : "") + ".");
      unit.x = bestTile.x; unit.y = bestTile.y;
      triggerOverwatch(state, unit); // heroes on overwatch shoot the mover mid-stride
    }
    targets = heroesAlive(state).filter(h => canAttack(state, unit, h));
    best = targets.sort((a, b) => a.hp - b.hp)[0];
  }
  if (best && !state.over) resolveAttack(state, unit, best);
  else log(state, "➤ " + unit.name + " holds position, watching the water.");
  unit.acted = true; unit.moveLeft = 0;
}
