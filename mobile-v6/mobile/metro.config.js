// Metro configuration for the RATATAI mobile prototype.
//
// The app reuses framework-free modules from the website (../src/domain,
// ../src/lib, ../src/i18n). Only that folder is watched: the website's own
// node_modules stay invisible to Metro, so every package — zod included — is
// resolved from mobile/node_modules and the app builds without `npm ci` at the
// repository root.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const sharedSource = path.resolve(projectRoot, '..', 'src');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [sharedSource];
config.resolver.nodeModulesPaths = [path.join(projectRoot, 'node_modules')];

module.exports = config;
