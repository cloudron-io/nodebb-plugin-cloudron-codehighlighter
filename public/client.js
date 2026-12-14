'use strict';

(async () => {
	const [plugin, translator, hooks, markdown] = await app.require(['cloudron-codehighlighter', 'translator', 'hooks', 'markdown']);
	plugin.install({
		...config.cloudronCodehighlighter,
		translate: key => translator.translate(key),
		// nodebb-plugin-markdown decides on line numbers from its alias map, built once in initHljs()
		rebuildAliases: () => markdown.buildAliasMap(),
	});
	hooks.on('action:ajaxify.start', plugin.hideTip);
})();
