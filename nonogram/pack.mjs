import { readFileSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';

const source = readFileSync(new URL('./main.ts', import.meta.url));
const payload = brotliCompressSync(source, {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
}).toString('base64');

// The entry contains the entire reviewed solver and imports only Node built-ins.
process.stdout.write(
  'import{brotliDecompressSync as unpack}from"node:zlib";\n'
  + 'const code=unpack(Buffer.from("' + payload + '","base64"));\n'
  + '(await import("data:text/javascript;base64,"+code.toString("base64"))).run();\n',
);
