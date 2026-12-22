import fs from 'node:fs';
const read = path => fs.readFileSync(path,'utf8');
const page = read('public-src/index.html');
const base64 = path => fs.readFileSync(path).toString('base64');
const downloads = {
  'Animal-Rescue.zip': base64('public-src/Animal-Rescue.zip'),
  'Animal-Rescue-source.zip': base64('dist/Animal-Rescue-source.zip'),
};
fs.writeFileSync('worker/index.js', [
  'const page='+JSON.stringify(page)+';',
  'const downloads='+JSON.stringify(downloads)+';',
  read('public-src/room-engine.mjs').replace('export default playRoom;', ''),
  read('worker/rooms.mjs'),
].join('\n'));
