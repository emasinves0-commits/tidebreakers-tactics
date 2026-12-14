// state.js — campaign state, map setup, turn engine, combat resolution.
import { CLASSES, HEROES, MAPS } from "./data.js";
import { canAttack, forecast, initiative, isWet, key, moveField, tileAt, tideAfterDeaths, dist } from "./rules.js";

let uid = 1;
export function makeUnit(name, cls, side, x, y, bonuses) {
  const c = CLASSES[cls];
  const u = { id: uid++, name, cls, side, x, y, hp: c.hp, maxHp: c.hp, move: c.move, range: c.range,
    dmg: c.dmg, hit: c.hit, crit: c.crit, speed: c.speed, armor: c.armor, glyph: c.glyph, color: c.color,
    ability: c.ability, moveLeft: c.move, acted: false, marked: false, slowed: false, cooldown: 0, px: x, py: y,
    overwatch: false, novaFired: false, level: 1 };
  if (side === "hero" && bonuses) {
    u.move += bonuses.move; u.dmg += bonuses.dmg; u.armor += bonuses.armor;
    u.hit += bonuses.hit; u.maxHp += bonuses.hp; u.hp += bonuses.hp; u.moveLeft = u.move;
    u.crit += bonuses.crit || 0; u.speed += bonuses.swift || 0;
    if (u.range > 1) u.range += bonuses.scope || 0;
    u.level = bonuses.level || 1;
  }
  return u;
}

export function newCampaign() {
  return { mapIndex: 0, gold: 120, score: 0, partyLevel: 1, partyXp: 0,
           bonuses: { move: 0, dmg: 0, armor: 0, hit: 0, hp: 0, crit: 0, watch: 0, ward: 0, swift: 0, scope: 0, xp: 0, level: 1 },
           heroHp: null, ledger: [], phase: "title" };
}
// Party XP: every foe felled feeds the company. 100 XP = level up: +2 dmg, +4 max HP, +4 hit for all.
export function gainPartyXp(state, amount) {
  const c = state.campaign;
  c.partyXp += Math.round(amount * (1 + 0.5 * (c.bonuses.xp || 0)));
  while (c.partyXp >= 100) {
    c.partyXp -= 100; c.partyLevel++; c.bonuses.level = c.partyLevel;
    c.bonuses.dmg += 2; c.bonuses.hp += 4; c.bonuses.hit += 4;
    for (const h of heroesAlive(state)) { h.level = c.partyLevel; h.dmg += 2; h.maxHp += 4; h.hp += 4; h.hit += 4; floater(state, h, "LEVEL " + c.partyLevel + "!", "#ffd166"); }
    log(state, "★ PARTY LEVEL " + c.partyLevel + "! +2 dmg, +4 max HP, +4 hit for every hero.");
  }
}
// Overwatch: end a hero's turn watching — the first foe to move in range eats a reaction shot.
export function setOverwatch(state, unit) {
  unit.overwatch = true; unit.acted = true;
  log(state, "👁 " + unit.name + " goes on OVERWATCH — first foe to move in range " + unit.range + " gets shot.");
  return true;
}
export function triggerOverwatch(state, mover) {
  for (const watcher of heroesAlive(state)) {
    if (!watcher.overwatch || mover.hp <= 0) continue;
    if (!canAttack(state, watcher, mover)) continue;
    watcher.overwatch = false;
    const dmg = Math.max(1, watcher.dmg - mover.armor) + (state.campaign.bonuses.watch || 0);
    mover.hp -= dmg; floater(state, mover, "overwatch −" + dmg, "#ffd166");
    log(state, "👁 OVERWATCH! " + watcher.name + " reaction-shoots " + mover.name + " for " + dmg + ".");
    checkDeath(state, mover, watcher);
  }
}

export function startMap(campaign, seed) {
  const map = MAPS[campaign.mapIndex];
  const units = [];
  const spots = [[1,1],[1,3],[1,5],[1,7],[2,4]];
  HEROES.forEach((h, i) => {
    const u = makeUnit(h.name, h.cls, "hero", spots[i][0], spots[i][1], campaign.bonuses);
    if (campaign.heroHp && campaign.heroHp[h.name] != null)
      u.hp = Math.max(1, Math.min(u.maxHp, campaign.heroHp[h.name]));
    units.push(u);
  });
  for (const [cls, x, y] of map.foes) {
    const name = cls === "captain" ? map.captain : CLASSES[cls].label + " " + (units.filter(u => u.cls === cls).length + 1);
    units.push(makeUnit(name, cls, "foe", x, y, null));
  }
  const state = { campaign, map, rows: map.rows, units, blasted: new Set(), tide: 0, deaths: 0,
    round: 1, order: [], turnIdx: 0, selected: null, mode: "move", log: [], floaters: [],
    rngState: seed || 1234567, over: null, busy: false, cursor: { x: 1, y: 1 }, hover: null };
  state.order = initiative(units);
  log(state, "⚑ " + map.name + " — " + map.objective + ".");
  log(state, "🌊 Tide 0. Every 3 deaths the tide rises and low ground drowns.");
  return state;
}

export function rng(state) {
  state.rngState = (state.rngState * 1103515245 + 12345) & 0x7fffffff;
  return state.rngState / 0x7fffffff;
}
export function log(state, text) {
  state.log.unshift(text);
  if (state.log.length > 40) state.log.pop();
}
export function activeUnit(state) {
  return state.order[state.turnIdx] || null;
}
export function heroesAlive(state) { return state.units.filter(u => u.side === "hero" && u.hp > 0); }
export function foesAlive(state) { return state.units.filter(u => u.side === "foe" && u.hp > 0); }

export function beginTurn(state, unit) {
  unit.moveLeft = Math.max(1, unit.move - (unit.slowed ? 2 : 0));
  unit.acted = false;
  if (unit.cooldown > 0) unit.cooldown--;
  const t = tileAt(state, unit.x, unit.y);
  if (t.flooded && unit.hp > 0) {
    const bite = unit.side === "hero" && state.campaign.bonuses.ward ? 1 : 3;
    unit.hp -= bite;
    floater(state, unit, "−" + bite + " tide", "#6ab0e8");
    log(state, "🌊 " + unit.name + " is caught by the tide (−" + bite + " HP). Climb!");
    checkDeath(state, unit, null);
  }
}
export function floater(state, unit, text, color) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, born: performance.now() });
}

export function checkDeath(state, unit, killer) {
  if (unit.hp > 0 || unit.dead) return false;
  unit.dead = true; unit.hp = 0;
  state.deaths++;
  const newTide = tideAfterDeaths(state.deaths);
  floater(state, unit, "✕ " + unit.name, "#ffffff");
  if (unit.side === "foe") {
    const bounty = unit.cls === "captain" ? 100 : 25;
    state.campaign.gold += bounty; state.campaign.score += bounty * 4;
    log(state, "💀 " + unit.name + " falls" + (killer ? " to " + killer.name : "") + ". Bounty +" + bounty + "g. Deaths " + state.deaths + ".");
    gainPartyXp(state, unit.cls === "captain" ? 60 : 25);
  } else {
    log(state, "💀 " + unit.name + " is down! The tide still takes its payment. Deaths " + state.deaths + ".");
  }
  if (newTide > state.tide) {
    state.tide = newTide;
    log(state, "🌊🌊 THE TIDE RISES to " + state.tide + " — elevation " + (state.tide - 1) + " drowns. Your kills flooded this map.");
    state.campaign.score += 0;
  }
  const captain = state.units.find(u => u.cls === "captain");
  if (captain && captain.hp <= 0) state.over = "win";
  else if (foesAlive(state).length === 0) state.over = "win";
  else if (heroesAlive(state).length === 0) state.over = "lose";
  return true;
}

// Resolve one attack with the shared forecast. Returns a readable verdict line.
export function resolveAttack(state, atk, def, opts = {}) {
  const f = forecast(state, atk, def);
  const roll = Math.floor(rng(state) * 100) + 1;
  atk.acted = true;
  if (roll > f.hit) {
    const why = f.reasons.length ? f.reasons.join(", ") : "clean shot, cruel luck";
    log(state, "✗ " + atk.name + " misses " + def.name + " — roll " + roll + " vs " + f.hit + "% (" + why + ").");
    floater(state, def, "MISS " + roll + ">" + f.hit, "#ffd166");
    return { hit: false, roll, f };
  }
  const critRoll = Math.floor(rng(state) * 100) + 1;
  const crit = critRoll <= f.crit;
  const dmg = crit ? f.critDmg : f.dmg;
  def.hp -= dmg;
  floater(state, def, (crit ? "CRIT −" : "−") + dmg, crit ? "#ffd166" : "#ff6b6b");
  log(state, (crit ? "★ CRIT! " : "⚔ ") + atk.name + " hits " + def.name + " for " + dmg +
      " (roll " + roll + " ≤ " + f.hit + "%" + (f.reasons.length ? "; " + f.reasons.join(", ") : "") + "). " +
      def.name + " " + Math.max(0, def.hp) + "/" + def.maxHp + " HP.");
  if (def.cls === "hexer" && atk.side === "hero") { /* hexer curse handled below on its own attacks */ }
  if (atk.cls === "hexer") { def.slowed = true; log(state, "🕸 " + def.name + " is hex-slowed (−2 move, −15 hit)."); }
  const died = checkDeath(state, def, atk);
  // Boss nova: a captain driven to half HP answers with a tide-blast on every adjacent hero, once.
  if (!died && def.cls === "captain" && !def.novaFired && def.hp <= def.maxHp / 2) {
    def.novaFired = true;
    let blasted = 0;
    for (const h of heroesAlive(state)) if (dist(h, def) <= 1) { h.hp -= 8; floater(state, h, "NOVA −8", "#f4d35e"); checkDeath(state, h, def); blasted++; }
    log(state, "💥 TIDE-NOVA! " + def.name + " at half HP blasts " + blasted + " adjacent hero(es) for 8. Do not crowd a captain.");
  }
  if (!died && !opts.noCounter && f.counter > 0 && atk.hp > 0) {
    atk.hp -= f.counter;
    floater(state, atk, "counter −" + f.counter, "#ffa07a");
    log(state, "↩ " + def.name + " counters " + atk.name + " for " + f.counter + ".");
    checkDeath(state, atk, def);
  }
  return { hit: true, crit, dmg, roll, f };
}

export function useAbility(state, unit, target) {
  // Returns true if the ability fired. Cooldown 3 turns.
  if (unit.cooldown > 0 || unit.acted) return false;
  const done = (msg) => { unit.acted = true; unit.cooldown = 3; log(state, msg); return true; };
  switch (unit.ability) {
    case "shieldbash": {
      if (!target || dist(unit, target) !== 1) return false;
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      const nx = target.x + dx, ny = target.y + dy;
      target.hp -= 4; floater(state, target, "bash −4", "#e8b34b");
      let shove = "";
      if (nx >= 0 && ny >= 0 && nx < 12 && ny < 9 && !state.units.some(u => u.hp > 0 && u.x === nx && u.y === ny)) {
        target.x = nx; target.y = ny; target.px = nx; target.py = ny;
        const t = tileAt(state, nx, ny);
        if (t.ch === "w" || t.flooded) { target.hp -= 6; shove = " — shoved into the water (−6 more)!"; }
        else shove = " — shoved back a tile.";
      }
      checkDeath(state, target, unit);
      return done("🛡 Mara shield-bashes " + target.name + shove);
    }
    case "mark": {
      if (!target) return false;
      target.marked = true; floater(state, target, "MARKED", "#7fd4c1");
      return done("◎ Ivo marks " + target.name + " — everyone gains +25 hit, +20 crit on them.");
    }
    case "toll": {
      let n = 0;
      for (const u of foesAlive(state)) if (dist(unit, u) <= 2) { u.slowed = true; u.hp -= 3; floater(state, u, "tolled −3", "#c9a7eb"); checkDeath(state, u, unit); n++; }
      return done("🔔 Sella tolls the drowned bell — " + n + " foe(s) slowed and shaken (−3).");
    }
    case "saltcharge": {
      if (!target) return false;
      const cx = target.x, cy = target.y;
      state.blasted.add(key(cx, cy));
      let hits = [];
      for (const u of state.units) if (u.hp > 0 && Math.abs(u.x - cx) + Math.abs(u.y - cy) <= 1 && u.side !== unit.side) {
        u.hp -= 7; floater(state, u, "salt −7", "#ef8354"); hits.push(u.name); checkDeath(state, u, unit);
      }
      return done("🧨 Bram's salt charge blasts " + tileAt(state, cx, cy).name + " cover away; splash hits " + (hits.join(", ") || "nobody") + " (−7).");
    }
    case "chain": {
      if (target && target.side === "hero") {
        target.hp = Math.min(target.maxHp, target.hp + 12);
        floater(state, target, "+12 mend", "#8be08b");
        return done("💧 Noor mends " + target.name + " (+12 HP).");
      }
      if (!target) return false;
      let cur = target, dmg = 9; const seen = new Set();
      while (cur && dmg >= 3) {
        cur.hp -= dmg; floater(state, cur, "⚡−" + dmg, "#6ab0e8");
        log(state, "⚡ Chain lightning strikes " + cur.name + " for " + dmg + (isWet(state, cur) ? " (wet — it leaps on)" : "") + ".");
        seen.add(cur.id); checkDeath(state, cur, unit);
        if (!isWet(state, cur)) break;
        dmg -= 3;
        cur = foesAlive(state).filter(u => !seen.has(u.id) && dist(u, target) <= 3 && isWet(state, u))
          .sort((a, b) => dist(a, target) - dist(b, target))[0] || null;
        if (cur) target = cur;
      }
      unit.acted = true; unit.cooldown = 3;
      return true;
    }
  }
  return false;
}

export function advanceTurn(state) {
  // Skip the dead; wrap into a new round with fresh initiative.
  for (let guard = 0; guard < 60; guard++) {
    state.turnIdx++;
    if (state.turnIdx >= state.order.length) {
      state.round++; state.turnIdx = 0;
      state.order = initiative(state.units);
      for (const u of state.units) { u.slowed = false; }
      log(state, "— Round " + state.round + " · Tide " + state.tide + " · " + heroesAlive(state).length + " heroes vs " + foesAlive(state).length + " foes —");
    }
    const u = activeUnit(state);
    if (u && u.hp > 0) { beginTurn(state, u); if (u.hp > 0) return u; }
    if (state.over) return null;
  }
  return null;
}
export { moveField, canAttack, forecast };
