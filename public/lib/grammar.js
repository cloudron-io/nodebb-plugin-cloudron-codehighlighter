export const TOOLS = [
	'gosu', 'docker', 'systemctl', 'journalctl', 'mysql', 'mysqldump', 'psql', 'pg_dump', 'pg_restore',
	'redis-cli', 'mongosh', 'mongodump', 'git', 'curl', 'wget', 'apt', 'apt-get', 'dpkg', 'npm', 'npx',
	'node', 'php', 'python3', 'pip', 'composer', 'tar', 'openssl', 'ssh', 'scp', 'rsync', 'rclone',
	'restic', 'mc', 'aws', 'yq', 'sed', 'grep', 'awk', 'find', 'xargs', 'sudo', 'su', 'occ', 'wp',
	'mmctl', 'surfer', 'do-release-upgrade', 'xfs_quota',
];

const CMD_START = /(?<=^[ \t]*|[|;&(][ \t]*|\bsudo(?:[ \t]+-[ug][ \t]+[\w.-]+|[ \t]+-(?![ug]\b)[a-zA-Z]+)*[ \t]+|\bgosu[ \t]+[\w.-]+:[\w.-]+[ \t]+)/.source;

export function extendBash(lang) {
	const env = { scope: 'cloudron-env', match: /\$\{?CLOUDRON_[A-Z0-9_]+\}?/ };
	const path = { scope: 'cloudron-path', match: /(?<![\w.$}-])\/(?:app\/(?:data|code|pkg)|home\/yellowtent|var\/(?:backups|lib\/docker|log\/cloudron-setup\.log)|mnt\/(?:volumes|managedbackups)|media(?=\/\w)|etc\/(?:nginx(?!\/(?:sites-|conf\.d|modules-))|unbound)|apps\.swap)(?![\w.-])(?:\/[\w.@-]*)*/ };

	const rules = [
		{
			match: [new RegExp(`${CMD_START}cloudron(?:-support)?`), /[ \t]+/, /[a-z][a-z-]*/],
			scope: { 1: 'cloudron-cli', 3: 'cloudron-sub' },
		},
		{ scope: 'cloudron-cli', match: new RegExp(`${CMD_START}cloudron(?:-support)?(?=\\s|$)`) },
		{
			match: [/(?<=^[ \t]*|[|;&(][ \t]*|\bsudo[ \t]+)gosu/, /[ \t]+/, /[\w.-]+:[\w.-]+/],
			scope: { 1: 'cloudron-tool', 3: 'cloudron-user' },
		},
		{ scope: 'cloudron-tool', match: new RegExp(`${CMD_START}(?:${TOOLS.map(t => t.replace(/[-.]/g, '\\$&')).join('|')})(?=\\s|$)`) },
		{ scope: 'cloudron-flag', match: /(?<=\s)--?[a-zA-Z][\w-]*/ },
		env,
		path,
	];

	lang.contains.unshift(...rules);
	for (const mode of lang.contains) {
		if (mode.className === 'string' || mode.scope === 'string') {
			// single-quoted strings have no contains, variables do not expand there
			mode.contains = mode.contains ? [env, path, ...mode.contains] : [path];
		}
	}
	return lang;
}

export function extendDockerfile(lang) {
	lang.contains.unshift({ scope: 'cloudron-image', match: /\bcloudron\/[\w.-]+(?::[\w.-]+)?(?:@sha256:[a-f0-9]+)?/ });
	return lang;
}

