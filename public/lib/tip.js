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

function scopeOf(span) {
	return [...span.classList].find(c => c.startsWith('hljs-cloudron-'))?.slice(5);
}

let options;
const labels = new Map();

async function open(span) {
	const text = span.textContent.trim();
	const rule = findRule(options.rules, scopeOf(span), text);
	if (!rule) {
		return;
	}
	const key = `[[${NS}:hint.${rule.id}, ${text}]]`;
	if (!labels.has(key)) {
		labels.set(key, await options.translate(key));
	}
	show(span, labels.get(key), options.docs + rule.path);
}

const hintOf = target => target instanceof Element && target.closest('.cr-doc-hint');

// Delegated, because highlightjs-line-numbers rebuilds the block HTML after highlighting and drops per-span listeners.
function listen() {
	document.addEventListener('mouseover', (e) => {
		const span = hintOf(e.target);
		if (span && span !== hintOf(e.relatedTarget)) {
			open(span);
		}
	});
	document.addEventListener('mouseout', (e) => {
		const span = hintOf(e.target);
		if (span && span !== hintOf(e.relatedTarget)) {
			scheduleHide();
		}
	});
	document.addEventListener('click', (e) => {
		const span = hintOf(e.target);
		if (span) {
			open(span);
		}
	});
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			hideTip();
		}
	});
	document.addEventListener('scroll', (e) => {
		if (e.target instanceof Element && e.target.closest('pre')) {
			hideTip();
		}
	}, true);
}

// translate(key) resolves a "[[ns:key, arg]]" string, NodeBB's translator in the forum.
export function attach(code, opts) {
	if (!tip) {
		options = opts;
		createTip('');
		opts.translate(`[[${NS}:docs-link]]`).then((t) => { link.textContent = t; });
		listen();
	}
	code.querySelectorAll('[class*="hljs-cloudron-"]').forEach((span) => {
		if (findRule(options.rules, scopeOf(span), span.textContent.trim())) {
			span.classList.add('cr-doc-hint');
		}
	});
}
