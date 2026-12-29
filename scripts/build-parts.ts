// The parts for other pages, in one file with nothing to add: React and the styles are in it. See docs/embedding.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const TO = 'dist/yobrix.js';
/** What it may weigh at most once packed, in bytes. */
const MOST = 140_000;

await build({
  configFile: false,
  logLevel: 'warn',
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'dist', emptyOutDir: false, target: 'es2024', cssTarget: 'esnext',
    lib: { entry: 'src/parts/index.ts', formats: ['es'], fileName: () => 'yobrix.js' },
    rolldownOptions: { output: { minify: true, codeSplitting: false } },
  },
});
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const code = `/*! YoBriX ${version}, MPL-2.0. With React, MIT: see THIRD-PARTY.txt */\n${readFileSync(TO, 'utf8')}`;
writeFileSync(TO, code);
const weight = gzipSync(code).length;
if (weight > MOST) throw new Error(`${TO} weighs ${weight} bytes, and ${MOST} is the most`);

const licences = ['react', 'react-dom', 'scheduler'].map((name) => `${name}\n\n${readFileSync(`node_modules/${name}/LICENSE`, 'utf8')}`);
for (const folder of ['dist', 'dist/app']) writeFileSync(`${folder}/THIRD-PARTY.txt`, licences.join('\n\n'));
process.stdout.write(`${TO}: ${Math.round(weight / 1000)} KB packed\n`);
