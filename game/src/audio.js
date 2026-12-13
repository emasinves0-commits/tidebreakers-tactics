// audio.js — tiny WebAudio bleeps, no files, mutable with M.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function blip(kind) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { move: [330, .06], hit: [160, .12], crit: [880, .18], miss: [220, .1],
                    tide: [98, .5], win: [523, .4], ability: [660, .15], death: [110, .35] };
    const [freq, dur] = notes[kind] || notes.move;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = kind === "tide" || kind === "death" ? "sawtooth" : "triangle";
    o.frequency.value = freq;
    g.gain.setValueAtTime(.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* audio is garnish, never a gate */ }
}
