/**
 * Pakuje projekt do ZIP-a do oddania na Moodle:  npm run pack -- etap2
 *
 * - pomija node_modules, .expo, .git, dist i inne foldery generowane,
 * - zapisuje ścieżki z "/" (archiwa z Eksploratora/Compress-Archive używają "\",
 *   co na Linuksie/macOS rozpakowuje się jako płaskie pliki i psuje expo-router),
 * - dołącza folder screenshots/, jeśli istnieje.
 *
 * Bez zewnętrznych bibliotek — tylko Node 22+ (zlib.crc32).
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const EXCLUDED = new Set(['node_modules', '.expo', '.git', 'dist', 'web-build', '.kotlin', 'android', 'ios']);
const EXCLUDED_FILES = new Set(['expo-env.d.ts', '.DS_Store']);
const name = (process.argv[2] || 'event-scout').replace(/[^\w.-]/g, '_');
const output = path.join(ROOT, `${name}.zip`);

function collect(dir, prefix = '') {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED.has(entry.name) || EXCLUDED_FILES.has(entry.name) || entry.name.endsWith('.zip')) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collect(full, rel));
    else if (entry.isFile()) files.push({ rel, full });
  }
  return files;
}

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

const files = collect(ROOT);
const local = [];
const central = [];
let offset = 0;

for (const { rel, full } of files) {
  const data = fs.readFileSync(full);
  const compressed = zlib.deflateRawSync(data, { level: 9 });
  const nameBuf = Buffer.from(rel, 'utf8');
  const crc = zlib.crc32(data);
  const { time, day } = dosDateTime(fs.statSync(full).mtime);

  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6); // nazwy w UTF-8 (polskie znaki)
  header.writeUInt16LE(8, 8); // deflate
  header.writeUInt16LE(time, 10);
  header.writeUInt16LE(day, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(nameBuf.length, 26);
  local.push(header, nameBuf, compressed);

  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(20, 4);
  entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(0x0800, 8);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt16LE(time, 12);
  entry.writeUInt16LE(day, 14);
  entry.writeUInt32LE(crc, 16);
  entry.writeUInt32LE(compressed.length, 20);
  entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(nameBuf.length, 28);
  entry.writeUInt32LE(offset, 42);
  central.push(entry, nameBuf);

  offset += header.length + nameBuf.length + compressed.length;
}

const centralSize = central.reduce((sum, b) => sum + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

fs.writeFileSync(output, Buffer.concat([...local, ...central, end]));

const hasScreens = files.some((f) => f.rel.startsWith('screenshots/'));
console.log(`Zapisano ${path.basename(output)} (${files.length} plików, ${(fs.statSync(output).size / 1024 / 1024).toFixed(1)} MB)`);
if (!hasScreens) console.warn('UWAGA: brak folderu screenshots/ — dodaj zrzuty z Expo Go przed oddaniem!');
