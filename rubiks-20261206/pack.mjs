import { readFileSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';

const files = ['cube.mjs', 'views.mjs', 'min2phase.cjs', 'solver.mjs', 'main.ts'];
const sources = Object.fromEntries(files.map(file => [
  file, readFileSync(new URL(file, import.meta.url), 'utf8'),
]));
sources['min2phase.cjs'] += '\nexport default min2phase;\n';
const payload = brotliCompressSync(Buffer.from(JSON.stringify(sources)), {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
}).toString('base64');

// The package contains every program module. Only built-in imports remain
// external. Resolve our static relative imports into in-memory module URLs.
process.stdout.write([
  'import { brotliDecompressSync } from "node:zlib";',
  'const sources = JSON.parse(brotliDecompressSync(Buffer.from("' + payload + '", "base64")));',
  'const urls = new Map();',
  'function moduleUrl(name) {',
  '  if (!urls.has(name)) {',
  String.raw`    const source = sources[name].replace(/^(import [^\n]+ from )'\.\/([^']+)';$/gm,`,
  '      (_, declaration, file) => declaration + JSON.stringify(moduleUrl(file)) + ";");',
  '    urls.set(name, "data:text/javascript;base64," + Buffer.from(source).toString("base64"));',
  '  }',
  '  return urls.get(name);',
  '}',
  'await import(moduleUrl("main.ts"));',
  '',
].join('\n'));
