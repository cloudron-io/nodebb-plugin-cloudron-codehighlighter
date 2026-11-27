'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT) || 8086;
const page = path.join(root, 'preview/preview.html');
const clients = new Set();

const reloadScript = `<script>new EventSource('/events').onmessage = () => location.reload();</script>`;

function build() {
	try {
		execFileSync('node', ['preview/render.js'], { cwd: root, stdio: 'inherit' });
		execFileSync('node', ['preview/build.js'], { cwd: root, stdio: 'inherit' });
		clients.forEach(res => res.write('data: reload\n\n'));
	} catch (err) {
		console.error('build failed, keeping the last preview');
	}
}

let timer;
const rebuild = (file) => {
	if (!file || /^render\.json$|\.(html|png)$/.test(file)) {
		return;
	}
	clearTimeout(timer);
	timer = setTimeout(() => {
		console.log(`changed: ${file}`);
		build();
	}, 150);
};

build();
for (const dir of ['public', 'scss', 'data', 'languages']) {
	fs.watch(path.join(root, dir), { recursive: true }, (e, file) => rebuild(file));
}
fs.watch(path.join(root, 'preview'), (e, file) => rebuild(file));

http.createServer((req, res) => {
	if (req.url === '/events') {
		res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
		res.write('\n');
		clients.add(res);
		req.on('close', () => clients.delete(res));
		return;
	}
	if (req.url !== '/' && req.url !== '/index.html') {
		res.writeHead(404).end();
		return;
	}
	const html = fs.readFileSync(page, 'utf8');
	res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
	res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}${reloadScript}</body></html>`);
}).listen(port, '127.0.0.1', () => console.log(`preview: http://localhost:${port}`));
