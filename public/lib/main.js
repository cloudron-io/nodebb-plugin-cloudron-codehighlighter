import bash from 'highlight.js/lib/languages/bash';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import ini from 'highlight.js/lib/languages/ini';
import nginx from 'highlight.js/lib/languages/nginx';

import { extendBash, extendDockerfile } from './grammar';
import { attach, hideTip } from './tip';

export { hideTip };

function extend(hljs, options) {
	hljs.registerLanguage('bash', h => extendBash(bash(h)));
	hljs.registerLanguage('dockerfile', h => extendDockerfile(dockerfile(h)));
	hljs.registerLanguage('nginx', nginx);
	// aliases in the definition, not registerAliases(): nodebb-plugin-markdown reads them for line numbers
	hljs.registerLanguage('ini', (h) => {
		const lang = ini(h);
		lang.aliases = [...(lang.aliases || []), 'env', 'dotenv', 'conf'];
		return lang;
	});

	const highlightElement = hljs.highlightElement.bind(hljs);
	hljs.highlightElement = (block) => {
		highlightElement(block);
		attach(block, options);
	};
	return hljs;
}

// nodebb-plugin-markdown assigns window.hljs in initHljs() right before highlighting, the setter hooks in there.
export function install(options) {
	if (window.hljs) {
		extend(window.hljs, options);
		options.rebuildAliases?.();
		document.querySelectorAll('pre.markdown-highlight > code.hljs').forEach((block) => {
			// highlightjs-line-numbers keeps one table row per line, without the newlines
			const lines = block.querySelectorAll('td.hljs-ln-code');
			block.textContent = lines.length ? Array.from(lines, td => td.textContent).join('\n') : block.textContent;
			delete block.dataset.highlighted;
			window.hljs.highlightElement(block);
			if (lines.length) {
				window.hljs.lineNumbersBlock(block);
			}
		});
		return;
	}
	let instance;
	Object.defineProperty(window, 'hljs', {
		configurable: true,
		get: () => instance,
		set: (hljs) => { instance = hljs && extend(hljs, options); },
	});
}
