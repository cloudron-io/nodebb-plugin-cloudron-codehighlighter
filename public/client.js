'use strict';

require(['cloudron-codehighlighter', 'translator', 'hooks'], (plugin, translator, hooks) => {
	plugin.install({
		...config.cloudronCodehighlighter,
		translate: key => translator.translate(key),
	});
	hooks.on('action:ajaxify.start', plugin.hideTip);
});
