export const NS = 'cloudron-codehighlighter';

export function tokenName(scope, text) {
	return scope === 'cloudron-env' ? text.replace(/^\$\{?CLOUDRON_|\}$/g, '') : text;
}

export function findRule(rules, scope, text) {
	const name = tokenName(scope, text);
	return rules.find(rule => rule.scope === scope &&
		(rule.text === undefined || rule.text === name) &&
		(rule.pattern === undefined || new RegExp(rule.pattern).test(name))) || null;
}

let tip;
let desc;
let link;
let hideTimer;

function createTip(linkText) {
	tip = document.createElement('div');
	tip.className = 'cr-doc-tip';
	tip.setAttribute('role', 'tooltip');
	tip.hidden = true;
	desc = document.createElement('span');
	link = document.createElement('a');
	link.target = '_blank';
	link.rel = 'noopener';
	link.textContent = linkText;
	tip.append(desc, link);
	tip.addEventListener('mouseenter', () => clearTimeout(hideTimer));
	tip.addEventListener('mouseleave', scheduleHide);
	document.body.append(tip);
}

export function hideTip() {
	if (tip) {
		tip.hidden = true;
	}
}

function scheduleHide() {
	hideTimer = setTimeout(hideTip, 300);
}

function show(span, text, url) {
	clearTimeout(hideTimer);
	desc.textContent = text;
	link.href = url;
	link.title = url.replace('https://', '');
	const theme = span.closest('[data-bs-theme]');
	if (theme) {
		tip.dataset.bsTheme = theme.dataset.bsTheme;
	} else {
		delete tip.dataset.bsTheme;
	}
	tip.hidden = false;
	const s = span.getBoundingClientRect();
	const left = Math.max(4, Math.min(s.left, document.documentElement.clientWidth - tip.offsetWidth - 4));
	const above = s.top - tip.offsetHeight - 4;
	tip.style.left = `${left + window.scrollX}px`;
	tip.style.top = `${(above >= 0 ? above : s.bottom + 4) + window.scrollY}px`;
}

// translate(key) resolves a "[[ns:key, arg]]" string, NodeBB's translator in the forum.
export function attach(code, { docs, rules, translate }) {
	if (!tip) {
		createTip('');
		translate(`[[${NS}:docs-link]]`).then((t) => { link.textContent = t; });
	}
	code.querySelectorAll('[class*="hljs-cloudron-"]').forEach((span) => {
		const scope = [...span.classList].find(c => c.startsWith('hljs-cloudron-'))?.slice(5);
		const text = span.textContent.trim();
		const rule = findRule(rules, scope, text);
		if (!rule) {
			return;
		}
		let label;
		const open = async () => {
			label = label || await translate(`[[${NS}:hint.${rule.id}, ${text}]]`);
			show(span, label, docs + rule.path);
		};
		span.classList.add('cr-doc-hint');
		span.addEventListener('mouseenter', open);
		span.addEventListener('mouseleave', scheduleHide);
		span.addEventListener('click', open);
	});
	code.addEventListener('scroll', hideTip);
}
