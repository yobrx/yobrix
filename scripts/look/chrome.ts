// A Chrome without a window and with an empty profile, driven through its own protocol: no package is needed. For the pictures of the
// documentation.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export type Point = [x: number, y: number];
export interface Screen { width: number; height: number; isPhone?: boolean; isDark?: boolean }

const PLACES = [
  process.env.CHROME ?? '', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const LONGEST = 20_000;
export const wait = (ms: number) => new Promise((later) => { setTimeout(later, ms); });

interface Answer { id?: number; method?: string; params?: Record<string, unknown>; result?: unknown; error?: { message: string } }

export class Page {
  /** What the page complained about. */
  readonly complaints: string[] = [];
  readonly #socket: WebSocket;
  readonly #waiting = new Map<number, (answer: Answer) => void>();
  #carried: unknown = null;

  constructor(socket: WebSocket) {
    this.#socket = socket;
    socket.onmessage = ({ data }) => this.#hear(JSON.parse(String(data)) as Answer);
  }

  #hear({ id, method, params, ...rest }: Answer): void {
    if (id !== undefined) this.#waiting.get(id)?.({ id, ...rest });
    else if (method === 'Input.dragIntercepted') this.#carried = params?.data;
    else if (method === 'Runtime.exceptionThrown') this.complaints.push(JSON.stringify(params?.exceptionDetails));
  }

  async ask<T = unknown>(method: string, params: object = {}): Promise<T> {
    const id = this.#waiting.size + 1;
    const { result, error } = await new Promise<Answer>((done) => {
      this.#waiting.set(id, done);
      this.#socket.send(JSON.stringify({ id, method, params }));
    });
    if (error) throw new Error(`${method}: ${error.message}`);
    return result as T;
  }

  /** Runs a function in the page: it only sees what it is given, and what the page has. */
  async run<A extends unknown[], T>(work: (...given: A) => T | Promise<T>, ...given: A): Promise<T> {
    const { result, exceptionDetails } = await this.ask<{ result: { value: T }; exceptionDetails?: object }>('Runtime.evaluate', {
      expression: `(${work})(...${JSON.stringify(given)})`, awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(JSON.stringify(exceptionDetails));
    return result.value;
  }

  async until(selector: string): Promise<void> {
    for (const end = Date.now() + LONGEST; !await this.run((x) => !!document.querySelector(x), selector); await wait(50))
      if (Date.now() > end) throw new Error(`Nothing is ${selector}`);
    await wait(250);
  }

  async wear({ width, height, isPhone = false, isDark = false }: Screen): Promise<void> {
    await this.ask('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: isPhone ? 2 : 1, mobile: isPhone });
    await this.ask('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: isDark ? 'dark' : 'light' }] });
  }

  mouse(type: string, [x, y]: Point, buttons = 0): Promise<unknown> {
    return this.ask('Input.dispatchMouseEvent', { type, x, y, buttons, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', clickCount: 1 });
  }

  /** Takes hold of something, goes through the points and lets go at the last one. `each`: what is done at each of them. */
  async drag(from: Point, points: Point[], each: (point: Point) => Promise<void>): Promise<void> {
    await this.ask('Input.setInterceptDrags', { enabled: true });
    await this.mouse('mousePressed', from, 1);
    // It starts once the mouse went a little way.
    for (const far of [4, 12]) await this.mouse('mouseMoved', [from[0] + far, from[1]], 1);
    await wait(200);
    if (!this.#carried) throw new Error('Nothing was taken hold of');
    await this.#over('dragEnter', from);
    for (const point of points) {
      await this.#over('dragOver', point);
      await each(point);
    }
    await this.#over('drop', points.at(-1)!);
    await this.mouse('mouseReleased', points.at(-1)!);
    this.#carried = null;
  }

  #over(type: string, [x, y]: Point): Promise<unknown> { return this.ask('Input.dispatchDragEvent', { type, x, y, data: this.#carried }); }

  async write(letter: string): Promise<void> { await this.ask('Input.insertText', { text: letter }); }

  /** Presses a key, with that of the menus of this computer if `isHeld`. */
  async key(key: string, isHeld = false): Promise<void> {
    const modifiers = isHeld ? (process.platform === 'darwin' ? 4 : 2) : 0;
    const code = key.length === 1 ? `Key${key.toUpperCase()}` : key;
    const number = key === 'Enter' ? 13 : key.toUpperCase().charCodeAt(0);
    for (const type of ['rawKeyDown', 'keyUp'])
      await this.ask('Input.dispatchKeyEvent', { type, key, code, modifiers, windowsVirtualKeyCode: number });
  }

  async picture(file: string): Promise<void> {
    const format = file.endsWith('.webp') ? { format: 'webp', quality: 84 } : { format: 'png' };
    const { data } = await this.ask<{ data: string }>('Page.captureScreenshot', format);
    writeFileSync(file, Buffer.from(data, 'base64'));
  }

  /** The same picture in webp, with a line around it: the edge of the paper would not be seen on a white page. */
  #edged(png: string): Promise<string> {
    return this.run(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const pen = canvas.getContext('2d')!;
      pen.drawImage(image, 0, 0);
      pen.strokeStyle = '#bbb';
      pen.strokeRect(0.5, 0.5, image.width - 1, image.height - 1);
      return canvas.toDataURL('image/webp', 0.82).split(',')[1];
    }, png);
  }

  /** Prints for real, in a PDF. `pages`: all of them when not said. */
  async paper(pages = ''): Promise<Buffer> {
    const { data } = await this.ask<{ data: string }>('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, pageRanges: pages });
    return Buffer.from(data, 'base64');
  }

  /** Makes a picture of one sheet of the PDF. It needs pdftoppm, of Poppler. */
  async sheet(file: string, number: number): Promise<void> {
    const paper = await this.paper(String(number));
    const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-sheet-'));
    try {
      const [pdf, png] = ['sheet.pdf', 'sheet'].map((name) => path.join(folder, name));
      writeFileSync(pdf, paper);
      execFileSync('pdftoppm', ['-png', '-singlefile', '-scale-to-x', '760', '-scale-to-y', '-1', pdf, png]);
      writeFileSync(file, Buffer.from(await this.#edged(readFileSync(`${png}.png`, 'base64')), 'base64'));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
}

async function stopped(chrome: ChildProcess): Promise<void> {
  const gone = new Promise((done) => { chrome.once('exit', done); });
  chrome.kill();
  await gone;
}

/** Opens a page for the time of a work. */
export async function inChrome<T>(work: (page: Page) => Promise<T>): Promise<T> {
  const program = PLACES.find((one) => one && existsSync(one));
  if (!program) throw new Error('Chrome was not found: give its place in CHROME.');
  const profile = mkdtempSync(path.join(tmpdir(), 'yobrix-chrome-'));
  const chrome = spawn(program, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    const told = path.join(profile, 'DevToolsActivePort');
    for (const end = Date.now() + LONGEST; !existsSync(told) || !readFileSync(told, 'utf8').includes('\n'); await wait(50))
      if (Date.now() > end) throw new Error('Chrome does not start');
    const [port] = readFileSync(told, 'utf8').split('\n');
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[];
    const socket = new WebSocket(pages.find(({ type }) => type === 'page')!.webSocketDebuggerUrl);
    await new Promise((done) => { socket.onopen = done; });
    const page = new Page(socket);
    await Promise.all(['Runtime.enable', 'Page.enable'].map((method) => page.ask(method)));
    return await work(page);
  } finally {
    await stopped(chrome);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
