// Pack the game into one HTML file that works without a server: node scripts/bundle.mjs [output]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), pub = join(root, 'public');
const out = process.argv[2] || join(root, 'dist', 'pawville.html');
const read = file => readFileSync(join(pub, file), 'utf8').trim();
let html = readFileSync(join(pub, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => `<style>${read(file)}</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, file) => {
  const code = read(file);
  if (code.includes('</script')) throw Error(file + ' contains a closing script tag');
  return `<script>\n${code}\n</script>`;
});
if (/(?:src|href)="(?:js|css)\//.test(html)) throw Error('Something was not packed.');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
