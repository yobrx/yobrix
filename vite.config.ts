import { existsSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { type Plugin, defineConfig } from 'vite';

const ICON = 'docs/images/icon.svg';
const CATALOGUE = 'data/catalogue/';

/** The icon beside the page, and while one works on it, the catalogue of this computer. A built page never holds a catalogue. */
const beside: Plugin = {
  name: 'yobrix-beside',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'icon.svg', source: readFileSync(ICON) });
  },
  configureServer({ middlewares }) {
    middlewares.use((request, answer, next) => {
      const name = /^\/catalogue\/([\w-]+\.json\.gz)$/.exec(request.url ?? '')?.[1];
      if (request.url === '/icon.svg') answer.setHeader('content-type', 'image/svg+xml').end(readFileSync(ICON));
      else if (name && existsSync(CATALOGUE + name)) answer.setHeader('content-type', 'application/octet-stream').end(readFileSync(CATALOGUE + name));
      else next();
    });
  },
};

export default defineConfig({
  root: 'src/app',
  base: './',
  plugins: [react(), beside],
  build: { outDir: '../../dist/app', emptyOutDir: true },
  server: { port: 4731, host: '127.0.0.1' },
});
