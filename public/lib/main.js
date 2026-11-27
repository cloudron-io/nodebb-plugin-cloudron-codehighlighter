import bash from 'highlight.js/lib/languages/bash';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import nginx from 'highlight.js/lib/languages/nginx';

import { extendBash, extendDockerfile } from './grammar';
import { attach, hideTip } from './tip';

export { hideTip };

function extend(hljs, options) {
	hljs.registerLanguage('bash', h => extendBash(bash(h)));
	hljs.registerLanguage('dockerfile', h => extendDockerfile(dockerfile(h)));
	hljs.registerLanguage('nginx', nginx);
	hljs.registerAliases(['env', 'dotenv', 'conf'], { languageName: 'ini' });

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
		document.querySelectorAll('pre.markdown-highlight > code.hljs').forEach((block) => {
			block.textContent = block.textContent;
			delete block.dataset.highlighted;
			window.hljs.highlightElement(block);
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
