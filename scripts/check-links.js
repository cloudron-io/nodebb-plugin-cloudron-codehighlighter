'use strict';

/* eslint-disable no-await-in-loop -- awaits page fetches that already run in parallel */

const { docs, rules } = require('../data/hints.json');

async function main() {
	const pages = new Map();
	for (const rule of rules) {
		const [page] = rule.path.split('#');
		if (!pages.has(page)) {
			pages.set(page, fetch(docs + page).then(async res => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`)))));
		}
	}

	const broken = [];
	for (const rule of rules) {
		const [page, anchor] = rule.path.split('#');
		try {
			const html = await pages.get(page);
			if (anchor && !new RegExp(`\\sid=["']?${anchor}["'\\s>]`).test(html)) {
				broken.push(`${rule.id}: ${docs}${rule.path} anchor not found`);
			}
		} catch (err) {
			broken.push(`${rule.id}: ${docs}${rule.path} ${err.message}`);
		}
	}

	console.log(`checked ${rules.length} rules on ${pages.size} pages`);
	if (broken.length) {
		console.log(broken.map(b => `- ${b}`).join('\n'));
		process.exitCode = 1;
	}
}

main();
