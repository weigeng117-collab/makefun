import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';

function compress(source) {
  return brotliCompressSync(source, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).toString('base64');
}

if (process.argv[2] === '--compact') {
  // esbuild is pinned here for the build only. The bundled solver's imports
  // are limited to Node built-ins and it can run with the network disabled.
  const entry = fileURLToPath(new URL('main.ts', import.meta.url));
  const bundled = execFileSync('npm', [
    'exec', '--yes', '--package=esbuild@0.25.12', '--', 'esbuild', entry,
    '--bundle', '--format=esm', '--platform=node', '--target=node22', '--minify',
    '--legal-comments=none',
  ]);
  const payload = compress(bundled);
  writeFileSync(1, [
    'import{brotliDecompressSync as u}from"node:zlib";',
    'await import("data:text/javascript;base64,"+u(Buffer.from("' + payload + '","base64")).toString("base64"));',
    '',
  ].join('\n'));
  process.exit(0);
}

const files = ['cube.mjs', 'views.mjs', 'min2phase.cjs', 'solver.mjs', 'main.ts'];
const sources = Object.fromEntries(files.map(file => [
  file, readFileSync(new URL(file, import.meta.url), 'utf8'),
]));
sources['min2phase.cjs'] += '\nexport default min2phase;\n';
const payload = compress(Buffer.from(JSON.stringify(sources)));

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
