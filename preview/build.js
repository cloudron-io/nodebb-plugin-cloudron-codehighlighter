'use strict';

const fs = require('fs');
const d = JSON.parse(fs.readFileSync('preview/render.json', 'utf8'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const pair = pre => `<div class="pair"><div class="surf light"><span class="mode">Light</span>${pre}</div><div class="surf dark" data-bs-theme="dark"><span class="mode">Dark</span>${pre}</div></div>`;

const [bash, ...rest] = d.blocks;
const withLinks = (pre, mode) => pre.replace('<pre class="markdown-highlight"', `<pre class="markdown-highlight" data-links="${mode}"`);
const tipJs = fs.readFileSync('public/lib/tip.js', 'utf8');
const hints = fs.readFileSync('data/hints.json', 'utf8');
const strings = fs.readFileSync('languages/en-GB/cloudron-codehighlighter.json', 'utf8');
const langNames = { bash: 'Bash', dockerfile: 'Dockerfile', javascript: 'JavaScript', python: 'Python', sql: 'SQL', json: 'JSON', yaml: 'YAML', env: '.env', conf: '.conf', plaintext: 'No language (plaintext default)' };
const fence = b => b.label === 'none' ? 'no language after the fence' : '```' + b.label;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cloudron code theme</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>
/* VOICE work: a design review handed to the forum admin
   IDEA a forum post seen in Harmony light and dark, side by side
   PICTURE the Cloudron bash block in both modes, full width under the title
   COLOUR Cloudron blue #03a9f4 header field, white and #212529 post surfaces
   TYPE Inter (the forum's font) + the forum's system monospace stack
   LAYOUT laptop: title band, then light|dark pairs per language; phone: pairs stack */
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#15181c);--ink:light-dark(#1d2228,#e3e8ee);--soft:light-dark(#5b6672,#9aa5b1);--line:light-dark(#e3e8ee,#2c3239);--brand:#03a9f4;--brand-ink:#06121c}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:clip;margin:0}
.band{padding-block:clamp(24px,3.5vw,48px);padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}
.wrap{max-width:1240px;margin:0 auto}
.head{background:var(--brand);color:var(--brand-ink);margin-top:calc(-1*env(safe-area-inset-top,0px));padding-top:calc(env(safe-area-inset-top,0px) + 2.25rem)}
.head .wrap{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:32px;align-items:end}
h1{font-size:clamp(32px,4.4vw,48px);line-height:1.05;letter-spacing:-.02em;margin:0 0 12px;font-weight:700}
.lede{margin:0;max-width:60ch;font-size:17px}
.legend{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 14px;align-items:center;background:#fff;color:#24292f;border-radius:10px;padding:16px 18px;font-size:14px}
.legend code{font:600 13px/1.4 SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace;white-space:nowrap}
h2{font-size:24px;line-height:1.15;letter-spacing:-.01em;margin:0 0 6px}
.sub{color:var(--soft);margin:0 0 18px;max-width:75ch}
.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.surf{position:relative;padding:34px 16px 16px;background:#fff;--bs-border-color:#e9ecef}
.surf.dark{background:#212529;--bs-border-color:#495057}
.mode{position:absolute;top:9px;left:16px;font-size:13px;font-weight:600;color:#5b6672}
.surf.dark .mode{color:#9aa5b1}
pre.markdown-highlight,pre.cmp{margin:0;border:1px solid var(--bs-border-color,#e9ecef);border-radius:6px;box-shadow:0 .125rem .25rem rgba(0,0,0,.075);overflow:hidden;font-size:.875rem}
pre code.hljs{display:block;padding:1em;overflow-x:auto;white-space:pre;font-family:SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;line-height:1.5}
.lang{margin-top:clamp(28px,3vw,40px)}
.lang h3{font-size:18px;margin:0 0 2px}
.lang p{margin:0 0 10px;color:var(--soft);font-size:14px}
.lang p code,.sub code,li code{font-family:SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em}
.cmpgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px}
.cmpgrid figure{margin:0}
.cmpgrid figcaption{font-size:14px;font-weight:600;margin-bottom:8px}
.cmpgrid .surf{border:1px solid var(--line);border-radius:12px;padding:16px}
.notes{border-top:1px solid var(--line)}
.notes ol{padding-left:1.2em;margin:0;max-width:80ch}
.notes li{margin-bottom:10px}
details{margin-top:14px;border:1px solid var(--line);border-radius:10px;padding:10px 14px}
summary{cursor:pointer;font-weight:600}
details pre{overflow-x:auto;font-size:13px;line-height:1.45;margin:10px 0 0;max-height:520px}
@media(max-width:820px){.head .wrap{grid-template-columns:minmax(0,1fr)}.pair,.cmpgrid{grid-template-columns:minmax(0,1fr)}}
${d.a11y}
${d.themeCss}
</style>
</head>
<body>
<header class="band head"><div class="wrap">
<div>
<h1>Cloudron code theme</h1>
<p class="lede">Draft highlight.js theme for forum.cloudron.io. Brand blue marks Cloudron things, everything else stays calm. Rendered with highlight.js 11.4.0, the version this plugin pins.</p>
</div>
<div class="legend markdown-highlight">
<code class="hljs-cloudron-cli">cloudron</code><span>Cloudron CLI and <code>cloudron-support</code></span>
<code class="hljs-cloudron-sub">exec</code><span>CLI subcommand</span>
<code class="hljs-cloudron-env">$CLOUDRON_MYSQL_HOST</code><span>addon env vars</span>
<code class="hljs-cloudron-path">/app/data</code><span><code>/app/data</code>, <code>/home/yellowtent</code>, <code>/var/backups</code></span>
<code class="hljs-cloudron-tool">gosu</code> <span>common server tools, <code class="hljs-cloudron-user">cloudron:cloudron</code> user</span>
</div>
</div></header>

<section class="band"><div class="wrap">
<h2>Bash with Cloudron tokens</h2>
<p class="sub">Shown as a post on Harmony's white and dark surfaces. The Cloudron tokens need the small grammar extension below; without it they render as plain text.</p>
${pair(bash.pre)}
</div></section>

<section class="band" style="padding-top:0"><div class="wrap">
<h2>Before and after</h2>
<p class="sub">Left is what the forum shows today (<code>a11y-light</code>, stock bash grammar). Right is the draft.</p>
<div class="cmpgrid">
<figure><figcaption>Today: a11y-light</figcaption><div class="surf light">${d.before}</div></figure>
<figure><figcaption>Draft: Cloudron theme</figcaption><div class="surf light">${bash.pre}</div></figure>
<figure><figcaption>Quote without language, auto-detect (guessed: ${esc(d.proseAutoLang)})</figcaption><div class="surf light">${d.proseAuto}</div></figure>
<figure><figcaption>Same quote with plaintext as default</figcaption><div class="surf light">${rest[rest.length - 1].pre}</div></figure>
</div>
</div></section>

<section class="band" style="padding-top:0"><div class="wrap">
<h2>Docs hints on hover</h2>
<p class="sub">Hover or tap a Cloudron token (blue, or teal <code>gosu</code>). The bubble explains it, and the Docs link opens the matching docs.cloudron.io section in a new tab. The code itself has no links, so dragging always selects text.</p>
<div class="lang">${pair(withLinks(bash.pre, 'tip'))}<div style="height:16px"></div>${pair(withLinks(rest[0].pre, 'tip'))}</div>
</div></section>

<section class="band" style="padding-top:0"><div class="wrap">
<h2>Other languages</h2>
<p class="sub">The forum's common languages, same palette. Every token color meets WCAG AA (4.5:1) on its background in both modes.</p>
${rest.map(b => `<div class="lang"><h3>${langNames[b.lang] || b.lang}</h3><p>${esc(fence(b))}${b.lang === 'env' || b.lang === 'conf' ? ' (alias to the ini grammar)' : ''}${b.lang === 'dockerfile' ? ' (not in the common bundle)' : ''}</p>${pair(b.pre)}</div>`).join('')}
</div></section>

<section class="band notes"><div class="wrap">
<h2>How the plugin ships it</h2>
<ol>
<li><strong>Theme:</strong> plugin SCSS, overrides whichever theme the ACP dropdown has selected, and switches with Harmony's dark mode.</li>
<li><strong>Cloudron tokens:</strong> the plugin hooks into the <code>window.hljs</code> assignment of nodebb-plugin-markdown, extends <code>bash</code> and <code>dockerfile</code>, and registers <code>dockerfile</code>, <code>nginx</code> and the <code>env</code>/<code>conf</code> aliases before the first block is highlighted.</li>
<li><strong>Hints:</strong> URLs come from <code>data/hints.json</code>, texts from the NodeBB language file. A weekly CI job checks every docs anchor.</li>
</ol>
<details><summary>Theme (cloudron-codehighlighter.scss)</summary><pre><code>${esc(d.themeCss)}</code></pre></details>
<details><summary>Grammar extension (public/lib/grammar.js)</summary><pre><code>${esc(d.extJs)}</code></pre></details>
<details><summary>Docs hints (data/hints.json)</summary><pre><code>${esc(hints)}</code></pre></details>
</div></section>
<script type="module">
${tipJs}
const strings = ${strings};
const translate = async (key) => {
	const [name, arg] = key.slice(key.indexOf(':') + 1, -2).split(', ');
	return (strings[name] || name).replace('%1', arg);
};
for (const code of document.querySelectorAll('pre.markdown-highlight > code')) {
	attach(code, { ...${hints}, translate });
}
</script>
</body>
</html>
`;
fs.writeFileSync('preview/preview.html', html);
console.log('ok', html.length);
