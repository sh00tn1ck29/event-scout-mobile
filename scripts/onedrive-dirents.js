const fs = require('node:fs');
const path = require('node:path');

// OneDrive placeholders can appear as symlinks in readdir's Dirent objects,
// even though lstat correctly identifies them as ordinary files/directories.
// Metro and Expo Router both consume these objects when discovering files.
function normalize(directory, entries) {
  if (!Array.isArray(entries)) return entries;

  for (const entry of entries) {
    if (typeof entry.isSymbolicLink !== 'function' || !entry.isSymbolicLink()) continue;

    try {
      const stat = fs.lstatSync(path.join(directory, entry.name.toString()));
      if (stat.isSymbolicLink()) continue;

      for (const method of [
        'isFile', 'isDirectory', 'isSymbolicLink', 'isBlockDevice',
        'isCharacterDevice', 'isFIFO', 'isSocket',
      ]) {
        entry[method] = stat[method].bind(stat);
      }
    } catch {
      // Files can disappear while Metro is scanning; let it handle that race.
    }
  }

  return entries;
}

function install() {
  const marker = Symbol.for('event-scout.onedrive-dirents');
  if (fs[marker]) return;
  fs[marker] = true;

  const readdir = fs.readdir;
  fs.readdir = function (directory, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = undefined;
    }
    return readdir.call(this, directory, options, (error, entries) => {
      callback(error, error ? entries : normalize(directory, entries));
    });
  };

  const readdirSync = fs.readdirSync;
  fs.readdirSync = function (directory, options) {
    return normalize(directory, readdirSync.call(this, directory, options));
  };
}

module.exports = { install };
