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
  :root { --bg:${spec.palette.bg}; --panel:${spec.palette.panel}; --ink:${spec.palette.ink}; --muted:${spec.palette.muted}; --line:${spec.palette.line}; --accent:${spec.palette.accent}; --accent2:${spec.palette.accent2}; --score:${spec.palette.score}; --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; --sans:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif; }
  * { box-sizing: border-box; }
  html, body { margin:0; background:#020617; color:var(--ink); font-family:var(--sans); }
  body { display:grid; place-items:center; min-height:100vh; padding:24px; }
  .shell { width:min(1200px,100%); }
  .frame { position:relative; width:100%; aspect-ratio:${spec.width} / ${spec.height}; overflow:hidden; border:1px solid var(--line); border-radius:22px; background:var(--bg); box-shadow:0 40px 120px rgba(0,0,0,.6); }
  .screen { position:absolute; inset:0; }
  .bg { position:absolute; inset:0; background:radial-gradient(700px 420px at 12% -10%,rgba(163,230,53,.22),transparent 60%),radial-gradient(700px 420px at 92% 0%,rgba(34,211,238,.16),transparent 60%),radial-gradient(600px 400px at 50% 110%,rgba(244,114,182,.10),transparent 60%),linear-gradient(145deg,var(--bg),var(--panel)); }
  .grid { position:absolute; inset:0; background-image:linear-gradient(rgba(148,163,184,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.06) 1px,transparent 1px); background-size:56px 56px; mask-image:radial-gradient(circle at 50% 0%,#000 0%,transparent 78%); }
  .orb { position:absolute; width:520px; height:520px; border-radius:50%; filter:blur(100px); opacity:.22; background:var(--accent); top:-200px; right:-160px; }
  .orb.two { width:420px; height:420px; left:-180px; bottom:-200px; top:auto; right:auto; background:var(--accent2); opacity:.14; }
  .vignette { position:absolute; inset:0; background:radial-gradient(circle at 50% 45%,transparent 40%,rgba(2,6,23,.55) 100%); }
  .top { position:absolute; top:28px; left:38px; right:38px; display:flex; align-items:center; justify-content:space-between; gap:16px; font:600 11px/1 var(--mono); letter-spacing:.16em; text-transform:uppercase; color:var(--muted); }
  .brand { display:flex; align-items:center; gap:9px; } .brand-dot { width:8px; height:8px; border-radius:50%; background:var(--accent); box-shadow:0 0 18px var(--accent); }
  .slash { color:var(--line); } .right { display:flex; align-items:center; gap:14px; } .right .idx { color:var(--ink); }
  .scene { position:absolute; inset:92px 64px 84px; display:flex; flex-direction:column; justify-content:center; align-items:center; }
  .scene-inner { width:100%; text-align:center; }
  .kicker { font:600 11px/1 var(--mono); letter-spacing:.18em; text-transform:uppercase; color:var(--muted); margin-bottom:18px; }
  .display { font:800 92px/0.92 var(--sans); letter-spacing:-.055em; background:linear-gradient(100deg,var(--ink),var(--ink) 55%,var(--accent)); -webkit-background-clip:text; background-clip:text; color:transparent; overflow-wrap:anywhere; }
  .sub { margin:18px auto 0; max-width:760px; font-size:22px; line-height:1.35; color:var(--muted); }
  .title-foot { display:flex; align-items:center; justify-content:center; gap:14px; flex-wrap:wrap; margin-top:26px; }
  .pill { display:inline-flex; align-items:center; gap:7px; border:1px solid rgba(163,230,53,.35); background:rgba(163,230,53,.08); color:var(--accent); border-radius:999px; padding:7px 12px; font:600 11px/1 var(--mono); }
  .meta { font:500 11px/1.5 var(--mono); color:var(--muted); }
  .window { width:min(860px,100%); border:1px solid var(--line); border-radius:16px; overflow:hidden; background:#020617; text-align:left; box-shadow:0 24px 80px rgba(0,0,0,.45); }
  .window-bar { display:flex; align-items:center; gap:8px; padding:11px 14px; background:rgba(14,23,40,.95); border-bottom:1px solid var(--line); font:500 10px/1 var(--mono); color:var(--muted); }
  .window-bar i { width:8px; height:8px; border-radius:50%; display:block; } .window-bar i:nth-child(1) { background:#fb7185; } .window-bar i:nth-child(2) { background:#fbbf24; } .window-bar i:nth-child(3) { background:var(--accent); }
  .window-bar span { margin-left:6px; } .window-bar .live { margin-left:auto; color:var(--accent); }
  .term-body { padding:18px 20px; font:500 15px/1.85 var(--mono); color:#cbd5e1; min-height:220px; }
  .term-body .prompt { color:var(--accent); } .term-body .ok { color:var(--accent); } .term-body .info { color:var(--accent2); } .term-body .muted { color:var(--muted); } .term-body .score { color:var(--score); font-weight:700; }
  .cursor { display:inline-block; width:8px; height:16px; background:var(--accent); vertical-align:-3px; margin-left:5px; animation:blink 1s steps(1) infinite; }
  @keyframes blink { 0%,49% { opacity:1; } 50%,100% { opacity:0; } }
  .stat-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; width:min(920px,100%); text-align:left; }
  .stat { border:1px solid var(--line); border-radius:14px; background:rgba(11,18,32,.82); padding:20px 18px; overflow:hidden; }
  .stat-value { font:800 44px/1 var(--sans); letter-spacing:-.04em; }
  .stat-label { margin-top:10px; font:500 12px/1.4 var(--mono); color:var(--muted); text-transform:uppercase; letter-spacing:.08em; }
  .stat-bar { margin-top:16px; height:4px; border-radius:2px; background:var(--line); overflow:hidden; } .stat-bar i { display:block; height:100%; background:linear-gradient(90deg,var(--accent),var(--accent2)); }
  .card-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; width:min(940px,100%); text-align:left; }
  .card { border:1px solid var(--line); border-radius:14px; background:rgba(11,18,32,.82); padding:20px; }
  .card-icon { width:34px; height:34px; border-radius:9px; display:grid; place-items:center; border:1px solid var(--line); color:var(--accent); font:600 11px/1 var(--mono); margin-bottom:14px; }
  .card h3 { margin:0 0 8px; font-size:18px; letter-spacing:-.02em; } .card p { margin:0; font-size:13px; line-height:1.55; color:var(--muted); }
  .code-body { padding:16px 0; font:500 13px/1.7 var(--mono); color:#cbd5e1; min-height:220px; }
  .code-line { display:flex; gap:16px; padding:0 20px; } .code-line .ln { color:#475569; user-select:none; width:22px; text-align:right; }
  .tok-key { color:var(--accent); } .tok-str { color:var(--accent2); } .tok-num { color:var(--score); }
  .score-wrap { position:relative; width:230px; height:230px; display:grid; place-items:center; }
  .ring { position:absolute; inset:0; width:100%; height:100%; } .ring-bg { fill:none; stroke:var(--line); stroke-width:8; }
  .ring-fg { fill:none; stroke:var(--score); stroke-width:8; stroke-linecap:round; filter:drop-shadow(0 0 14px var(--score)); }
  .score-num { font:800 92px/1 var(--sans); letter-spacing:-.06em; color:var(--score); } .score-num small { font-size:26px; letter-spacing:-.02em; color:var(--muted); }
  .grade { margin-top:12px; font:600 13px/1 var(--mono); color:var(--ink); text-transform:uppercase; letter-spacing:.14em; } .grade b { color:var(--score); }
  .score-bar { width:320px; height:8px; border-radius:4px; background:var(--line); margin-top:22px; overflow:hidden; } .score-bar i { display:block; height:100%; background:var(--score); border-radius:4px; box-shadow:0 0 18px var(--score); }
  .notes { margin-top:18px; font:500 11px/1.8 var(--mono); color:var(--muted); }
  .bottom { position:absolute; left:38px; right:38px; bottom:24px; display:flex; align-items:center; gap:16px; font:500 10px/1 var(--mono); color:var(--muted); }
  .progress { flex:1; height:3px; border-radius:2px; background:var(--line); overflow:hidden; } .progress i { display:block; height:100%; width:0; background:linear-gradient(90deg,var(--accent),var(--accent2)); }
  .dots { display:flex; gap:6px; } .dots i { width:6px; height:6px; border-radius:50%; background:var(--line); } .dots i.on { background:var(--accent); box-shadow:0 0 10px var(--accent); }
  .caption { white-space:nowrap; } .clock { color:var(--ink); }
  .controls { display:flex; align-items:center; gap:12px; margin-top:14px; padding:10px 14px; border:1px solid var(--line); border-radius:12px; background:#0b1220; color:var(--muted); font:500 11px/1 var(--mono); }
  .controls button { background:transparent; border:1px solid var(--line); color:var(--ink); border-radius:8px; padding:7px 12px; cursor:pointer; font:600 11px/1 var(--mono); } .controls button:hover { border-color:var(--accent); color:var(--accent); }
  .controls input { flex:1; accent-color:var(--accent); }
  body.freeze { padding:0; background:var(--bg); } body.freeze .shell { width:${spec.width}px; } body.freeze .frame { border-radius:0; border:0; box-shadow:none; } body.freeze .controls { display:none; }
  @media (max-width:700px) { .display { font-size:56px; } .stat-grid { grid-template-columns:repeat(2,1fr); } .card-grid { grid-template-columns:1fr; } .score-wrap { width:180px; height:180px; } .score-num { font-size:68px; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation:none; } }
</style>
</head>
<body>
<div class="shell">
  <div class="frame">
    <div class="screen">
      <div class="bg"></div><div class="grid"></div><div class="orb"></div><div class="orb two"></div><div class="vignette"></div>
      <div class="top"><div class="brand"><span class="brand-dot"></span><span>Awesome README</span><span class="slash">/</span><span>Motion</span></div><div class="right"><span class="idx" id="scene-index">01 / 05</span></div></div>
      <div class="scene" id="scene"></div>
      <div class="bottom"><div class="progress"><i id="progress"></i></div><div class="dots" id="dots"></div><div class="caption">${(spec.caption ?? 'Generated with Awesome README motion').replace(/[<>&]/g, '')}</div><div class="clock" id="clock">0.0s</div></div>
    </div>
  </div>
  <div class="controls"><button id="play">Pause</button><input id="scrub" type="range" min="0" max="1000" value="0"><span id="clock2">0.0s</span></div>
</div>
<script>
const spec = ${data};
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const tone = (t) => t === 'prompt' || t === 'ok' ? 'var(--accent)' : t === 'info' ? 'var(--accent2)' : t === 'score' ? 'var(--score)' : t === 'muted' ? 'var(--muted)' : 'var(--ink)';
const total = spec.duration;
const sceneAt = (t) => spec.scenes.find((item) => t >= item.start && t < item.start + item.duration) ?? spec.scenes[spec.scenes.length - 1];
const fade = (p) => Math.max(0, Math.min(1, Math.min(p / 0.12, (1 - p) / 0.12)));
const stagger = (i, p) => { const a = Math.max(0, Math.min(1, (p - i * 0.06) / 0.28)); return 'opacity:' + a.toFixed(3) + ';transform:translateY(' + ((1 - a) * 18).toFixed(1) + 'px)'; };
const highlight = (line) => esc(line).replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, '<span class="tok-str">$1</span>').replace(/\\b(const|let|var|await|async|function|return|import|from|if|else|new|class|true|false)\\b/g, '<span class="tok-key">$1</span>').replace(/\\b(\\d+(?:\\.\\d+)?)\\b/g, '<span class="tok-num">$1</span>');
function sceneHtml(item, t) {
  const scene = item.scene;
  const p = Math.max(0, Math.min(1, (t - item.start) / Math.max(0.01, item.duration)));
  const alpha = fade(p);
  const wrap = (body) => '<div class="scene-inner" style="opacity:' + alpha.toFixed(3) + ';transform:translateY(' + ((1 - alpha) * 18).toFixed(1) + 'px) scale(' + (0.98 + alpha * 0.02).toFixed(3) + ')">' + body + '</div>';
  const kicker = (text) => '<div class="kicker">' + esc(text) + '</div>';
  if (scene.kind === 'title') {
    return wrap(kicker(scene.meta || 'A new release') + '<div class="display">' + esc(scene.title) + '</div><div class="sub">' + esc(scene.subtitle ?? spec.tagline) + '</div><div class="title-foot"><span class="pill"><b>●</b> generated from facts</span>' + (scene.meta ? '<span class="meta">' + esc(scene.meta) + '</span>' : '') + '</div>');
  }
  if (scene.kind === 'terminal') {
    const visible = Math.max(1, Math.ceil(scene.lines.length * Math.min(1, p / 0.8)));
    const rows = scene.lines.slice(0, visible).map((line) => '<div class="' + esc(line.tone ?? 'text') + '">' + esc(line.text) + '</div>').join('');
    return wrap(kicker(scene.title ?? 'Quick start') + '<div class="window"><div class="window-bar"><i></i><i></i><i></i><span>' + esc(spec.title.toLowerCase().replace(/\\s+/g, '-')) + ' — zsh</span><span class="live">● live</span></div><div class="term-body">' + rows + '<span class="cursor"></span></div></div>');
  }
  if (scene.kind === 'stats') {
    return wrap(kicker(scene.title ?? 'At a glance') + '<div class="stat-grid">' + scene.stats.map((stat, i) => '<div class="stat" style="' + stagger(i, p) + '"><div class="stat-value" style="color:' + tone(stat.tone) + '">' + esc(stat.value) + '</div><div class="stat-label">' + esc(stat.label) + '</div><div class="stat-bar"><i style="width:' + Math.min(100, 40 + i * 18) + '%"></i></div></div>').join('') + '</div>');
  }
  if (scene.kind === 'cards') {
    return wrap(kicker(scene.title ?? 'What you get') + '<div class="card-grid">' + scene.cards.map((card, i) => '<div class="card" style="' + stagger(i, p) + '"><div class="card-icon">0' + (i + 1) + '</div><h3>' + esc(card.title) + '</h3><p>' + esc(card.body) + '</p></div>').join('') + '</div>');
  }
  if (scene.kind === 'code') {
    return wrap(kicker(scene.title ?? 'Code') + '<div class="window"><div class="window-bar"><i></i><i></i><i></i><span>' + esc((scene.language ?? 'code').toUpperCase()) + ' · ' + esc(spec.title.toLowerCase().replace(/\\s+/g, '-')) + '</span><span class="live">● run</span></div><div class="code-body">' + scene.lines.map((line, i) => '<div class="code-line"><span class="ln">' + String(i + 1).padStart(2, '0') + '</span><span>' + highlight(line) + '</span></div>').join('') + '</div></div>');
  }
  const value = Math.round(scene.value * Math.min(1, p / 0.55));
  const grade = scene.grade ?? (value >= 90 ? 'A' : value >= 80 ? 'B' : value >= 70 ? 'C' : value >= 60 ? 'D' : 'F');
  const circumference = 2 * Math.PI * 52;
  const dash = (value / 100) * circumference;
  return wrap(kicker(scene.title ?? 'README score') + '<div class="score-wrap"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="52"/><circle class="ring-fg" cx="60" cy="60" r="52" stroke-dasharray="' + dash.toFixed(1) + ' ' + circumference.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg><div class="score-num">' + value + '<small>/100</small></div></div><div class="grade">grade <b>' + esc(grade) + '</b></div><div class="score-bar"><i style="width:' + value + '%"></i></div>' + (scene.notes ? '<div class="notes">' + scene.notes.map(esc).join(' · ') + '</div>' : ''));
}
function render(t) {
  const time = Math.max(0, Math.min(total, t));
  const item = sceneAt(time);
  const index = spec.scenes.indexOf(item);
  $('scene').innerHTML = sceneHtml(item, time);
  $('scene-index').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(spec.scenes.length).padStart(2, '0');
  $('progress').style.width = ((time / total) * 100).toFixed(2) + '%';
  $('dots').innerHTML = spec.scenes.map((s) => '<i class="' + (s === item ? 'on' : '') + '"></i>').join('');
  $('clock').textContent = time.toFixed(1) + 's';
  $('clock2').textContent = time.toFixed(1) + 's';
  $('scrub').value = String(Math.round((time / total) * 1000));
  document.body.dataset.scene = String(index);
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
