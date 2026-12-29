// The pages of `examples`, which show the parts as another site would: http://localhost:4732.
import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const PORT = 4732;
const KINDS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };

function fileOf(address: string): string | null {
  const name = address.split('?')[0].slice(1) || 'parts.html';
  if (/^catalogue\/[\w-]+\.json\.gz$/.test(name)) return `data/${name}`;
  if (name === 'yobrix.js') return 'dist/yobrix.js';
  return /^[\w-]+(\.yobrix)?\.(html|json)$/.test(name) ? `examples/${name}` : null;
}

createServer(({ url = '/' }, answer) => {
  const file = fileOf(url);
  if (!file || !existsSync(file)) return void answer.writeHead(404).end();
  answer.writeHead(200, { 'content-type': KINDS[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  createReadStream(file).pipe(answer);
}).listen(PORT, '127.0.0.1', () => process.stdout.write(`http://localhost:${PORT}\n`));
