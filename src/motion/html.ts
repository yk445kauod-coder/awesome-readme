import type { NormalizedMotionSpec } from './types.js';

export function renderMotionHtml(spec: NormalizedMotionSpec): string {
  const data = JSON.stringify(spec).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${spec.title.replace(/[<>&]/g, '')} — motion demo</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  :root { --bg:${spec.palette.bg}; --panel:${spec.palette.panel}; --ink:${spec.palette.ink}; --muted:${spec.palette.muted}; --line:${spec.palette.line}; --accent:${spec.palette.accent}; --accent2:${spec.palette.accent2}; --score:${spec.palette.score}; --paper:#f7f3ea; --paper-ink:#171512; --paper-muted:#6d655a; --mono:"JetBrains Mono",ui-monospace,monospace; --sans:"Inter",ui-sans-serif,system-ui,sans-serif; }
  * { box-sizing:border-box; }
  html,body { margin:0; background:#050505; color:var(--ink); font-family:var(--sans); }
  body { display:grid; place-items:center; min-height:100vh; padding:24px; }
  .shell { width:min(1200px,100%); }
  .frame { position:relative; width:100%; aspect-ratio:${spec.width} / ${spec.height}; overflow:hidden; border:1px solid #26231f; border-radius:14px; background:var(--bg); box-shadow:0 40px 120px rgba(0,0,0,.65); }
  .screen { position:absolute; inset:0; }
  .bg { position:absolute; inset:0; background:radial-gradient(720px 440px at 18% 0%,rgba(255,255,255,.055),transparent 60%),radial-gradient(620px 420px at 92% 100%,rgba(255,255,255,.035),transparent 60%),linear-gradient(160deg,#0a0908,var(--bg) 48%,#0a0908); }
  .dots { position:absolute; inset:0; background-image:radial-gradient(rgba(255,255,255,.14) 1px,transparent 1px); background-size:28px 28px; mask-image:radial-gradient(circle at 50% 40%,#000 0%,transparent 78%); opacity:.28; }
  .glow { position:absolute; width:640px; height:640px; border-radius:50%; filter:blur(120px); background:var(--accent); opacity:.13; top:-280px; right:-180px; }
  .glow.two { width:420px; height:420px; left:-220px; bottom:-240px; top:auto; right:auto; background:var(--accent2); opacity:.08; }
  .vignette { position:absolute; inset:0; background:radial-gradient(circle at 50% 45%,transparent 38%,rgba(0,0,0,.55) 100%); }
  .top { position:absolute; top:26px; left:34px; right:34px; display:flex; align-items:center; justify-content:space-between; font:600 10px/1 var(--mono); letter-spacing:.16em; text-transform:uppercase; color:var(--muted); }
  .brand { display:flex; align-items:center; gap:9px; } .brand i { width:7px; height:7px; border-radius:50%; background:var(--accent); box-shadow:0 0 16px var(--accent); }
  .right { display:flex; align-items:center; gap:14px; } .right b { color:var(--ink); font-weight:600; }
  .scene { position:absolute; inset:74px 52px 74px; display:flex; flex-direction:column; justify-content:center; }
  .scene-inner { width:100%; }
  .kicker { display:flex; align-items:center; gap:9px; font:600 10px/1 var(--mono); letter-spacing:.18em; text-transform:uppercase; color:var(--muted); }
  .kicker i { width:5px; height:5px; border-radius:50%; background:var(--accent); display:block; }
  .title-grid { display:grid; grid-template-columns:1.06fr .94fr; gap:38px; align-items:center; }
  .display { margin:14px 0 0; font:800 82px/.92 var(--sans); letter-spacing:-.055em; color:var(--ink); }
  .display em { font-style:normal; color:var(--accent); }
  .sub { margin:16px 0 0; max-width:520px; font-size:21px; line-height:1.35; color:var(--muted); }
  .meta-row { display:flex; align-items:center; gap:14px; margin-top:24px; flex-wrap:wrap; }
  .pill { display:inline-flex; align-items:center; gap:7px; border:1px solid rgba(255,255,255,.16); background:rgba(255,255,255,.04); border-radius:999px; padding:7px 11px; font:600 10px/1 var(--mono); color:var(--ink); }
  .pill i { width:6px; height:6px; border-radius:50%; background:var(--accent); display:block; }
  .meta { font:500 10px/1.5 var(--mono); color:var(--muted); }
  .readme { position:relative; background:var(--paper); color:var(--paper-ink); border-radius:9px; box-shadow:0 30px 80px rgba(0,0,0,.5); transform:rotate(-1.2deg); overflow:hidden; }
  .readme-bar { display:flex; align-items:center; justify-content:space-between; padding:10px 13px; border-bottom:1px solid #e1d9ca; font:600 9px/1 var(--mono); letter-spacing:.12em; text-transform:uppercase; color:#8c8274; }
  .readme-body { padding:20px 20px 18px; }
  .readme-name { font:800 42px/1 var(--sans); letter-spacing:-.05em; }
  .readme-badges { display:flex; gap:5px; flex-wrap:wrap; margin:11px 0 12px; }
  .readme-badges span { border:1px solid #ded5c5; padding:4px 6px; font:600 8px/1 var(--mono); letter-spacing:.06em; text-transform:uppercase; color:#7d7467; }
  .readme p { margin:0 0 12px; font-size:12px; line-height:1.5; color:var(--paper-muted); }
  .readme-code { margin:0; background:#efe8da; border-left:2px solid var(--paper-ink); padding:10px 12px; font:500 9px/1.8 var(--mono); white-space:pre-wrap; color:#3a352e; }
  .readme-score { margin-top:14px; font:800 72px/.9 var(--sans); letter-spacing:-.07em; color:var(--paper-ink); }
  .readme-score small { font-size:16px; letter-spacing:0; color:#8c8274; }
  .verified { position:absolute; right:12px; bottom:12px; background:var(--accent); color:#0b0a08; padding:6px 8px; font:800 8px/1 var(--mono); letter-spacing:.08em; text-transform:uppercase; transform:rotate(2deg); }
  .terminal { width:min(880px,100%); border:1px solid rgba(255,255,255,.13); border-radius:10px; overflow:hidden; background:#0c0b0a; box-shadow:0 24px 80px rgba(0,0,0,.5); }
  .term-bar { display:flex; align-items:center; gap:8px; padding:10px 13px; border-bottom:1px solid rgba(255,255,255,.1); font:500 9px/1 var(--mono); color:var(--muted); }
  .term-bar i { width:7px; height:7px; border-radius:50%; display:block; background:#3a3530; } .term-bar i:first-child { background:#ef4444; } .term-bar i:nth-child(2) { background:#f59e0b; } .term-bar i:nth-child(3) { background:var(--accent); }
  .term-bar span { margin-left:6px; } .term-bar b { margin-left:auto; color:var(--accent); font-weight:600; }
  .term-body { padding:17px 19px; min-height:196px; font:500 13px/1.9 var(--mono); color:#cfc8bd; }
  .term-line.prompt { color:var(--accent); } .term-line.ok { color:var(--accent); } .term-line.info { color:var(--accent2); } .term-line.muted { color:var(--muted); } .term-line.score { color:var(--score); font-weight:700; }
  .cursor { display:inline-block; width:7px; height:14px; background:var(--accent); vertical-align:-2px; margin-left:4px; animation:blink 1s steps(1) infinite; }
  @keyframes blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
  .stats { display:grid; grid-template-columns:repeat(4,1fr); gap:0; border-top:1px solid rgba(255,255,255,.18); border-bottom:1px solid rgba(255,255,255,.1); }
  .stat { padding:22px 18px 20px 0; border-right:1px solid rgba(255,255,255,.1); }
  .stat:last-child { border-right:0; }
  .stat-value { font:800 58px/.9 var(--sans); letter-spacing:-.06em; color:var(--ink); }
  .stat-label { margin-top:10px; font:600 9px/1 var(--mono); letter-spacing:.14em; text-transform:uppercase; color:var(--muted); }
  .cards { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .card { background:var(--paper); color:var(--paper-ink); border-radius:8px; padding:18px 16px; min-height:160px; box-shadow:0 18px 50px rgba(0,0,0,.3); }
  .card-num { font:800 11px/1 var(--mono); color:var(--accent); letter-spacing:.1em; }
  .card h3 { margin:30px 0 7px; font:700 17px/1.15 var(--sans); letter-spacing:-.02em; }
  .card p { margin:0; font-size:11px; line-height:1.55; color:var(--paper-muted); }
  .code { width:min(880px,100%); border:1px solid rgba(255,255,255,.13); border-radius:10px; overflow:hidden; background:#0c0b0a; }
  .code-bar { display:flex; align-items:center; gap:9px; padding:10px 13px; border-bottom:1px solid rgba(255,255,255,.1); font:500 9px/1 var(--mono); color:var(--muted); }
  .code-bar i { width:7px; height:7px; border-radius:50%; display:block; background:#3a3530; } .code-bar i:first-child { background:#ef4444; } .code-bar i:nth-child(2) { background:#f59e0b; } .code-bar i:nth-child(3) { background:var(--accent); }
  .code-bar b { margin-left:auto; color:var(--accent); font-weight:600; }
  .code-body { padding:14px 0; min-height:196px; font:500 11px/1.85 var(--mono); color:#cfc8bd; }
  .code-line { display:flex; gap:14px; padding:0 17px; } .code-line .ln { width:18px; text-align:right; color:#5b554d; user-select:none; }
  .tok-key { color:var(--accent); } .tok-str { color:var(--accent2); } .tok-num { color:var(--score); }
  .score-panel { display:grid; grid-template-columns:1fr 1fr; gap:34px; align-items:center; background:var(--paper); color:var(--paper-ink); border-radius:10px; padding:26px 30px; box-shadow:0 30px 80px rgba(0,0,0,.45); }
  .score-num { font:800 136px/.82 var(--sans); letter-spacing:-.08em; color:var(--paper-ink); }
  .score-num small { font-size:22px; letter-spacing:0; color:#8c8274; }
  .score-grade { margin-top:8px; font:700 10px/1 var(--mono); letter-spacing:.16em; text-transform:uppercase; color:#8c8274; }
  .score-grade b { color:var(--accent); }
  .score-bar { height:7px; border-radius:4px; background:#e3dacb; overflow:hidden; margin-top:20px; } .score-bar i { display:block; height:100%; background:var(--accent); border-radius:4px; }
  .score-notes { margin-top:16px; font:500 9px/1.8 var(--mono); color:#8c8274; }
  .score-copy { font:800 34px/1.05 var(--sans); letter-spacing:-.04em; }
  .score-copy p { margin:10px 0 0; font:500 11px/1.6 var(--sans); letter-spacing:0; color:#8c8274; }
  .bottom { position:absolute; left:34px; right:34px; bottom:20px; display:flex; align-items:center; gap:14px; font:500 9px/1 var(--mono); color:var(--muted); }
  .progress { flex:1; height:2px; background:rgba(255,255,255,.1); overflow:hidden; } .progress i { display:block; height:100%; width:0; background:linear-gradient(90deg,var(--accent),var(--accent2)); }
  .dots-nav { display:flex; gap:5px; } .dots-nav i { width:5px; height:5px; border-radius:50%; background:rgba(255,255,255,.18); } .dots-nav i.on { background:var(--accent); box-shadow:0 0 8px var(--accent); }
  .caption { white-space:nowrap; } .clock { color:var(--ink); }
  .controls { display:flex; align-items:center; gap:12px; margin-top:13px; padding:9px 12px; border:1px solid #2a2723; border-radius:9px; background:#0b0a09; color:var(--muted); font:500 10px/1 var(--mono); }
  .controls button { background:transparent; border:1px solid #3a3530; color:var(--ink); border-radius:6px; padding:6px 10px; cursor:pointer; font:600 10px/1 var(--mono); } .controls button:hover { border-color:var(--accent); color:var(--accent); }
  .controls input { flex:1; accent-color:var(--accent); }
  body.freeze { padding:0; background:var(--bg); } body.freeze .shell { width:${spec.width}px; } body.freeze .frame { border-radius:0; border:0; box-shadow:none; } body.freeze .controls { display:none; }
  @media (max-width:760px) { .display { font-size:52px; } .title-grid { grid-template-columns:1fr; gap:20px; } .readme { transform:none; } .stats { grid-template-columns:1fr 1fr; } .cards { grid-template-columns:1fr; } .score-panel { grid-template-columns:1fr; } .score-num { font-size:96px; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation:none; } }
</style>
</head>
<body>
<div class="shell">
  <div class="frame">
    <div class="screen">
      <div class="bg"></div><div class="dots"></div><div class="glow"></div><div class="glow two"></div><div class="vignette"></div>
      <div class="top"><div class="brand"><i></i><span>Awesome README</span><span style="opacity:.35">/</span><span>Motion</span></div><div class="right"><b id="scene-index">01 / 05</b><span id="top-meta"></span></div></div>
      <div class="scene" id="scene"></div>
      <div class="bottom"><div class="progress"><i id="progress"></i></div><div class="dots-nav" id="dots"></div><div class="caption">${(spec.caption ?? 'Generated from repository facts').replace(/[<>&]/g, '')}</div><div class="clock" id="clock">0.0s</div></div>
    </div>
  </div>
  <div class="controls"><button id="play">Pause</button><input id="scrub" type="range" min="0" max="1000" value="0"><span id="clock2">0.0s</span></div>
</div>
<script>
const spec = ${data};
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fade = (p) => Math.max(0, Math.min(1, Math.min(p / 0.12, (1 - p) / 0.12)));
const stagger = (i, p) => { const a = Math.max(0, Math.min(1, (p - i * 0.06) / 0.28)); return 'opacity:' + a.toFixed(3) + ';transform:translateY(' + ((1 - a) * 16).toFixed(1) + 'px)'; };
const scoreScene = spec.scenes.find((scene) => scene.kind === 'score');
const scoreValue = scoreScene && typeof scoreScene.value === 'number' ? scoreScene.value : 100;
const verifyPass = (spec.verify && spec.verify.pass) || 82;
const verifyFail = (spec.verify && spec.verify.fail) || 0;
const badges = String(spec.meta || 'v2.4.0 · MIT').split(' · ').slice(0, 3);
const runner = String(spec.title || 'awesome-readme').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function highlight(line) {
  return esc(line)
    .replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, '<span class="tok-str">$1</span>')
    .replace(/\\b(const|let|var|await|async|function|return|import|from|if|else|new|class|true|false)\\b/g, '<span class="tok-key">$1</span>')
    .replace(/\\b(\\d+(?:\\.\\d+)?)\\b/g, '<span class="tok-num">$1</span>');
}
function sceneHtml(item, t) {
  const scene = item.scene;
  const p = Math.max(0, Math.min(1, (t - item.start) / Math.max(0.01, item.duration)));
  const alpha = fade(p);
  const wrap = (body) => '<div class="scene-inner" style="opacity:' + alpha.toFixed(3) + ';transform:translateY(' + ((1 - alpha) * 14).toFixed(1) + 'px)">' + body + '</div>';
  const kicker = (text) => '<div class="kicker"><i></i>' + esc(text) + '</div>';
  if (scene.kind === 'title') {
    const card = '<div class="readme"><div class="readme-bar"><span>README.md</span><span>' + esc(spec.title) + '</span></div><div class="readme-body"><div class="readme-name">' + esc(scene.title) + '</div><div class="readme-badges">' + badges.map((badge) => '<span>' + esc(badge) + '</span>').join('') + '</div><p>' + esc(scene.subtitle ?? spec.tagline) + '</p><pre class="readme-code">$ ' + esc(runner) + ' init\\n✔ README written from facts\\n$ ' + esc(runner) + ' verify\\npass ' + verifyPass + ' · fail ' + verifyFail + '</pre><div class="readme-score">' + scoreValue + '<small>/100</small></div></div><div class="verified">✓ verified</div></div>';
    return wrap('<div class="title-grid"><div><div class="kicker"><i></i>' + esc(scene.meta || 'A new release') + '</div><h1 class="display">' + esc(scene.title) + '</h1><p class="sub">' + esc(scene.subtitle ?? spec.tagline) + '</p><div class="meta-row"><span class="pill"><i></i>generated from facts</span><span class="meta">' + esc(spec.meta || '') + '</span></div></div>' + card + '</div>');
  }
  if (scene.kind === 'terminal') {
    const visible = Math.max(1, Math.ceil(scene.lines.length * Math.min(1, p / 0.8)));
    const rows = scene.lines.slice(0, visible).map((line) => '<div class="term-line ' + esc(line.tone ?? 'text') + '">' + esc(line.text) + '</div>').join('');
    return wrap(kicker(scene.title ?? 'Quick start') + '<div class="terminal"><div class="term-bar"><i></i><i></i><i></i><span>' + esc(runner) + ' — zsh</span><b>● live</b></div><div class="term-body">' + rows + '<span class="cursor"></span></div></div>');
  }
  if (scene.kind === 'stats') {
    return wrap(kicker(scene.title ?? 'At a glance') + '<div class="stats">' + scene.stats.map((stat, i) => '<div class="stat" style="' + stagger(i, p) + '"><div class="stat-value">' + esc(stat.value) + '</div><div class="stat-label">' + esc(stat.label) + '</div></div>').join('') + '</div>');
  }
  if (scene.kind === 'cards') {
    return wrap(kicker(scene.title ?? 'What you get') + '<div class="cards">' + scene.cards.map((card, i) => '<div class="card" style="' + stagger(i, p) + '"><div class="card-num">0' + (i + 1) + '</div><h3>' + esc(card.title) + '</h3><p>' + esc(card.body) + '</p></div>').join('') + '</div>');
  }
  if (scene.kind === 'code') {
    return wrap(kicker(scene.title ?? 'Code') + '<div class="code"><div class="code-bar"><i></i><i></i><i></i><span>' + esc((scene.language ?? 'code').toUpperCase()) + ' · ' + esc(runner) + '</span><b>● run</b></div><div class="code-body">' + scene.lines.map((line, i) => '<div class="code-line"><span class="ln">' + String(i + 1).padStart(2, '0') + '</span><span>' + highlight(line) + '</span></div>').join('') + '</div></div>');
  }
  const value = Math.round(scene.value * Math.min(1, p / 0.55));
  const grade = scene.grade ?? (value >= 90 ? 'A' : value >= 80 ? 'B' : value >= 70 ? 'C' : 'D');
  return wrap(kicker(scene.title ?? 'README score') + '<div class="score-panel"><div><div class="score-num">' + value + '<small>/100</small></div><div class="score-grade">grade <b>' + esc(grade) + '</b></div><div class="score-bar"><i style="width:' + value + '%"></i></div></div><div class="score-copy">Ship docs your agent can trust.<p>' + (scene.notes ? scene.notes.map(esc).join(' · ') : 'Real facts, real commands, real score.') + '</p></div></div>');
}
function render(t) {
  const time = Math.max(0, Math.min(spec.duration, t));
  const item = spec.scenes.find((scene) => time >= scene.start && time < scene.start + scene.duration) ?? spec.scenes[spec.scenes.length - 1];
  const index = spec.scenes.indexOf(item);
  $('scene').innerHTML = sceneHtml(item, time);
  $('top-meta').textContent = spec.meta ?? (spec.width + '×' + spec.height + ' · ' + spec.fps + 'fps');
  $('scene-index').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(spec.scenes.length).padStart(2, '0');
  $('progress').style.width = ((time / spec.duration) * 100).toFixed(2) + '%';
  $('dots').innerHTML = spec.scenes.map((scene) => '<i class="' + (scene === item ? 'on' : '') + '"></i>').join('');
  $('clock').textContent = time.toFixed(1) + 's';
  $('clock2').textContent = time.toFixed(1) + 's';
  $('scrub').value = String(Math.round((time / spec.duration) * 1000));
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
  render((offset + (now - start) / 1000) % spec.duration);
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
  offset = (Number(event.target.value) / 1000) * spec.duration;
  render(offset);
});
render(offset);
if (playing) requestAnimationFrame(tick);
window.__motion = { spec, render, total: spec.duration };
</script>
</body>
</html>`;
}
