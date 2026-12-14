// render.js — canvas board painter + DOM HUD: threat zone, flank forecast, big silhouettes, readable grid.
import { CLASSES, CONTENT_LINE } from "./data.js";
import { W, H, canAttack, floodWarning, forecast, key, moveField, threatZone, tileAt } from "./rules.js";
import { activeUnit, foesAlive, heroesAlive } from "./state.js";

export const TILE = 64;
const $ = id => document.getElementById(id);
function hash(x, y, n) { let h = (x * 374761393 + y * 668265263 + n * 974634) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }

export function drawBoard(ctx, state, ui, now) {
  ctx.clearRect(0, 0, W * TILE, H * TILE);
  const active = activeUnit(state);
  const warn = new Set(floodWarning(state).tiles.map(t => key(t.x, t.y)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = tileAt(state, x, y), px = x * TILE, py = y * TILE;
    // checkerboard + elevation lift: high ground literally stands taller and brighter
    ctx.fillStyle = (x + y) % 2 ? t.color : t.dark; ctx.fillRect(px, py, TILE, TILE);
    if (t.elev >= 2) { ctx.fillStyle = "rgba(255,240,200,.28)"; ctx.fillRect(px, py, TILE, 10); }
    ctx.fillStyle = "rgba(255,255,255,.20)"; ctx.fillRect(px, py, TILE, 3);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(px, py + TILE - 4, TILE, 4);
    // painterly speckle
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = hash(x, y, i) > .5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.08)";
      ctx.fillRect(px + hash(x, y, i + 9) * 56, py + hash(x, y, i + 20) * 56, 5, 3);
    }
    if (t.ch === "w" || t.flooded) drawWater(ctx, px, py, now, t.flooded);
    if (t.ch === "f" && !state.blasted.has(key(x, y))) drawPines(ctx, px, py, x, y);
    if (t.ch === "h") drawHill(ctx, px, py);
    if (t.ch === "r" && !state.blasted.has(key(x, y))) drawRuin(ctx, px, py, x, y);
    if (t.ch === "b") drawBeacon(ctx, px, py, now);
    if (t.ch === "~" && !t.flooded) { ctx.fillStyle = "rgba(46,111,142,.35)"; ctx.beginPath(); ctx.ellipse(px+32, py+44, 20, 7, 0, 0, 7); ctx.fill(); }
    // elevation pips: the tide ledger written on every tile
    ctx.fillStyle = "rgba(20,26,34,.55)";
    for (let i = 0; i < t.elev; i++) ctx.fillRect(px + 4 + i * 7, py + TILE - 9, 5, 5);
    if (warn.has(key(x, y)) && !t.flooded && state.tide < 2) {
      ctx.strokeStyle = "rgba(106,176,232," + (0.45 + 0.35 * Math.sin(now / 300)) + ")";
      ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6); ctx.setLineDash([]);
    }
    ctx.strokeStyle = "rgba(24,32,42,.35)"; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  }
  // threat zone (toggle T): red hatch on every tile a foe can strike next turn
  if (ui.threat) {
    for (const k of threatZone(state)) {
      const [x, y] = k.split(",").map(Number);
      ctx.fillStyle = "rgba(255,45,45,.20)"; ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = "rgba(255,70,70,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x * TILE + 8, y * TILE + TILE - 8); ctx.lineTo(x * TILE + TILE - 8, y * TILE + 8); ctx.stroke();
    }
  }
  // movement range: bold blue diamonds, never a blanket that hides the board
  if (active && active.side === "hero" && !state.over && ui.mode !== "ability") {
    const field = moveField(state, active);
    for (const [k, c] of field.cost) {
      if (c === 0) continue;
      const [x, y] = k.split(",").map(Number);
      ctx.fillStyle = "rgba(30,160,255,.42)"; ctx.beginPath();
      ctx.moveTo(x * TILE + 32, y * TILE + 10); ctx.lineTo(x * TILE + 54, y * TILE + 32);
      ctx.lineTo(x * TILE + 32, y * TILE + 54); ctx.lineTo(x * TILE + 10, y * TILE + 32); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(190,235,255,.9)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.font = "900 15px system-ui"; ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,40,80,.85)"; ctx.lineWidth = 3.5;
      ctx.strokeText(c, x * TILE + 32, y * TILE + 37); ctx.fillText(c, x * TILE + 32, y * TILE + 37);
    }
    ui.field = field;
  }
  // attackable foes get a red corner frame; hovered target a full forecast frame
  if (active && active.side === "hero" && !active.acted) {
    for (const f of foesAlive(state)) if (canAttack(state, active, f) || ui.mode === "ability") {
      ctx.strokeStyle = ui.hover === f ? "#ffd166" : "rgba(255,80,80,.9)"; ctx.lineWidth = ui.hover === f ? 4 : 2.5;
      cornerFrame(ctx, f.x * TILE + 3, f.y * TILE + 3, TILE - 6);
    }
  }
  if (ui.path && ui.path.length > 1) {
    ctx.strokeStyle = "#fff3b0"; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.beginPath();
    ui.path.forEach((p, i) => i ? ctx.lineTo(p.x * TILE + 32, p.y * TILE + 32) : ctx.moveTo(p.x * TILE + 32, p.y * TILE + 32));
    ctx.stroke();
  }
  // cursor
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
  ctx.strokeRect(state.cursor.x * TILE + 2, state.cursor.y * TILE + 2, TILE - 4, TILE - 4);
  for (const u of state.units) if (u.hp > 0) drawUnit(ctx, state, u, active, now);
  // floating combat text
  state.floaters = state.floaters.filter(f => now - f.born < 1500);
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    const age = (now - f.born) / 1500;
    ctx.globalAlpha = 1 - age; ctx.font = "900 19px system-ui";
    ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.lineWidth = 4;
    const fx = f.x * TILE + 32, fy = f.y * TILE + 8 - age * 30;
    ctx.strokeText(f.text, fx, fy); ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy);
    ctx.globalAlpha = 1;
  }
  if (state.over) {
    ctx.fillStyle = "rgba(10,16,24,.55)"; ctx.fillRect(0, 0, W * TILE, H * TILE);
    ctx.fillStyle = state.over === "win" ? "#ffd166" : "#ff6b6b";
    ctx.font = "900 54px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText(state.over === "win" ? "THE TIDE IS PAID" : "THE LEDGER CLOSES", W * TILE / 2, H * TILE / 2 - 10);
    ctx.fillStyle = "#fff"; ctx.font = "600 19px system-ui";
    ctx.fillText(state.over === "win" ? "Captain routed — choose your upgrade →" : "Your company drowns. Press R to retry the map.", W * TILE / 2, H * TILE / 2 + 28);
  }
}
function cornerFrame(ctx, x, y, s) {
  const L = 14; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x,y,1,1],[x+s,y,-1,1],[x,y+s,1,-1],[x+s,y+s,-1,-1]]) {
    ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L);
  }
  ctx.stroke();
}
function drawWater(ctx, px, py, now, flooded) {
  ctx.fillStyle = flooded ? "rgba(38,110,150,.78)" : "#2e6f8e"; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(190,235,255,.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = py + 14 + i * 18, off = Math.sin(now / 500 + i + px) * 4;
    ctx.beginPath(); ctx.moveTo(px + 6 + off, yy);
    ctx.quadraticCurveTo(px + 20 + off, yy - 6, px + 34 + off, yy);
    ctx.quadraticCurveTo(px + 46 + off, yy + 6, px + 58 + off, yy); ctx.stroke();
  }
}
function drawPines(ctx, px, py, x, y) {
  for (const [ox, oy, s] of [[18,26,1],[42,20,.8],[32,44,.9]]) {
    ctx.fillStyle = "#5a4030"; ctx.fillRect(px + ox - 2, py + oy + 8 * s, 4, 8);
    ctx.fillStyle = "#2e5d3a";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); const wdt = (15 - i * 3.5) * s, yy = py + oy + 10 * s - i * 9 * s;
      ctx.moveTo(px + ox - wdt, yy); ctx.lineTo(px + ox + wdt, yy); ctx.lineTo(px + ox, yy - 15 * s); ctx.closePath(); ctx.fill();
    }
  }
}
function drawHill(ctx, px, py) {
  ctx.strokeStyle = "rgba(70,58,44,.65)"; ctx.lineWidth = 2.5;
  for (const r of [24, 16, 8]) { ctx.beginPath(); ctx.arc(px + 32, py + 38, r, Math.PI, 0); ctx.stroke(); }
  ctx.fillStyle = "#6e5f4e"; ctx.beginPath();
  ctx.moveTo(px + 32, py + 10); ctx.lineTo(px + 40, py + 24); ctx.lineTo(px + 24, py + 24); ctx.closePath(); ctx.fill();
}
function drawRuin(ctx, px, py, x, y) {
  ctx.fillStyle = "#8d8073";
  ctx.fillRect(px + 8, py + 30, 20, 24); ctx.fillRect(px + 34, py + 18, 18, 36); ctx.fillRect(px + 14, py + 12, 12, 18);
  ctx.fillStyle = "#6f6357";
  for (let i = 0; i < 6; i++) ctx.fillRect(px + 10 + hash(x, y, i) * 40, py + 16 + hash(x, y, i + 4) * 34, 7, 3);
  ctx.strokeStyle = "rgba(40,34,28,.5)"; ctx.strokeRect(px + 8.5, py + 30.5, 20, 24); ctx.strokeRect(px + 34.5, py + 18.5, 18, 36);
}
function drawBeacon(ctx, px, py, now) {
  ctx.fillStyle = "#7a6a45"; ctx.fillRect(px + 26, py + 26, 12, 28);
  const glow = 0.6 + 0.4 * Math.sin(now / 350);
  ctx.fillStyle = "rgba(255,209,102," + glow + ")";
  ctx.beginPath(); ctx.arc(px + 32, py + 20, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff3b0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px + 32, py + 20, 15, 0, 7); ctx.stroke();
}

// Distinct silhouettes per class: shield, bow, bell, barrel, staff / blade, bolt, bulk, hood, crown.
function drawUnit(ctx, state, u, active, now) {
  const cx = u.px * TILE + 32, cy = u.py * TILE + 34;
  const bob = u === active ? Math.sin(now / 220) * 2.5 : 0;
  ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.beginPath(); ctx.ellipse(cx, cy + 20, 19, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === "hero" ? "#2ee6a8" : "#ff5252"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 7, 0, 0, 7); ctx.stroke();
  if (u === active) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy + bob, 27 + Math.sin(now / 200) * 2, 0, 7); ctx.stroke();
  }
  const body = u.side === "hero" ? u.color : u.color;
  ctx.fillStyle = body; ctx.strokeStyle = "rgba(12,18,26,.9)"; ctx.lineWidth = 3;
  const s = u.cls === "brute" || u.cls === "captain" ? 1.45 : 1.28; // big silhouettes, readable shrunk
  ctx.beginPath(); ctx.arc(cx, cy - 10 * s + bob, 11 * s, 0, 7); ctx.fill(); ctx.stroke(); // head
  ctx.fillStyle = "#ffe3c2"; ctx.beginPath(); ctx.arc(cx, cy - 9 * s + bob, 7.5 * s, 0, 7); ctx.fill(); // face
  ctx.fillStyle = "#16202c";
  ctx.beginPath(); ctx.arc(cx - 3 * s, cy - 10 * s + bob, 1.4 * s, 0, 7); ctx.arc(cx + 3 * s, cy - 10 * s + bob, 1.4 * s, 0, 7); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); // cloak/body trapezoid with a bright chest stripe
  ctx.moveTo(cx - 15 * s, cy + 21); ctx.lineTo(cx - 9 * s, cy + 1 + bob);
  ctx.lineTo(cx + 9 * s, cy + 1 + bob); ctx.lineTo(cx + 15 * s, cy + 21); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(cx - 2 * s, cy + 3 + bob, 4 * s, 16);
  ctx.fillStyle = "#16202c";
  const g = { warden: drawShield, needle: drawBow, bellringer: drawBell, sapper: drawBarrel, tidecaller: drawStaff,
              raider: drawBlade, arbalest: drawBolt, brute: drawFists, hexer: drawHood, captain: drawCrown,
              lancer: drawLance, tidehound: drawHound, bombardier: drawMortar }[u.cls];
  if (g) g(ctx, cx, cy + bob, s);
  // name + HP bar + status
  ctx.font = "800 11px system-ui"; ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(0,0,0,.8)"; ctx.lineWidth = 3.5;
  const label = u.name.split(" ")[0];
  ctx.strokeText(label, cx, cy - 24 * s + bob); ctx.fillStyle = "#fff"; ctx.fillText(label, cx, cy - 24 * s + bob);
  ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(cx - 20, cy + 22, 40, 6);
  ctx.fillStyle = u.side === "hero" ? "#59d977" : "#ff6b6b";
  ctx.fillRect(cx - 19, cy + 23, 38 * Math.max(0, u.hp / u.maxHp), 4);
  ctx.font = "800 10px system-ui"; ctx.fillStyle = "#fff";
  ctx.fillText(u.hp + "/" + u.maxHp, cx, cy + 38);
  if (u.marked) { ctx.strokeStyle = "#7fd4c1"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy - 6 + bob, 17, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 22, cy - 6 + bob); ctx.lineTo(cx + 22, cy - 6 + bob); ctx.stroke(); }
  if (u.slowed) { ctx.font = "13px system-ui"; ctx.fillText("🕸", cx + 20, cy - 14 + bob); }
  if (u.overwatch) { ctx.font = "16px system-ui"; ctx.fillText("👁", cx + 22, cy - 22 + bob); }
}
function drawLance(ctx, cx, cy) { ctx.strokeStyle = "#f2e3c9"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx+4, cy+20); ctx.lineTo(cx+26, cy-24); ctx.stroke(); ctx.fillStyle = "#e4572e"; ctx.beginPath(); ctx.moveTo(cx+26, cy-24); ctx.lineTo(cx+18, cy-12); ctx.lineTo(cx+28, cy-10); ctx.closePath(); ctx.fill(); }
function drawHound(ctx, cx, cy) { ctx.fillStyle = "#0e7c8c"; ctx.beginPath(); ctx.moveTo(cx-14, cy-18); ctx.lineTo(cx-8, cy-30); ctx.lineTo(cx-3, cy-18); ctx.moveTo(cx+3, cy-18); ctx.lineTo(cx+9, cy-30); ctx.lineTo(cx+14, cy-18); ctx.closePath(); ctx.fill(); ctx.stroke(); }
function drawMortar(ctx, cx, cy) { ctx.fillStyle = "#3b2d4d"; ctx.beginPath(); ctx.arc(cx+16, cy+8, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffd166"; ctx.font = "900 13px system-ui"; ctx.fillText("✦", cx+16, cy+13); }
function drawShield(ctx, cx, cy) { ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.moveTo(cx+8,cy-2); ctx.lineTo(cx+22,cy-2); ctx.lineTo(cx+20,cy+16); ctx.lineTo(cx+15,cy+22); ctx.lineTo(cx+10,cy+16); ctx.closePath(); ctx.fill(); ctx.stroke(); }
function drawBow(ctx, cx, cy) { ctx.strokeStyle = "#3b2d20"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx+14, cy+4, 15, -1.2, 1.2); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx+19,cy-10); ctx.lineTo(cx+19,cy+18); ctx.stroke(); }
function drawBell(ctx, cx, cy) { ctx.fillStyle = "#f4d35e"; ctx.beginPath(); ctx.arc(cx+15, cy+6, 9, Math.PI, 0); ctx.lineTo(cx+26, cy+16); ctx.lineTo(cx+4, cy+16); ctx.closePath(); ctx.fill(); ctx.stroke(); }
function drawBarrel(ctx, cx, cy) { ctx.fillStyle = "#7a4a21"; ctx.fillRect(cx+6, cy+2, 16, 18); ctx.strokeRect(cx+6, cy+2, 16, 18); ctx.fillStyle = "#ffd166"; ctx.font = "900 12px system-ui"; ctx.fillText("!", cx+14, cy+16); }
function drawStaff(ctx, cx, cy) { ctx.strokeStyle = "#3b2d20"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(cx+16, cy-20); ctx.lineTo(cx+16, cy+20); ctx.stroke(); ctx.fillStyle = "#aee2ff"; ctx.beginPath(); ctx.arc(cx+16, cy-22, 6, 0, 7); ctx.fill(); }
function drawBlade(ctx, cx, cy) { ctx.strokeStyle = "#e8eef4"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx+10, cy+14); ctx.lineTo(cx+24, cy-12); ctx.stroke(); }
function drawBolt(ctx, cx, cy) { ctx.strokeStyle = "#3b2d20"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(cx+4, cy+2); ctx.lineTo(cx+26, cy+2); ctx.moveTo(cx+18, cy-6); ctx.lineTo(cx+18, cy+10); ctx.stroke(); }
function drawFists(ctx, cx, cy, s) { ctx.fillStyle = "#5e3370"; for (const dx of [-20, 20]) { ctx.beginPath(); ctx.arc(cx+dx, cy+8, 8*s, 0, 7); ctx.fill(); ctx.stroke(); } }
function drawHood(ctx, cx, cy) { ctx.fillStyle = "#2c3e50"; ctx.beginPath(); ctx.moveTo(cx-13, cy-8); ctx.lineTo(cx, cy-26); ctx.lineTo(cx+13, cy-8); ctx.closePath(); ctx.fill(); }
function drawCrown(ctx, cx, cy) { ctx.fillStyle = "#ffd700"; ctx.beginPath(); ctx.moveTo(cx-12, cy-16); ctx.lineTo(cx-12, cy-26); ctx.lineTo(cx-4, cy-19); ctx.lineTo(cx, cy-28); ctx.lineTo(cx+4, cy-19); ctx.lineTo(cx+12, cy-26); ctx.lineTo(cx+12, cy-16); ctx.closePath(); ctx.fill(); ctx.stroke(); }

export function renderHud(state, ui) {
  const c = state.campaign, active = activeUnit(state);
  const warn = floodWarning(state);
  $("objective").textContent = "🎯 " + state.map.objective;
  $("stats").innerHTML =
    "<span>🗺 Map <b>" + (c.mapIndex + 1) + "/12</b></span><span>🔁 Round <b>" + state.round + "</b></span>" +
    "<span>⭐ Party Lv <b>" + c.partyLevel + "</b> (" + c.partyXp + "/100 XP)</span>" +
    "<span>🌊 Tide <b>" + state.tide + "</b> (rises in " + warn.deathsToNext + " death" + (warn.deathsToNext > 1 ? "s" : "") + ")</span>" +
    "<span>💀 Deaths <b>" + state.deaths + "</b></span><span>🪙 <b>" + c.gold + "g</b></span>" +
    "<span>🏆 Score <b>" + c.score + "</b></span><span>⚔ <b>" + heroesAlive(state).length + " vs " + foesAlive(state).length + "</b></span>" +
    (ui.threat ? "<span class='danger'>🔴 THREAT ZONE ON</span>" : "");
  $("tidebar").innerHTML = [0,1,2].map(i =>
    "<div class='tidepip " + (state.tide > i ? "on" : "") + "'>TIDE " + (i + 1) + "<br><small>elev " + i + " drowns</small></div>").join("");
  // initiative queue
  $("queue").innerHTML = "<h3>⏳ Turn order</h3>" + state.order.map((u, i) =>
    "<div class='qrow " + (i === state.turnIdx ? "now" : "") + (u.hp <= 0 ? " dead" : "") + "'>" +
    "<span class='dot' style='background:" + u.color + "'>" + u.glyph + "</span> " + u.name +
    " <small>spd " + u.speed + " · " + Math.max(0, u.hp) + "/" + u.maxHp + " HP</small>" +
    (i === state.turnIdx ? " ◀" : "") + "</div>").join("");
  // active unit card
  if (active) {
    const t = tileAt(state, active.x, active.y);
    $("unitcard").innerHTML = "<h3>" + (active.side === "hero" ? "🟢" : "🔴") + " " + active.name + " — " + CLASSES[active.cls].label + "</h3>" +
      "<div class='grid2'><span>HP <b>" + active.hp + "/" + active.maxHp + "</b></span><span>Move <b>" + active.moveLeft + "/" + active.move + "</b></span>" +
      "<span>Range <b>" + active.range + "</b></span><span>Dmg <b>" + active.dmg + "</b></span>" +
      "<span>Hit <b>" + active.hit + "%</b></span><span>Crit <b>" + active.crit + "%</b></span>" +
      "<span>Armor <b>" + active.armor + "</b></span><span>Tile <b>" + t.name + " (elev " + t.elev + ", cover " + t.cover + ")</b></span></div>" +
      "<p>" + CLASSES[active.cls].blurb + "</p>" +
      (active.side === "hero" ? "<p class='hint'>" + (ui.mode === "ability" ? "✨ Choose a target for the ability (Esc cancels)." :
        active.acted ? "Action spent — move, or press Space to end turn." :
        "Click a blue tile to move · click a red-framed foe to attack · hover previews damage.") + "</p>" : "<p class='hint'>Enemy turn…</p>");
  }
  // forecast
  const target = ui.hover;
  if (active && active.side === "hero" && target && target.side === "foe" && !active.acted) {
    const f = forecast(state, active, target);
    const inRange = canAttack(state, active, target);
    $("forecast").innerHTML = "<h3>🎯 Forecast: " + active.name + " → " + target.name + "</h3>" +
      (inRange ?
        "<div class='big'>" + f.hit + "% hit · " + f.dmg + " dmg" + (f.kill ? " · ☠ KILL" : "") + (f.flank ? " · ⚔ FLANK!" : "") + "</div>" +
        "<div>Crit " + f.crit + "% for " + f.critDmg + " · Counter " + (f.counter ? f.counter + " dmg" : "none") +
        (f.wet ? " · 💧 target WET (chain-ready)" : "") + "</div>" +
        "<div class='reasons'>" + (f.reasons.join(" · ") || "clean shot") + " · target " + target.hp + "/" + target.maxHp + " HP</div>" +
        "<div class='warnline'>☠ A kill is a debt: " + warn.deathsToNext + " more death(s) and the tide rises.</div>"
        : "<div class='reasons'>Out of range or no line of sight (pines/ruins block shots). Move closer — range " + active.range + ".</div>");
  } else {
    $("forecast").innerHTML = "<h3>🎯 Forecast</h3><div class='reasons'>Hover a foe to preview hit %, damage, crit, counter — and why a shot might miss. " + CONTENT_LINE + ".</div>";
  }
  $("log").innerHTML = "<h3>📜 Ledger of the fight</h3>" + state.log.slice(0, 5).map(l => "<div>" + l + "</div>").join("");
  $("abilityBtn").textContent = active && active.side === "hero"
    ? "✨ " + ({ shieldbash: "Shield-bash", mark: "Mark", toll: "Toll the bell", saltcharge: "Salt charge", chain: "Chain / Mend" }[active.ability] || "Ability") +
      (active.cooldown ? " (" + active.cooldown + ")" : " [Q]")
    : "✨ Ability";
  $("abilityBtn").disabled = !(active && active.side === "hero" && !active.acted && !active.cooldown && !state.over);
  $("endBtn").disabled = !(active && active.side === "hero" && !state.over);
}
