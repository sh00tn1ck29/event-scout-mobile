const { getDefaultConfig } = require('expo/metro-config');

if (process.platform === 'win32') {
  require('./scripts/onedrive-dirents').install();
}

module.exports = getDefaultConfig(__dirname);
