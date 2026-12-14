// data.js — the drowned coast of Vesskar: 12 maps, 8 foe kinds, 12 upgrades, named captains.
// Every kill raises the tide. The map you win on is the map you flood. Flank, overwatch, level up.
export const TITLE = "TIDEBREAKERS II";
export const TAGLINE = "every kill raises the tide that drowns your own high ground";
export const WORLD = "Vesskar, the Drowned Ledger Coast";
export const RIVAL = "Vesska the Ledger-Keeper";

export const TERRAIN = {
  ".": { name: "Salt flat", elev: 1, move: 1, cover: 0, color: "#e3c98f", dark: "#c8a862" },
  "~": { name: "Low marsh", elev: 0, move: 2, cover: 0, color: "#63b06b", dark: "#478a52" },
  f: { name: "Pine stand", elev: 1, move: 2, cover: 20, color: "#2f7d4f", dark: "#1f5c39" },
  h: { name: "High rock", elev: 2, move: 2, cover: 10, color: "#a89a86", dark: "#7d7060" },
  r: { name: "Ruin wall", elev: 1, move: 2, cover: 30, color: "#c4b49c", dark: "#97876e" },
  w: { name: "Open water", elev: -1, move: 99, cover: 0, color: "#1d7fb8", dark: "#14618f" },
  b: { name: "Tide beacon", elev: 2, move: 1, cover: 10, color: "#f2d06b", dark: "#c9a63e" },
  s: { name: "Ember sand", elev: 1, move: 1, cover: 0, color: "#e8a15c", dark: "#c97e3e" },
  k: { name: "Kelp shallows", elev: 0, move: 2, cover: 10, color: "#3aa08a", dark: "#2a7a68" },
};

export const CLASSES = {
  warden:    { label: "Warden",    hp: 34, move: 4, range: 1, dmg: 9,  hit: 88, crit: 5,  speed: 5, armor: 3, glyph: "W", color: "#e8b34b", ability: "shieldbash",
               blurb: "Shield-bash shoves a foe 1 tile. Allies beside Mara gain +2 armor." },
  needle:    { label: "Needle",    hp: 24, move: 5, range: 4, dmg: 8,  hit: 82, crit: 15, speed: 9, armor: 0, glyph: "N", color: "#7fd4c1", ability: "mark",
               blurb: "Mark: +25 hit and +20 crit against the marked foe for everyone." },
  bellringer:{ label: "Bellringer",hp: 26, move: 4, range: 3, dmg: 7,  hit: 84, crit: 5,  speed: 7, armor: 1, glyph: "B", color: "#c9a7eb", ability: "toll",
               blurb: "Toll: bell-blast slows every foe within 2 tiles (−2 move, −15 hit)." },
  sapper:    { label: "Sapper",    hp: 28, move: 4, range: 3, dmg: 10, hit: 78, crit: 10, speed: 6, armor: 1, glyph: "S", color: "#ef8354", ability: "saltcharge",
               blurb: "Salt charge: splash damage that blasts cover off a tile for good." },
  tidecaller:{ label: "Tidecaller",hp: 25, move: 4, range: 3, dmg: 8,  hit: 86, crit: 8,  speed: 8, armor: 0, glyph: "T", color: "#6ab0e8", ability: "chain",
               blurb: "Chain lightning leaps between WET foes. Can mend an ally instead." },
  raider:    { label: "Raider",    hp: 22, move: 5, range: 1, dmg: 8,  hit: 84, crit: 8,  speed: 8, armor: 1, glyph: "R", color: "#d95d5d", ability: "none", blurb: "Fast blade of the Ledger-Keeper." },
  arbalest:  { label: "Arbalest",  hp: 18, move: 4, range: 4, dmg: 9,  hit: 80, crit: 12, speed: 6, armor: 0, glyph: "A", color: "#b85450", ability: "none", blurb: "Bolt-thrower. Loves high rock." },
  brute:     { label: "Brute",     hp: 32, move: 3, range: 1, dmg: 12, hit: 80, crit: 5,  speed: 4, armor: 2, glyph: "U", color: "#8e44ad", ability: "none", blurb: "Slow wall of wet muscle." },
  hexer:     { label: "Hexer",     hp: 19, move: 4, range: 3, dmg: 9,  hit: 85, crit: 10, speed: 7, armor: 0, glyph: "X", color: "#5d6d7e", ability: "none", blurb: "Drowns your aim: hits slow you." },
  captain:   { label: "Captain",   hp: 42, move: 4, range: 2, dmg: 11, hit: 88, crit: 12, speed: 7, armor: 2, glyph: "★", color: "#f4d35e", ability: "bossnova", blurb: "Named rival. At half HP the captain's tide-nova blasts every hero beside them." },
  lancer:    { label: "Ash Lancer", hp: 24, move: 6, range: 2, dmg: 10, hit: 84, crit: 10, speed: 9, armor: 1, glyph: "L", color: "#e4572e", ability: "none", blurb: "Charges the flank you forgot to watch." },
  tidehound: { label: "Tidehound", hp: 17, move: 7, range: 1, dmg: 7,  hit: 88, crit: 15, speed: 10, armor: 0, glyph: "H", color: "#17a2b8", ability: "none", blurb: "Fastest teeth on the coast. Hunts the wounded." },
  bombardier:{ label: "Bombardier",hp: 20, move: 3, range: 5, dmg: 12, hit: 74, crit: 8,  speed: 5, armor: 1, glyph: "O", color: "#9b5de5", ability: "none", blurb: "Lobs salt bombs over ruin walls from range 5." },
};

export const HEROES = [
  { name: "Mara", cls: "warden" }, { name: "Ivo", cls: "needle" },
  { name: "Sella", cls: "bellringer" }, { name: "Bram", cls: "sapper" },
  { name: "Noor", cls: "tidecaller" },
];

// 12 maps, 12x9, six named captains then Vesska. Legend in TERRAIN. Heroes enter left, foes hold the right.
export const MAPS = [
  { name: "1 · Saltgate Landing", captain: "Captain Rook", objective: "Rout Captain Rook before the tide takes the landing",
    rows: ["~~..ff...h..","~....f..hh..","..r....f....","....~~....r.",".f..~~..ff..","....~~......","..h....r..f.",".hh...ff....","~~....f...h."],
    foes: [["raider",9,2],["raider",10,5],["arbalest",11,1],["captain",10,4]] },
  { name: "2 · The Pine Ledger", captain: "Captain Yara", objective: "Rout Captain Yara — the pines hide her arbalests",
    rows: ["..ff...ff.h.",".f..r.f.....","..f....ff.r.","~...~~...f..","....~~..b...",".r..~~....f.","....f...ff..",".h....r.....","..ff...h..f."],
    foes: [["raider",9,3],["arbalest",10,0],["arbalest",11,6],["hexer",10,4],["captain",11,4]] },
  { name: "3 · Ruins of Account", captain: "Captain Oss", objective: "Rout Captain Oss among the ruin walls",
    rows: ["..r..r...h..","....r....r..",".f....~~....","..r..~~..r..","....b~~.....",".r....~~.f..","....r.......","..h...r..r..","....f....h.."],
    foes: [["brute",9,4],["raider",10,2],["raider",10,6],["arbalest",11,3],["captain",11,5]] },
  { name: "4 · Marsh of Debts", captain: "Captain Lume", objective: "Rout Captain Lume — low marsh floods first, climb early",
    rows: ["~~~~..ff....","~~..~~....h.","..~~...r....",".~~..~~..f..","....b~~.....","..~~...~~...",".f..~~...r..","..~~....~~..","~~~~..h..~~."],
    foes: [["raider",8,2],["raider",9,6],["hexer",10,4],["arbalest",11,1],["brute",10,5],["captain",11,4]] },
  { name: "5 · High Rock Audit", captain: "Captain Vane", objective: "Rout Captain Vane on the high rock — elevation is armor",
    rows: ["..hh...hh...",".h..f....h..","....r..hh...",".f....f.....","..b....r..f.",".....f......",".hh...r..hh.","....f....h..","..h....ff..."],
    foes: [["arbalest",10,0],["arbalest",11,7],["raider",9,4],["hexer",10,3],["brute",10,5],["captain",11,4]] },
  { name: "6 · Ember Tollhouse", captain: "Captain Cinder", objective: "Rout Captain Cinder — her lancers charge your flank",
    rows: ["ss..ff...h..","s....f..ss..","..r....f....","....kk....r.",".f..kk..ff..","....kk......","..h....r..f.",".hh...ff....","ss....f...h."],
    foes: [["lancer",9,2],["lancer",10,6],["arbalest",11,1],["tidehound",9,4],["captain",10,4]] },
  { name: "7 · Kelp Ambush", captain: "Captain Sargasso", objective: "Rout Captain Sargasso — tidehounds hunt the wounded",
    rows: ["kk..ff...h..","k....f..kk..","..r....f....","....kk....r.",".f..kk..ff..","....kk......","..h....r..f.",".hh...ff....","kk....f...h."],
    foes: [["tidehound",9,2],["tidehound",10,6],["hexer",11,4],["lancer",9,5],["captain",11,4]] },
  { name: "8 · Bombardier's Roost", captain: "Captain Mortar", objective: "Rout Captain Mortar — bombs fall over every wall",
    rows: ["..hh...hh...",".h..f....h..","....r..hh...",".f....f.....","..b....r..f.",".....f......",".hh...r..hh.","....f....h..","..h....ff..."],
    foes: [["bombardier",11,0],["bombardier",11,8],["raider",9,4],["brute",10,5],["captain",11,4]] },
  { name: "9 · The Sunken Toll", captain: "Captain Tolliver", objective: "Rout Captain Tolliver before the toll-road drowns",
    rows: ["~~~~..ff....","~~..~~....h.","..~~...r....",".~~..~~..f..","....b~~.....","..~~...~~...",".f..~~...r..","..~~....~~..","~~~~..h..~~."],
    foes: [["lancer",8,2],["tidehound",9,6],["bombardier",11,1],["hexer",10,4],["brute",10,5],["captain",11,4]] },
  { name: "10 · Ashen Stair", captain: "Captain Pyre", objective: "Rout Captain Pyre on the ember stair — flank or burn",
    rows: ["ss.hh...ss..","s.h..f..h.s.","..r....r....",".f..ss...f..","....bss..b..","..r..ss.....",".h....f..h..","....r....f..","ss..ff...ss."],
    foes: [["lancer",9,1],["lancer",9,7],["bombardier",11,4],["arbalest",11,0],["brute",10,5],["captain",11,4]] },
  { name: "11 · The Drowned Vault", captain: "Captain Vault", objective: "Rout Captain Vault — every foe kind guards the vault",
    rows: ["~.ff...rr.h.","....r....r..",".h...~~..f..","..f..~~..r..","....b~~..b..","..r..~~.....",".f....~~.h..","....r....f..","~..ff...rr.."],
    foes: [["tidehound",9,1],["lancer",9,7],["bombardier",11,0],["hexer",10,3],["brute",10,5],["arbalest",11,8],["captain",11,4]] },
  { name: "12 · Vesska's Counting House", captain: "Vesska the Ledger-Keeper", objective: "Rout Vesska herself — her tide-nova fires at half HP. Every name is a wave.",
    rows: ["~.ff...rr.h.","....r....r..",".h...~~..f..","..f..~~..r..","....b~~..b..","..r..~~.....",".f....~~.h..","....r....f..","~..ff...rr.."],
    foes: [["lancer",9,1],["tidehound",9,7],["bombardier",11,0],["hexer",10,3],["brute",10,5],["arbalest",11,8],["captain",11,4]] },
];

export const UPGRADES = [
  { id: "boots", name: "Tide Boots", text: "+1 move for the whole company", cost: 60 },
  { id: "edge", name: "Ledger Edge", text: "+2 damage for the whole company", cost: 80 },
  { id: "plate", name: "Salt Plate", text: "+1 armor for the whole company", cost: 70 },
  { id: "mend", name: "Field Mending", text: "Heal every hero to full", cost: 50 },
  { id: "eye", name: "Beacon Eye", text: "+8 hit for the whole company", cost: 70 },
  { id: "heart", name: "Second Heart", text: "+6 max HP for the whole company", cost: 90 },
  { id: "crit", name: "Flank Doctrine", text: "+10 crit — flanking hits harder", cost: 75 },
  { id: "watch", name: "Overwatch Drill", text: "+3 overwatch reaction damage", cost: 65 },
  { id: "ward", name: "Tide Ward", text: "Flood bite halved for the company", cost: 55 },
  { id: "swift", name: "Swift Ledger", text: "+1 speed — act earlier every round", cost: 70 },
  { id: "scope", name: "Long Scope", text: "+1 range for ranged heroes", cost: 95 },
  { id: "xp", name: "Veteran Banner", text: "+50% party XP, level up faster", cost: 60 },
];
export const CONTENT_LINE = "12 maps · 5 heroes · 8 foe kinds · 12 upgrades · flank + overwatch + threat zone · 1 rising tide";
