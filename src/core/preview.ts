import path from 'node:path';
import { marked } from 'marked';
import { writeText } from './fs.js';

function rewriteRelative(html: string): string {
  return html.replace(/(src|href)="([^"]+)"/g, (match, attribute: string, value: string) => {
    if (/^(https?:|mailto:|tel:|data:|\/\/|#|\/)/i.test(value)) return match;
    const clean = value.replace(/^\.\//, '');
    return `${attribute}="../${clean}"`;
  });
}

export function renderPreviewHtml(markdown: string, title: string): string {
  const body = rewriteRelative(marked.parse(markdown, { gfm: true, breaks: false }) as string);
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Awesome README preview</title>
<style>
  :root { color-scheme: light dark; --bg:#ffffff; --ink:#1f2328; --muted:#59636e; --line:#d1d9e0; --card:#f6f8fa; --accent:#0969da; }
  [data-theme="dark"] { --bg:#0d1117; --ink:#e6edf3; --muted:#9198a1; --line:#30363d; --card:#151b23; --accent:#58a6ff; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif; }
  .bar { position:sticky; top:0; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:10px 20px; background:var(--card); border-bottom:1px solid var(--line); }
  .bar strong { font-size:13px; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
  .bar button { background:transparent; border:1px solid var(--line); color:var(--ink); border-radius:6px; padding:5px 10px; cursor:pointer; font-size:13px; }
  .wrap { max-width: 980px; margin: 0 auto; padding: 40px 24px 80px; }
  h1,h2,h3 { line-height:1.25; margin: 28px 0 16px; font-weight:600; }
  h1 { font-size:2em; border-bottom:1px solid var(--line); padding-bottom:.3em; }
  h2 { font-size:1.5em; border-bottom:1px solid var(--line); padding-bottom:.3em; }
  a { color:var(--accent); text-decoration:none; }
  a:hover { text-decoration:underline; }
  p,ul,ol,table,pre,blockquote { margin: 0 0 16px; }
  blockquote { margin-left:0; padding: 0 1em; color:var(--muted); border-left:.25em solid var(--line); }
  code { background:var(--card); border-radius:6px; padding:.2em .4em; font: 85% ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
  pre { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:16px; overflow:auto; }
  pre code { background:transparent; padding:0; font-size:85%; }
  table { border-collapse:collapse; width:100%; display:block; overflow:auto; }
  th,td { border:1px solid var(--line); padding:6px 13px; }
  tr:nth-child(2n) { background:var(--card); }
  img { max-width:100%; height:auto; }
  hr { border:0; border-top:1px solid var(--line); margin:24px 0; }
  sub { color:var(--muted); }
</style>
</head>
<body>
<div class="bar"><strong>Awesome README preview</strong><span><button onclick="document.documentElement.dataset.theme='light'">Light</button> <button onclick="document.documentElement.dataset.theme='dark'">Dark</button></span></div>
<main class="wrap">${body}</main>
</body>
</html>`;
}

export function writePreview(root: string, markdown: string, title: string): string {
  const file = path.join(root, '.awesome-readme', 'preview.html');
  writeText(file, renderPreviewHtml(markdown, title));
  return file;
}
