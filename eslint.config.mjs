import serverConfig from 'eslint-config-nodebb';
import publicConfig from 'eslint-config-nodebb/public';

export default [
	{ ignores: ['preview/preview.html'] },
	...publicConfig,
	...serverConfig,
	...serverConfig.map(config => ({ ...config, files: ['preview/**/*.js', 'scripts/**/*.js', 'test/**/*.js'] })),
];
