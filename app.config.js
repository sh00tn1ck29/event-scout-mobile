if (process.platform === 'win32') {
  // Load before Expo Router generates its route types, as well as before Metro.
  require('./scripts/onedrive-dirents').install();
}

module.exports = ({ config }) => config;
