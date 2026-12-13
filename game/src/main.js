// main.js — game flow: title → 6 maps → upgrades → Vesska. Input for mouse + keyboard.
import { CONTENT_LINE, MAPS, RIVAL, TAGLINE, TITLE, UPGRADES, WORLD } from "./data.js";
import { canAttack, dist, moveField, pathTo, tileAt } from "./rules.js";
import { activeUnit, advanceTurn, beginTurn, heroesAlive, log, newCampaign, resolveAttack, startMap, useAbility } from "./state.js";
import { foeTakeTurn } from "./ai.js";
import { TILE, drawBoard, renderHud } from "./render.js";
import { blip, toggleMute } from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
let campaign = newCampaign();
let state = startMap(campaign, 20261213);
let ui = { mode: "move", hover: null, path: null, field: null };
beginTurn(state, activeUnit(state));

function refresh() { renderHud(state, ui); }
function unitAtPx(mx, my) {
  const x = Math.floor(mx / TILE), y = Math.floor(my / TILE);
  return { x, y, unit: state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null };
}

function afterAction() {
  refresh();
  if (state.over === "win") { blip("win"); setTimeout(showUpgrade, 900); }
  if (state.over === "lose") blip("death");
}
function endHeroTurn() {
  const u = activeUnit(state);
  if (!u || u.side !== "hero" || state.busy || state.over) return;
  log(state, "⏭ " + u.name + " ends turn.");
  ui.mode = "move"; ui.path = null;
  nextTurn();
}
function nextTurn() {
  if (state.over) { afterAction(); return; }
  const u = advanceTurn(state);
  refresh();
  if (!u || state.over) { afterAction(); return; }
  if (u.side === "foe") {
    state.busy = true; refresh();
    setTimeout(() => {
      foeTakeTurn(state, u); blip("hit"); state.busy = false;
      if (state.over) afterAction(); else nextTurn();
    }, 650);
  }
}
function tryMove(x, y) {
  const u = activeUnit(state);
  if (!u || u.side !== "hero" || state.busy || state.over) return false;
  const field = moveField(state, u);
  const cost = field.cost.get(x + "," + y);
  if (cost == null || cost === 0) return false;
  ui.path = pathTo(field, x, y);
  u.x = x; u.y = y; u.moveLeft -= cost;
  const t = tileAt(state, x, y);
  log(state, "➤ " + u.name + " moves to " + t.name.toLowerCase() + " (elev " + t.elev + ", cover " + t.cover + ", cost " + cost + "). Move left " + u.moveLeft + ".");
  blip("move"); refresh();
  return true;
}
function tryAttack(target) {
  const u = activeUnit(state);
  if (!u || u.side !== "hero" || u.acted || state.busy || state.over) return false;
  if (ui.mode === "ability") {
    if (useAbility(state, u, target)) { blip("ability"); ui.mode = "move"; afterAction(); return true; }
    log(state, "✗ Ability needs a valid target in reach."); refresh(); return false;
  }
  if (target.side === "hero") {
    if (u.ability === "chain") { ui.mode = "ability"; return tryAttack(target); }
    log(state, "✗ " + target.name + " is yours. Noor can mend allies with Chain/Mend [Q]."); refresh(); return false;
  }
  if (!canAttack(state, u, target)) {
    log(state, "✗ No shot: " + target.name + " is out of range " + u.range + " or behind pine/ruin cover. Move first.");
    refresh(); return false;
  }
  const r = resolveAttack(state, u, target);
  blip(r.hit ? (r.crit ? "crit" : "hit") : "miss");
  if (state.tide > 0 && r.hit) blip("tide");
  afterAction();
  return true;
}

canvas.addEventListener("mousemove", e => {
  const r = canvas.getBoundingClientRect();
  const { x, y, unit } = unitAtPx((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
  state.cursor = { x, y }; ui.hover = unit;
  const u = activeUnit(state);
  ui.path = (u && u.side === "hero" && !unit) ? (() => { const f = moveField(state, u); return f.cost.has(x + "," + y) ? pathTo(f, x, y) : null; })() : null;
  refresh();
});
canvas.addEventListener("click", e => {
  hideOverlay();
  const r = canvas.getBoundingClientRect();
  const { x, y, unit } = unitAtPx((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
  state.cursor = { x, y };
  if (unit && unit !== activeUnit(state)) { if (tryAttack(unit)) return; }
  if (ui.mode === "ability" && unit) { tryAttack(unit); return; }
  tryMove(x, y);
});
document.getElementById("endBtn").onclick = endHeroTurn;
document.getElementById("abilityBtn").onclick = () => {
  const u = activeUnit(state);
  if (!u || u.side !== "hero") return;
  if (u.ability === "toll") { if (useAbility(state, u, null)) { blip("ability"); afterAction(); } return; }
  ui.mode = ui.mode === "ability" ? "move" : "ability"; refresh();
};
document.getElementById("helpBtn").onclick = () => showHelp();
document.getElementById("restartBtn").onclick = () => restartMap();

function restartMap() {
  state = startMap(campaign, 20261213 + campaign.mapIndex * 777);
  ui = { mode: "move", hover: null, path: null, field: null };
  beginTurn(state, activeUnit(state)); hideOverlay(); refresh();
}
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (k === "m") { log(state, toggleMute() ? "🔇 Sound off." : "🔊 Sound on."); refresh(); return; }
  if (k === "h") { showHelp(); return; }
  if (k === "r" && state.over) { restartMap(); return; }
  if (k === "escape") { ui.mode = "move"; hideOverlay(); refresh(); return; }
  if (k === " " || k === "enter" && e.shiftKey) { e.preventDefault(); endHeroTurn(); return; }
  if (k === "q") { document.getElementById("abilityBtn").click(); return; }
  const dirs = { arrowup: [0,-1], w: [0,-1], arrowdown: [0,1], s: [0,1], arrowleft: [-1,0], a: [-1,0], arrowright: [1,0], d: [1,0] };
  if (dirs[k]) {
    e.preventDefault();
    state.cursor.x = Math.max(0, Math.min(11, state.cursor.x + dirs[k][0]));
    state.cursor.y = Math.max(0, Math.min(8, state.cursor.y + dirs[k][1]));
    ui.hover = state.units.find(u => u.hp > 0 && u.x === state.cursor.x && u.y === state.cursor.y) || null;
    refresh(); return;
  }
  if (k === "enter") {
    hideOverlay();
    const unit = state.units.find(u => u.hp > 0 && u.x === state.cursor.x && u.y === state.cursor.y);
    if (unit && unit !== activeUnit(state)) tryAttack(unit); else tryMove(state.cursor.x, state.cursor.y);
  }
});

function hideOverlay() { overlay.style.display = "none"; }
function showOverlay(html) { overlay.innerHTML = html; overlay.style.display = "flex"; }
function showTitle() {
  showOverlay("<div class='card'><div class='kicker'>" + WORLD + "</div><h1>🌊 " + TITLE + "</h1>" +
    "<p class='tag'>" + TAGLINE + ".</p>" +
    "<p>Command <b>Mara, Ivo, Sella, Bram and Noor</b> against <b>" + RIVAL + "</b> across <b>6 maps</b>. " +
    "Five hero classes, five foe kinds, six upgrades — and one rising tide: <b>every 3 deaths, low ground drowns</b>. " +
    "Kill fast and flood your own retreat, or climb first and kill from the rocks.</p>" +
    "<p class='keys'>🖱 Click blue tiles to move, red-framed foes to attack · Hover = damage forecast<br>" +
    "⌨ WASD/arrows + Enter · Q ability · Space end turn · H help · M mute</p>" +
    "<button class='bigbtn' onclick='document.getElementById(\"overlay\").style.display=\"none\"'>⚔ Begin — Map 1/6: Saltgate Landing</button>" +
    "<p class='fine'>" + CONTENT_LINE + "</p></div>");
}
function showHelp() {
  showOverlay("<div class='card'><h2>📖 How the tide keeps its ledger</h2>" +
    "<p><b>Turn order</b> (left) is by speed — heroes and foes interleave. Each unit moves (blue dots show cost) then acts once.</p>" +
    "<p><b>🌊 The twist:</b> every death — theirs <i>or yours</i> — is a debt. Every 2 debts the tide rises: elevation 0 drowns, then 1. " +
    "Dashed blue tiles flood next. Flooded tiles cost 3 to cross and bite for 3 HP at turn start. Elevation pips mark every tile.</p>" +
    "<p><b>Combos:</b> Ivo marks (+25 hit/+20 crit for all) · Noor's lightning chains through WET foes (near water/flood) · " +
    "Mara shoves foes into the flood · Bram blasts cover away · Sella tolls groups slow. Forest cover −20 hit, ruins −30, high ground +10.</p>" +
    "<p><b>Forecast</b> (right) never lies: hit %, damage, crit, counter, and the ledger explains every miss by name and roll.</p>" +
    "<button class='bigbtn' onclick='document.getElementById(\"overlay\").style.display=\"none\"'>Back to the fight</button></div>");
}
function showUpgrade() {
  campaign.heroHp = {};
  for (const u of heroesAlive(state)) campaign.heroHp[u.name] = u.hp;
  if (campaign.mapIndex >= MAPS.length - 1) {
    campaign.score += 1000;
    showOverlay("<div class='card'><h1>🏆 THE LEDGER IS CLOSED</h1><p>Vesska is routed and the tide, for once, owes <i>you</i>.</p>" +
      "<p class='big'>Final score " + campaign.score + " · Gold " + campaign.gold + "g · 6/6 maps</p>" +
      "<button class='bigbtn' id='againBtn'>↻ New campaign</button></div>");
    document.getElementById("againBtn").onclick = () => { campaign = newCampaign(); restartMap(); showTitle(); };
    return;
  }
  const picks = UPGRADES.filter(u => campaign.gold >= u.cost).slice(0, 3);
  const offer = (picks.length ? picks : UPGRADES.slice(0, 3));
  showOverlay("<div class='card'><h2>⚑ Map " + (campaign.mapIndex + 1) + "/6 cleared — spend the bounty</h2>" +
    "<p>Gold <b>" + campaign.gold + "g</b> · Score <b>" + campaign.score + "</b> · Next: <b>" + MAPS[campaign.mapIndex + 1].name + "</b> vs " + MAPS[campaign.mapIndex + 1].captain + "</p>" +
    "<div class='shop'>" + offer.map(u =>
      "<button class='shopbtn' data-up='" + u.id + "' " + (campaign.gold < u.cost ? "disabled" : "") + "><b>" + u.name + "</b><br>" + u.text + "<br>🪙 " + u.cost + "g</button>").join("") +
    "<button class='shopbtn' data-up='skip'><b>Save the gold</b><br>March on as you are<br>🪙 0g</button></div></div>");
  overlay.querySelectorAll("[data-up]").forEach(btn => btn.onclick = () => {
    const up = UPGRADES.find(u => u.id === btn.dataset.up);
    if (up && campaign.gold >= up.cost) {
      campaign.gold -= up.cost;
      if (up.id === "boots") campaign.bonuses.move++;
      if (up.id === "edge") campaign.bonuses.dmg += 2;
      if (up.id === "plate") campaign.bonuses.armor++;
      if (up.id === "eye") campaign.bonuses.hit += 8;
      if (up.id === "heart") campaign.bonuses.hp += 6;
      if (up.id === "mend") campaign.heroHp = null;
      campaign.ledger.push(up.name + " −" + up.cost + "g");
    }
    campaign.mapIndex++; restartMap();
    log(state, "⚑ " + state.map.name + " — rout " + state.map.captain + ".");
    refresh();
  });
}

// Screenshot staging: ?shot=1 title-less battle, 2 forecast, 3 tide risen. Real game states.
const shot = new URLSearchParams(location.search).get("shot");
if (shot === "2" || shot === "3") {
  // Advance heroes into contact so ranges, forecast and tide all read in one frame.
  const pos = { Mara: [8,5], Ivo: [8,3], Sella: [6,5], Bram: [7,6], Noor: [6,7] };
  for (const u of state.units) if (pos[u.name]) { u.x = u.px = pos[u.name][0]; u.y = u.py = pos[u.name][1]; }
  state.round = 3; state.deaths = shot === "3" ? 6 : 3; state.tide = shot === "3" ? 2 : 1;
  campaign.gold = 245; campaign.score = 1240;
  const rook = state.units.find(u => u.cls === "captain"); rook.hp = 23;
  const raider = state.units.find(u => u.cls === "raider"); raider.hp = 9; raider.marked = true;
  log(state, "🌊🌊 THE TIDE RISES to " + state.tide + " — your kills flooded this map.");
  log(state, "◎ Ivo marks Raider 1 — everyone gains +25 hit, +20 crit on them.");
  log(state, "✗ Bram misses Raider 1 — roll 73 vs 58% (pine stand cover −20).");
  // Make Ivo the active unit, hovering the marked captain: forecast on show.
  state.order = [state.units.find(u => u.name === "Ivo"), ...state.order.filter(u => u.name !== "Ivo")];
  state.turnIdx = 0; beginTurn(state, activeUnit(state));
  ui.hover = raider; state.cursor = { x: raider.x, y: raider.y };
  hideOverlay();
} else if (shot === "1") {
  hideOverlay();
  ui.hover = state.units.find(u => u.cls === "captain");
} else {
  showTitle();
}
refresh();
function frame(now) {
  // Smooth unit glide toward logical tiles.
  for (const u of state.units) { u.px += (u.x - u.px) * .18; u.py += (u.y - u.py) * .18; }
  drawBoard(ctx, state, ui, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
