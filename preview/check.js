'use strict';

/* eslint-disable no-await-in-loop -- hovers and screenshots must run in order */

const { chromium } = require('playwright-core');
(async () => {
	const b = await chromium.launch();
	const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
	const errs = []; p.on('pageerror', e => errs.push(e.message));
	await p.goto('file://' + require('path').resolve('preview/preview.html'));
	const pairs = await p.$$('pre[data-links]');
	const shots = [[pairs[0], '.hljs-cloudron-cli', 'light-cli'], [pairs[1], '.hljs-cloudron-env', 'dark-env'], [pairs[0], '.hljs-cloudron-path', 'light-path'], [pairs[3], '.hljs-cloudron-image', 'dark-image'], [pairs[0], '.hljs-cloudron-path:text("appsdata")', 'light-server-path'], [pairs[1], '.hljs-cloudron-path:text("box.log")', 'dark-server-path']];
	for (const [pre, sel, name] of shots) {
		await (await pre.$(sel)).hover();
		await p.waitForTimeout(80);
		await p.waitForSelector('.cr-doc-tip:not([hidden])');
		const tip = await p.$eval('.cr-doc-tip', t => [t.hidden, t.textContent, t.querySelector('a').href, t.dataset.bsTheme || 'light'].join(' | '));
		console.log(name, tip);
		const box = await pre.boundingBox();
		await p.screenshot({ path: `preview/${name}.png`, clip: { x: box.x, y: Math.max(0, box.y - 48), width: box.width, height: box.height + 48 } });
		await p.mouse.move(0, 0); await p.waitForTimeout(400);
	}
	console.log('tokens with hints:', await p.$$eval('pre.markdown-highlight .cr-doc-hint', t => t.length));
	console.log('tips in post content:', await p.$$eval('pre .cr-doc-tip', t => t.length));
	console.log('errors:', errs);
	await b.close();
})();
