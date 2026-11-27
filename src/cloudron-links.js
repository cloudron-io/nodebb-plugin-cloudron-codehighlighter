(function (root) {
	'use strict';

	const DOCS = 'https://docs.cloudron.io';
	const CLI = `${DOCS}/packaging/cli/`;
	const ADDONS = `${DOCS}/packaging/addons/`;
	const CHEAT = `${DOCS}/packaging/cheat-sheet/`;

	const SUBCOMMANDS = {
		exec: ['execute-a-command', 'Run a command or open a shell inside an app'],
		logs: ['viewing-logs', 'Show the logs of an app'],
		push: ['pushing-a-file', 'Copy a file from your computer into an app'],
		pull: ['pulling-a-file', 'Copy a file from an app to your computer'],
		sync: ['syncing-files-and-directories', 'Sync a local directory into an app'],
		env: ['environment-variables', 'Set or list custom environment variables of an app'],
		login: ['login', 'Log the CLI in to a Cloudron server'],
		list: ['listing-apps', 'List the apps installed on a server'],
		install: [null, 'Install a custom app build'],
		update: [null, 'Update an app to a new build or image'],
		debug: [null, 'Put an app into debug mode'],
		versions: [`${DOCS}/packaging/versions/`, 'Manage CloudronVersions.json for publishing'],
	};

	const ADDON_ENV = [
		[/^MAIL_(IMAPS?|POP)/, 'recvmail', 'Recvmail'],
		[/^MAIL_/, 'sendmail', 'Sendmail'],
		[/^EMAIL_/, 'email', 'Email'],
		[/^MYSQL_/, 'mysql', 'MySQL'],
		[/^POSTGRESQL_/, 'postgresql', 'PostgreSQL'],
		[/^MONGODB_/, 'mongodb', 'MongoDB'],
		[/^REDIS_/, 'redis', 'Redis'],
		[/^LDAP_/, 'ldap', 'LDAP'],
		[/^OIDC_/, 'oidc', 'OIDC'],
		[/^TURN_/, 'turn', 'TURN'],
		[/^SCIM_/, 'scim', 'SCIM'],
		[/^DOCKER_/, 'docker', 'Docker'],
	];

	function infoFor(span) {
		const text = span.textContent.trim();
		const cls = span.classList;
		if (cls.contains('hljs-cloudron-cli')) {
			if (text === 'cloudron-support') {
				return { text: 'Cloudron server troubleshooting tool, run as root on the server', url: `${DOCS}/troubleshooting/#troubleshooting-tool` };
			}
			return { text: 'The Cloudron CLI, builds and manages apps from your computer', url: CLI };
		}
		if (cls.contains('hljs-cloudron-sub')) {
			const [target, desc] = SUBCOMMANDS[text] || [null, `cloudron ${text} subcommand`];
			const url = !target ? CLI : target.startsWith('http') ? target : `${CLI}#${target}`;
			return { text: desc, url };
		}
		if (cls.contains('hljs-cloudron-env')) {
			const name = text.replace(/^\$\{?CLOUDRON_|\}$/g, '');
			const hit = ADDON_ENV.find(([re]) => re.test(name));
			return hit ?
				{ text: `Set by the ${hit[2]} addon`, url: `${ADDONS}#${hit[1]}` } :
				{ text: 'Set by Cloudron in the app container', url: `${CHEAT}#environment-variables` };
		}
		if (cls.contains('hljs-cloudron-tool') && text === 'gosu') {
			return { text: 'Run a command as another user, used to drop root in start scripts', url: `${CHEAT}#non-root-user` };
		}
		if (cls.contains('hljs-cloudron-path')) {
			if (text.startsWith('/app/data')) {
				return { text: 'Persistent app data, included in backups', url: `${CHEAT}#filesystem` };
			}
			if (text.startsWith('/app/code')) {
				return { text: 'App code from the image, read-only at runtime', url: `${CHEAT}#filesystem` };
			}
		}
		if (cls.contains('hljs-cloudron-image')) {
			return { text: 'Cloudron base image for app packages', url: `${CHEAT}#base-images` };
		}
		return null;
	}

	function attach(code) {
		const pre = code.closest('pre');
		pre.style.position = 'relative';

		const tip = document.createElement('div');
		tip.className = 'cr-doc-tip';
		tip.setAttribute('role', 'tooltip');
		tip.hidden = true;
		const desc = document.createElement('span');
		const link = document.createElement('a');
		link.target = '_blank';
		link.rel = 'noopener';
		link.dataset.noExternalMark = '';
		link.textContent = 'Docs ↗';
		tip.append(desc, link);
		pre.append(tip);

		let hideTimer;
		const hide = () => { hideTimer = setTimeout(() => { tip.hidden = true; }, 300); };
		const show = (span, info) => {
			clearTimeout(hideTimer);
			desc.textContent = info.text;
			link.href = info.url;
			link.title = info.url.replace('https://', '');
			tip.hidden = false;
			const s = span.getBoundingClientRect();
			const p = pre.getBoundingClientRect();
			const left = Math.max(4, Math.min(s.left - p.left, p.width - tip.offsetWidth - 4));
			const above = s.top - p.top - tip.offsetHeight - 4;
			tip.style.left = `${left}px`;
			tip.style.top = `${above >= 0 ? above : s.bottom - p.top + 4}px`;
		};

		code.querySelectorAll('[class*="hljs-cloudron-"]').forEach((span) => {
			const info = infoFor(span);
			if (!info) {
				return;
			}
			span.classList.add('cr-doc-hint');
			span.addEventListener('mouseenter', () => show(span, info));
			span.addEventListener('mouseleave', hide);
			span.addEventListener('click', () => show(span, info));
		});
		tip.addEventListener('mouseenter', () => clearTimeout(hideTimer));
		tip.addEventListener('mouseleave', hide);
		code.addEventListener('scroll', () => { tip.hidden = true; });
	}

	root.cloudronDocLinks = { infoFor, attach };
}(typeof window !== 'undefined' ? window : globalThis));
