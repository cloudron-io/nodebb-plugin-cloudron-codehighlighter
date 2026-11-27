'use strict';

const hints = require('./data/hints.json');

exports.getConfig = async (config) => {
	config.cloudronCodehighlighter = hints;
	return config;
};
