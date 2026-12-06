import type { NormalizedMotionSpec } from './types.js';

export function renderMotionHtml(spec: NormalizedMotionSpec): string {
  const data = JSON.stringify(spec).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${spec.title.replace(/[<>&]/g, '')} — motion demo</title>
<style>
  :root { --bg:${spec.palette.bg}; --panel:${spec.palette.panel}; --ink:${spec.palette.ink}; --muted:${spec.palette.muted}; --line:${spec.palette.line}; --accent:${spec.palette.accent}; --accent2:${spec.palette.accent2}; --score:${spec.palette.score}; --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; --sans:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif; --ease:cubic-bezier(.16,1,.3,1); }
  * { box-sizing: border-box; }
  html, body { margin:0; background:#020617; color:var(--ink); font-family:var(--sans); }
  body { display:grid; place-items:center; min-height:100vh; padding:24px; }
  .shell { width:min(1200px,100%); }
  .frame { position:relative; width:100%; aspect-ratio:${spec.width} / ${spec.height}; overflow:hidden; border:1px solid var(--line); border-radius:20px; background:var(--bg); box-shadow:0 30px 100px rgba(0,0,0,.5); }
  .screen { position:absolute; inset:0; padding:0; }
  .bg { position:absolute; inset:0; background:radial-gradient(600px 300px at 15% 0%,rgba(163,230,53,.2),transparent 65%),radial-gradient(600px 300px at 90% 15%,rgba(34,211,238,.14),transparent 65%),linear-gradient(135deg,var(--bg),var(--panel)); }
  .grid { position:absolute; inset:0; background-image:linear-gradient(rgba(148,163,184,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.07) 1px,transparent 1px); background-size:48px 48px; mask-image:radial-gradient(circle at 50% 0%,#000 0%,transparent 75%); }
  .top { position:absolute; top:26px; left:36px; right:36px; display:flex; align-items:center; justify-content:space-between; font:600 11px/1 var(--mono); letter-spacing:.18em; text-transform:uppercase; color:var(--muted); }
  .top b { color:var(--accent); }
  .scene { position:absolute; inset:70px 60px 60px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }
  .title { font:750 68px/1 var(--mono); letter-spacing:-3px; color:var(--accent); max-width:100%; overflow-wrap:anywhere; }
  .subtitle { margin-top:18px; font-size:22px; color:var(--muted); max-width:780px; }
  .meta { margin-top:22px; font:500 12px/1.5 var(--mono); color:var(--muted); }
  .accent { width:120px; height:4px; border-radius:2px; margin-top:24px; background:linear-gradient(90deg,var(--accent),var(--accent2)); }
  .term { width:min(840px,100%); border:1px solid var(--line); border-radius:16px; overflow:hidden; background:#020617; text-align:left; }
  .term-bar { display:flex; align-items:center; gap:8px; padding:10px 14px; background:var(--panel); border-bottom:1px solid var(--line); font:500 10px/1 var(--mono); color:var(--muted); }
  .term-bar i { width:8px; height:8px; border-radius:50%; display:block; }
  .term-bar i:nth-child(1) { background:#fb7185; } .term-bar i:nth-child(2) { background:#fbbf24; } .term-bar i:nth-child(3) { background:var(--accent); }
  .term-body { padding:16px 20px; font:500 14px/1.9 var(--mono); color:#cbd5e1; }
  .term-body .prompt { color:var(--accent); } .term-body .ok { color:var(--accent); } .term-body .info { color:var(--accent2); } .term-body .muted { color:var(--muted); } .term-body .score { color:var(--score); font-weight:700; }
  .cursor { display:inline-block; width:7px; height:14px; background:var(--accent); vertical-align:-2px; margin-left:5px; animation:blink 1s steps(1) infinite; }
  @keyframes blink { 0%,49% { opacity:1; } 50%,100% { opacity:0; } }
  .stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:16px; width:min(880px,100%); }
  .stat { border:1px solid var(--line); border-radius:16px; background:rgba(11,18,32,.85); padding:22px 20px; text-align:left; }
  .stat b { display:block; font:700 38px/1 var(--mono); color:var(--accent2); }
  .stat span { display:block; margin-top:10px; font-size:12px; color:var(--muted); }
  .cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; width:min(920px,100%); text-align:left; }
  .card { border:1px solid var(--line); border-radius:16px; background:rgba(11,18,32,.85); padding:20px; }
  .card i { display:block; width:36px; height:4px; border-radius:2px; background:var(--accent); margin-bottom:14px; }
  .card h3 { margin:0 0 8px; font-size:18px; color:var(--ink); }
  .card p { margin:0; font-size:13px; line-height:1.55; color:var(--muted); }
  .score { font:750 118px/1 var(--mono); letter-spacing:-5px; color:var(--score); }
  .score small { font-size:34px; letter-spacing:-1px; color:var(--muted); }
  .grade { margin-top:8px; font-size:16px; color:var(--ink); }
  .score-bar { width:320px; height:8px; border-radius:4px; background:var(--line); margin-top:22px; overflow:hidden; }
  .score-bar i { display:block; height:100%; border-radius:4px; background:var(--score); }
  .notes { margin-top:20px; font:500 12px/1.9 var(--mono); color:var(--muted); }
  .bottom { position:absolute; left:36px; right:36px; bottom:22px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
  .progress { flex:1; height:3px; border-radius:2px; background:var(--line); overflow:hidden; }
  .progress i { display:block; height:100%; width:0; background:linear-gradient(90deg,var(--accent),var(--accent2)); }
  .dots { display:flex; gap:6px; }
  .dots i { width:6px; height:6px; border-radius:50%; background:var(--line); }
  .dots i.on { background:var(--accent); }
  .caption { font:500 10px/1 var(--mono); color:var(--muted); }
  .controls { display:flex; align-items:center; gap:12px; margin-top:14px; padding:10px 14px; border:1px solid var(--line); border-radius:12px; background:#0b1220; color:var(--muted); font:500 11px/1 var(--mono); }
  .controls button { background:transparent; border:1px solid var(--line); color:var(--ink); border-radius:8px; padding:7px 12px; cursor:pointer; font:600 11px/1 var(--mono); }
  .controls button:hover { border-color:var(--accent); color:var(--accent); }
  .controls input { flex:1; accent-color:var(--accent); }
  .freeze .controls { display:none; }
  .freeze body, body.freeze { padding:0; }
  .freeze .shell { width:${spec.width}px; }
  .freeze .frame { border-radius:0; border:0; box-shadow:none; }
  @media (max-width:700px) { .stats { grid-template-columns:repeat(2,1fr); } .cards { grid-template-columns:1fr; } .title { font-size:44px; } .score { font-size:72px; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation:none; } }
</style>
</head>
<body>
<div class="shell">
  <div class="frame">
    <div class="screen">
      <div class="bg"></div><div class="grid"></div>
      <div class="top"><span><b>●</b> ${spec.title.toUpperCase()} · MOTION</span><span id="meta"></span></div>
      <div class="scene" id="scene"></div>
      <div class="bottom"><div class="progress"><i id="progress"></i></div><div class="dots" id="dots"></div><div class="caption">${(spec.caption ?? 'Generated with docsmith motion').replace(/[<>&]/g, '')}</div></div>
    </div>
  </div>
  <div class="controls"><button id="play">Pause</button><input id="scrub" type="range" min="0" max="1000" value="0"><span id="clock">0.0s</span></div>
</div>
<script>
const spec = ${data};
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const tone = (t) => t === 'prompt' || t === 'ok' ? 'var(--accent)' : t === 'info' ? 'var(--accent2)' : t === 'score' ? 'var(--score)' : t === 'muted' ? 'var(--muted)' : 'var(--ink)';
const total = spec.duration;
const sceneAt = (t) => spec.scenes.find((item) => t >= item.start && t < item.start + item.duration) ?? spec.scenes[spec.scenes.length - 1];
const fade = (p) => Math.max(0, Math.min(1, Math.min(p / 0.08, (1 - p) / 0.08)));
function sceneHtml(item, t) {
  const scene = item.scene;
  const p = Math.max(0, Math.min(1, (t - item.start) / Math.max(0.01, item.duration)));
  const alpha = fade(p);
  const wrap = (body) => '<div style="opacity:' + alpha.toFixed(3) + ';transform:translateY(' + ((1 - alpha) * 14).toFixed(1) + 'px)">' + body + '</div>';
  if (scene.kind === 'title') {
    return wrap('<div class="title">' + esc(scene.title) + '</div><div class="subtitle">' + esc(scene.subtitle ?? spec.tagline) + '</div>' + (scene.meta ? '<div class="meta">' + esc(scene.meta) + '</div>' : '') + '<div class="accent"></div>');
  }
  if (scene.kind === 'terminal') {
    const visible = Math.max(1, Math.ceil(scene.lines.length * Math.min(1, p / 0.82)));
    const rows = scene.lines.slice(0, visible).map((line) => '<div class="' + esc(line.tone ?? 'text') + '">' + esc(line.text) + '</div>').join('');
    return wrap((scene.title ? '<div class="meta" style="margin-bottom:14px">' + esc(scene.title.toUpperCase()) + '</div>' : '') + '<div class="term"><div class="term-bar"><i></i><i></i><i></i><span>' + esc(spec.title.toLowerCase().replace(/\\s+/g,'-')) + ' — zsh</span></div><div class="term-body">' + rows + '<span class="cursor"></span></div></div>');
  }
  if (scene.kind === 'stats') {
    return wrap((scene.title ? '<div class="meta" style="margin-bottom:20px">' + esc(scene.title.toUpperCase()) + '</div>' : '') + '<div class="stats">' + scene.stats.map((stat) => '<div class="stat"><b style="color:' + tone(stat.tone) + '">' + esc(stat.value) + '</b><span>' + esc(stat.label) + '</span></div>').join('') + '</div>');
  }
  if (scene.kind === 'cards') {
    return wrap((scene.title ? '<div class="meta" style="margin-bottom:20px">' + esc(scene.title.toUpperCase()) + '</div>' : '') + '<div class="cards">' + scene.cards.map((card) => '<div class="card"><i></i><h3>' + esc(card.title) + '</h3><p>' + esc(card.body) + '</p></div>').join('') + '</div>');
  }
  if (scene.kind === 'code') {
    const rows = scene.lines.map((line, index) => '<div><span class="muted">' + String(index + 1).padStart(2, '0') + '  </span>' + esc(line) + '</div>').join('');
    return wrap((scene.title ? '<div class="meta" style="margin-bottom:14px">' + esc(scene.title.toUpperCase()) + '</div>' : '') + '<div class="term"><div class="term-bar"><i></i><i></i><i></i><span>' + esc((scene.language ?? 'code').toUpperCase()) + ' · ' + esc(spec.title.toLowerCase().replace(/\\s+/g, '-')) + '</span></div><div class="term-body">' + rows + '</div></div>');
  }
  const value = Math.round(scene.value * Math.min(1, p / 0.6));
  const grade = scene.grade ?? (value >= 90 ? 'A' : value >= 80 ? 'B' : value >= 70 ? 'C' : value >= 60 ? 'D' : 'F');
  return wrap((scene.title ? '<div class="meta" style="margin-bottom:14px">' + esc(scene.title.toUpperCase()) + '</div>' : '') + '<div class="score">' + value + '<small>/100</small></div><div class="grade">grade ' + esc(grade) + '</div><div class="score-bar"><i style="width:' + value + '%"></i></div>' + (scene.notes ? '<div class="notes">' + scene.notes.map(esc).join(' · ') + '</div>' : ''));
}
function render(t) {
  const time = Math.max(0, Math.min(total, t));
  const item = sceneAt(time);
  $('scene').innerHTML = sceneHtml(item, time);
  $('meta').textContent = spec.meta ?? (spec.width + '×' + spec.height + ' · ' + spec.fps + 'fps');
  $('progress').style.width = ((time / total) * 100).toFixed(2) + '%';
  $('dots').innerHTML = spec.scenes.map((s) => '<i class="' + (s === item ? 'on' : '') + '"></i>').join('');
  $('clock').textContent = time.toFixed(1) + 's';
  $('scrub').value = String(Math.round((time / total) * 1000));
  document.body.dataset.scene = String(spec.scenes.indexOf(item));
}
const query = new URLSearchParams(location.search);
const frozen = query.has('t');
let playing = !frozen;
let start = performance.now();
let offset = frozen ? Number(query.get('t')) || 0 : 0;
if (frozen) document.body.classList.add('freeze');
function tick(now) {
  if (!playing) return;
  const time = (offset + (now - start) / 1000) % total;
  render(time);
  requestAnimationFrame(tick);
}
$('play').textContent = playing ? 'Pause' : 'Play';
$('play').addEventListener('click', () => {
  playing = !playing;
  $('play').textContent = playing ? 'Pause' : 'Play';
  if (playing) { start = performance.now(); requestAnimationFrame(tick); }
});
$('scrub').addEventListener('input', (event) => {
  playing = false;
  $('play').textContent = 'Play';
  offset = (Number(event.target.value) / 1000) * total;
  render(offset);
});
render(offset);
if (playing) requestAnimationFrame(tick);
window.__motion = { spec, render, total };
</script>
</body>
</html>`;
}
