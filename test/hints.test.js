'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const { test } = require('node:test');

const { docs, rules } = require('../data/hints.json');
const strings = require('../languages/en-GB/cloudron-codehighlighter.json');
const { findRule } = require('../public/lib/tip.js');

const grammar = fs.readFileSync(`${__dirname}/../public/lib/grammar.js`, 'utf8');
const scopes = new Set(grammar.match(/cloudron-[a-z]+/g));

test('docs base has no trailing slash', () => {
	assert.match(docs, /^https:\/\/[^/]+$/);
});

test('rule ids are unique', () => {
	const ids = rules.map(r => r.id);
	assert.deepStrictEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('every rule has a text and every hint text has a rule', () => {
	const keys = Object.keys(strings).filter(k => k.startsWith('hint.')).map(k => k.slice(5));
	const ids = rules.map(r => r.id);
	assert.deepStrictEqual(ids.filter(id => !keys.includes(id)), [], 'rules without text');
	assert.deepStrictEqual(keys.filter(k => !ids.includes(k)), [], 'texts without rule');
});

test('rules use grammar scopes, valid patterns and paths', () => {
	for (const rule of rules) {
		assert.ok(scopes.has(rule.scope), `${rule.id}: unknown scope ${rule.scope}`);
		assert.match(rule.path, /^\/([\w-]+\/)*(#[\w-]+)?$/, `${rule.id}: path needs a trailing slash`);
		if (rule.pattern !== undefined) {
			assert.doesNotThrow(() => new RegExp(rule.pattern), rule.id);
		}
	}
});

test('no rule is shadowed by an earlier catch-all', () => {
	rules.forEach((rule, i) => {
		const earlier = rules.slice(0, i)
			.find(r => r.scope === rule.scope && r.text === undefined && r.pattern === undefined);
		assert.ok(!earlier, `${rule.id} comes after catch-all ${earlier && earlier.id}`);
	});
});

test('matching', () => {
	const id = (scope, text) => findRule(rules, scope, text)?.id;
	assert.strictEqual(id('cloudron-cli', 'cloudron'), 'cli');
	assert.strictEqual(id('cloudron-cli', 'cloudron-support'), 'cli.support');
	assert.strictEqual(id('cloudron-sub', 'exec'), 'sub.exec');
	assert.strictEqual(id('cloudron-sub', 'backup'), 'sub');
	assert.strictEqual(id('cloudron-env', '${CLOUDRON_MAIL_IMAP_SERVER}'), 'env.recvmail');
	assert.strictEqual(id('cloudron-env', '$CLOUDRON_MAIL_SMTP_SERVER'), 'env.sendmail');
	assert.strictEqual(id('cloudron-env', '$CLOUDRON_APP_ORIGIN'), 'env');
	assert.strictEqual(id('cloudron-path', '/app/data/config.json'), 'path.data');
	assert.strictEqual(id('cloudron-path', '/home/yellowtent'), undefined);
	assert.strictEqual(id('cloudron-tool', 'docker'), undefined);
});
