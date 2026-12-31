'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const { test } = require('node:test');

const hljs = require('highlight.js');
const bash = require('highlight.js/lib/languages/bash');

const { docs, rules } = require('../data/hints.json');
const strings = require('../languages/en-GB/cloudron-codehighlighter.json');
const { extendBash } = require('../public/lib/grammar.js');
const { findRule } = require('../public/lib/tip.js');

hljs.registerLanguage('bash', h => extendBash(bash(h)));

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
	assert.strictEqual(id('cloudron-tool', 'docker'), undefined);
});

const pathTokens = code => [...hljs.highlight(code, { language: 'bash' }).value
	.matchAll(/<span class="hljs-cloudron-path">([^<]*)/g)].map(m => m[1]);

const appId = '016f4cc9-38c4-413a-ae63-b198d4d29a88';
const home = '/home/yellowtent';
const logs = `${home}/platformdata/logs`;
const paths = {
	'/app/data/config.json': 'data',
	'/app/code/occ': 'code',
	'/app/pkg/start.sh': 'pkg',
	[home]: 'yellowtent',
	[`${home}/`]: 'yellowtent',
	[`${home}/appsdata/`]: 'appsdata',
	[`${home}/appsdata/${appId}`]: 'appsdata',
	[`${home}/appsdata/${appId}/data/plugins`]: 'appsdata.data',
	[`${home}/boxdata`]: 'boxdata',
	[`${home}/boxdata/mail/vmail/user@example.com`]: 'mail',
	[`${home}/boxdata/custom_pages`]: 'custom-pages',
	[`${home}/box/VERSION`]: 'box',
	[`${home}/box/setup/start.sh`]: 'box.start',
	[`${home}/platformdata/`]: 'platformdata',
	[`${home}/platformdata/INFRA_VERSION`]: 'infra-version',
	[`${home}/platformdata/firewall/ports.json`]: 'firewall.ports',
	[`${home}/platformdata/firewall/blocklist.txt`]: 'firewall.blocklist',
	[`${home}/platformdata/mysql`]: 'database',
	[`${home}/platformdata/redis/${appId}/dump.rdb`]: 'database',
	[`${home}/platformdata/nginx/applications/`]: 'nginx',
	[logs]: 'logs',
	[`${logs}/`]: 'logs',
	[`${logs}/${appId}`]: 'logs.app',
	[`${logs}/${appId}/app.log`]: 'logs.app',
	[`${logs}/${appId}/apptask.log`]: 'logs.apptask',
	[`${logs}/redis-${appId}/app.log`]: 'logs.redis',
	[`${logs}/backup`]: 'logs.legacy',
	[`${logs}/updater`]: 'logs.legacy',
	[`${logs}/box.log`]: 'logs.box',
	[`${logs}/box.log.1`]: 'logs.box',
	[`${logs}/graphite`]: 'logs.graphite',
	[`${logs}/mail`]: 'logs.mail',
	[`${logs}/mongodb`]: 'logs.database',
	[`${logs}/mysql/app.log`]: 'logs.database',
	[`${logs}/postgresql`]: 'logs.database',
	[`${logs}/sftp`]: 'logs.sftp',
	[`${logs}/syslog.sock`]: 'logs.socket',
	[`${logs}/tasks/123.log`]: 'logs.tasks',
	[`${logs}/turn`]: 'logs.turn',
	'/etc/nginx': 'nginx',
	'/etc/nginx/nginx.conf': 'nginx',
	'/etc/unbound/unbound.conf.d/custom.conf': 'unbound',
	'/var/backups/snapshot': 'backups',
	'/var/lib/docker': 'docker',
	'/var/log/cloudron-setup.log': 'setup-log',
	'/mnt/volumes/af0b5df5b3254d6db4c3018885cb45d7/': 'volumes',
	'/mnt/managedbackups/x': 'managedbackups',
	'/media/music/album': 'media',
	'/apps.swap': 'swap',
};

test('every marked path has the expected hint', () => {
	for (const [path, id] of Object.entries(paths)) {
		for (const code of [`ls ${path}`, `ls "${path}"`, `ls '${path}'`, `scp root@host:${path} .`]) {
			assert.deepStrictEqual(pathTokens(code), [path], code);
		}
		assert.strictEqual(findRule(rules, 'cloudron-path', path)?.id, `path.${id}`, path);
	}
});

test('every path rule is covered by a sample', () => {
	const covered = new Set(Object.values(paths).map(id => `path.${id}`));
	const ids = rules.filter(r => r.scope === 'cloudron-path').map(r => r.id);
	assert.deepStrictEqual(ids.filter(id => !covered.has(id)), []);
});

test('unrelated paths are not marked', () => {
	for (const path of ['/home/yellowtentfoo/x', '/app/datafoo', '/media', '/var/lib/dockerx', '/run/cloudron/x',
		'/etc/nginx/sites-enabled/app.conf', '/etc/nginx/conf.d', 'https://example.com/media/foo', '${VAR}/app/data']) {
		assert.deepStrictEqual(pathTokens(`ls ${path}`), [], path);
	}
});
