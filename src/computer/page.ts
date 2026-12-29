// `yobrix page`: serves the page and the catalogue of this computer, to this computer only.
import { existsSync, readFileSync } from 'node:fs';
import { type Server, createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PORT = 4730;
const HERE = '127.0.0.1';
/** From `src/computer` as from `dist/computer`. */
const BUILT = fileURLToPath(new URL('../../dist/app', import.meta.url));
const KINDS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.gz': 'application/octet-stream',
};

/** The file that an address asks for; null when it is none of ours. */
export function fileOf(address: string, catalogue: string, page = BUILT): string | null {
  const [said] = address.split('?');
  const asked = said === '/' ? '/index.html' : said;
  const inCatalogue = /^\/catalogue\/([\w-]+\.json\.gz)$/.exec(asked)?.[1];
  if (inCatalogue) return path.join(catalogue, inCatalogue);
  return /^\/(assets\/)?[\w-]+\.\w+$/.test(asked) ? path.join(page, asked) : null;
}

export const isBuilt = (): boolean => existsSync(path.join(BUILT, 'index.html'));

export function servePage(catalogue: string, port: number): Promise<Server> {
  const server = createServer(({ url, method, headers }, answer) => {
    const file = method === 'GET' ? fileOf(url ?? '/', catalogue) : null;
    // Another site cannot pass for this computer.
    const isHere = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(headers.host ?? '');
    if (!isHere || !file || !existsSync(file)) answer.writeHead(404, { 'content-type': 'text/plain' }).end('404');
    else answer.writeHead(200, { 'content-type': KINDS[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(file));
  });
  return new Promise((done, fail) => server.once('error', fail).listen(port, HERE, () => done(server)));
}
