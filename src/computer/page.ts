// `yobrix page`: serves the page and the catalogue of this computer, to this computer only; with a project, its file too, to read and to write.
import { existsSync, readFileSync } from 'node:fs';
import { type IncomingMessage, type Server, type ServerResponse, createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Say } from '../i18n/words.ts';
import { isPhoto } from '../model/catalogue/photos.ts';
import { getPhotos, linksIn, missingIn } from './photos.ts';
import { projectOf, textIn, versionOf, whyOf, writeWhole } from './project-file.ts';

export const PORT = 4730;
const HERE = '127.0.0.1';
/** From `src/computer` as from `dist/computer`. */
const BUILT = fileURLToPath(new URL('../../dist/app', import.meta.url));
const KINDS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.gz': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
};
/** No project is as long (bytes). */
const LONGEST = 20_000_000;

export interface Served {
  /** The folder of the catalogue. */
  catalogue: string;
  /** The folder of the photos of the parts. */
  photos: string;
  /** The file that the page works on. */
  project?: string;
  /** What starts the server of an assistant on this file. */
  command?: string;
  say: Say;
}

/** The file that an address asks for; null when it is none of ours. */
export function fileOf(address: string, { catalogue, photos }: Pick<Served, 'catalogue' | 'photos'>, page = BUILT): string | null {
  const [said] = address.split('?');
  const asked = said === '/' ? '/index.html' : said;
  const inCatalogue = /^\/catalogue\/([\w-]+\.json\.gz)$/.exec(asked)?.[1];
  if (inCatalogue) return path.join(catalogue, inCatalogue);
  const photo = /^\/photos\/(.+)$/.exec(asked)?.[1];
  if (photo) return isPhoto(photo) ? path.join(photos, photo) : null;
  return /^\/(assets\/)?[\w-]+\.\w+$/.test(asked) ? path.join(page, asked) : null;
}

export const isBuilt = (): boolean => existsSync(path.join(BUILT, 'index.html'));

/** The page knows by itself that it can ask for photos, and that it has a file to work on. */
function withMeans(html: string, { project, command = '' }: Served): string {
  const page = html.replace('<head>', '<head><meta name="yobrix-photos">');
  if (!project) return page;
  const said = JSON.stringify({ name: path.basename(project), command }).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  return page.replace('<head>', () => `<head><meta name="yobrix-project" content="${said}">`);
}

/** Another site cannot pass for this computer, and a page of another site cannot write here. */
function isFromHere({ headers: { host = '', origin } }: IncomingMessage): boolean {
  return /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) && (origin === undefined || origin === `http://${host}`);
}

async function bodyOf(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    length += chunk.length;
    if (length > LONGEST) throw new Error('413');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Gives the project, or writes it when it is still the one that the page read. */
async function answerProject(request: IncomingMessage, answer: ServerResponse, file: string, say: Say): Promise<void> {
  const { method, headers } = request;
  const version = () => versionOf(textIn(file, say));
  if (method === 'GET') {
    const text = textIn(file, say);
    const etag = versionOf(text);
    if (headers['if-none-match'] === etag) answer.writeHead(304).end();
    else answer.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', etag }).end(text);
  } else if (method === 'PUT') {
    const text = await bodyOf(request);
    projectOf(text, file, say);
    if (headers['if-match'] !== version()) return void answer.writeHead(412).end();
    writeWhole(file, text);
    answer.writeHead(204, { etag: versionOf(text) }).end();
  } else answer.writeHead(405).end();
}

/** Tells which photos are not here, or gets them. */
async function answerPhotos(request: IncomingMessage, answer: ServerResponse, folder: string): Promise<void> {
  const links = linksIn(await bodyOf(request));
  if (!links) return void answer.writeHead(400).end();
  if (request.method === 'PUT') {
    await getPhotos(folder, links);
    answer.writeHead(204).end();
  } else answer.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(missingIn(folder, links)));
}

function answerFile(address: string, answer: ServerResponse, served: Served): void {
  const file = fileOf(address, served);
  if (!file || !existsSync(file)) return void answer.writeHead(404, { 'content-type': 'text/plain' }).end('404');
  const isPage = path.extname(file) === '.html';
  answer.writeHead(200, { 'content-type': KINDS[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' })
    .end(isPage ? withMeans(readFileSync(file, 'utf8'), served) : readFileSync(file));
}

export function servePage(served: Served, port: number): Promise<Server> {
  const { project, say } = served;
  const server = createServer((request, answer) => {
    const { url = '/', method } = request;
    const [asked] = url.split('?');
    const refuse = (error: unknown) => answer.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }).end(whyOf(error));
    if (!isFromHere(request)) answer.writeHead(404, { 'content-type': 'text/plain' }).end('404');
    else if (project && asked === '/project') answerProject(request, answer, project, say).catch(refuse);
    else if (asked === '/photos' && (method === 'POST' || method === 'PUT')) answerPhotos(request, answer, served.photos).catch(refuse);
    else if (method === 'GET') answerFile(url, answer, served);
    else answer.writeHead(405).end();
  });
  return new Promise((done, fail) => server.once('error', fail).listen(port, HERE, () => done(server)));
}
