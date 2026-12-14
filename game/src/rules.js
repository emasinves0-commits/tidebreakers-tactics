// rules.js — pure tactics math: movement fields, forecasts, the rising tide.
import { TERRAIN } from "./data.js";

export const W = 12, H = 9;
export const key = (x, y) => x + "," + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function tileAt(state, x, y) {
  const ch = state.rows[y][x];
  const t = TERRAIN[ch];
  const flooded = t.elev >= 0 && t.elev < state.tide;
  const blasted = state.blasted.has(key(x, y));
  return { ch, ...t, flooded, cover: blasted ? 0 : t.cover, name: flooded ? "Flooded " + t.name.toLowerCase() : t.name };
}
export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
export function isWet(state, u) {
  // Wet: standing in/near water or on a flooded tile. Chain lightning loves wet.
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = u.x + dx, y = u.y + dy;
    if (!inBoard(x, y)) continue;
    const t = tileAt(state, x, y);
    if (t.ch === "w" || t.flooded) return true;
  }
  return false;
}

// Dijkstra movement field with terrain costs; flooded tiles cost 3 and soak you.
export function moveField(state, unit) {
  const budget = unit.moveLeft;
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = queue.shift();
    if (c > cost.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = tileAt(state, nx, ny);
      if (t.ch === "w") continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass through foes
      const step = t.flooded ? 3 : t.move;
      const nc = c + step;
      if (nc > budget) continue;
      if (nc < (cost.get(key(nx, ny)) ?? 99)) {
        cost.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y));
        queue.push([nc, nx, ny]);
      }
    }
  }
  // Occupied tiles are not destinations.
  for (const u of state.units) if (u.hp > 0 && u !== unit) cost.delete(key(u.x, u.y));
  return { cost, prev };
}
export function pathTo(field, x, y) {
  const path = []; let k = key(x, y);
  while (k) { const [px, py] = k.split(",").map(Number); path.unshift({ x: px, y: py }); k = field.prev.get(k); }
  return path;
}

// Line of sight: pine stands and ruin walls block ranged shots (not the endpoints).
export function hasLoS(state, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps);
    const y = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
    const ch = state.rows[y][x];
    if ((ch === "f" || ch === "r") && !state.blasted.has(key(x, y))) return false;
  }
  return true;
}
export function canAttack(state, atk, def) {
  const d = dist(atk, def);
  if (d < 1 || d > atk.range) return false;
  if (atk.range > 1 && d > 1 && !hasLoS(state, atk, def)) return false;
  return true;
}

// Flank: an ally of the attacker standing beside the defender opens the guard.
// +15 hit, +2 damage, +10 crit — positioning you can see in the forecast before you commit.
export function flankBonus(state, atk, def) {
  const allyBeside = state.units.some(u => u.hp > 0 && u.side === atk.side && u !== atk && dist(u, def) === 1);
  return allyBeside ? { hit: 15, dmg: 2, crit: 10 } : { hit: 0, dmg: 0, crit: 0 };
}
// Threat zone: every tile inside a living foe's weapon range right now — step there and you can be hit.
// The danger overlay paints these red so a move is never a blind step into a kill.
export function threatZone(state) {
  const tiles = new Set();
  for (const foe of state.units.filter(u => u.hp > 0 && u.side === "foe")) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (Math.abs(x - foe.x) + Math.abs(y - foe.y) <= foe.range) tiles.add(key(x, y));
  }
  return tiles;
}
// The forecast panel and the resolver share this one function — preview never lies.
export function forecast(state, atk, def) {
  const ta = tileAt(state, atk.x, atk.y), td = tileAt(state, def.x, def.y);
  const reasons = [];
  let hit = atk.hit;
  if (def.marked) { hit += 25; reasons.push("marked +25"); }
  if (td.cover) { hit -= td.cover; reasons.push(td.name + " cover −" + td.cover); }
  const elevDiff = ta.elev - td.elev;
  if (elevDiff > 0) { hit += 10 * elevDiff; reasons.push("high ground +" + 10 * elevDiff); }
  if (elevDiff < 0) { hit += 10 * elevDiff; reasons.push("shooting uphill " + 10 * elevDiff); }
  if (atk.slowed) { hit -= 15; reasons.push("slowed −15"); }
  if (td.flooded) { hit += 10; reasons.push("target wading +10"); }
  const flank = flankBonus(state, atk, def);
  if (flank.hit) { hit += flank.hit; reasons.push("FLANK +15 hit +2 dmg"); }
  hit = Math.max(5, Math.min(98, hit));
  let armor = def.armor;
  const wardenNear = state.units.some(u => u.hp > 0 && u.side === def.side && u.cls === "warden" && u !== def && dist(u, def) === 1);
  if (wardenNear) { armor += 2; reasons.push("warden shield +2 armor"); }
  const dmg = Math.max(1, atk.dmg - armor) + flank.dmg;
  const crit = atk.crit + (def.marked ? 20 : 0) + flank.crit;
  const counter = def.hp > 0 && canAttack(state, def, atk)
    ? Math.max(1, Math.ceil((def.dmg - atk.armor) / 2)) : 0;
  return { hit, dmg, crit, critDmg: dmg * 2, counter, reasons, kill: dmg >= def.hp, wet: isWet(state, def), flank: flank.hit > 0 };
}

// Tide: every death is a debt. Two debts = one tide level. Low ground drowns first.
export function tideAfterDeaths(deaths) { return Math.floor(deaths / 3); }
export function floodWarning(state) {
  const next = state.tide + 1;
  const tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = TERRAIN[state.rows[y][x]];
    if (t.elev === state.tide) tiles.push({ x, y });
  }
  return { next, tiles, deathsToNext: 3 - (state.deaths % 3) };
}
export function initiative(units) {
  return units.filter(u => u.hp > 0).sort((a, b) => b.speed - a.speed || (a.side === "hero" ? -1 : 1));
}
