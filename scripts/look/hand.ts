// Films what is done in a page, as a GIF: a hand is drawn over the page and does things for real, each of its steps being an image.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Page, type Point, wait } from './chrome.ts';

/** How long a step is seen, what a press did, and the end before it starts again (ms). */
const [STEP, AFTER, END] = [60, 1000, 2200];
const WIDE = 960;
const COLOURS = 160;

/** Draws the hand, and what it says, over all the rest. */
function drawHand([x, y]: Point, isDown: boolean, says: string): void {
  const old = document.getElementById('hand');
  const hand = old ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'hand' }));
  hand.style.cssText = 'position:fixed;inset:0;z-index:99999;pointer-events:none';
  const ring = isDown ? `<i style="position:absolute;left:${x - 17}px;top:${y - 17}px;width:34px;height:34px;border-radius:50%;background:#f5b70066;border:2px solid #f5b700"></i>` : '';
  const words = '<b style="position:absolute;left:16px;bottom:16px;max-width:54%;padding:10px 16px;border-radius:8px;background:#10191dee;'
    + 'color:#fff;font:15px/1.4 ui-monospace,Menlo,monospace;white-space:pre-wrap"></b>';
  hand.innerHTML = `${ring}<svg width="26" height="30" viewBox="0 0 26 30" style="position:absolute;left:${x - 3}px;top:${y - 2}px">`
    + `<path d="M3 2v21l5.5-5 3.8 9 4-1.7-3.8-8.7H20z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>${says && words}`;
  const said = hand.querySelector('b');
  if (said) said.textContent = says;
}

/** Each of its gestures ends once it was seen. */
export class Hand {
  readonly #page: Page;
  readonly #folder = mkdtempSync(path.join(tmpdir(), 'yobrix-film-'));
  readonly #images: { file: string; lasts: number }[] = [];
  #at: Point;
  /** Words shown at the bottom, such as a command, until others take their place. */
  says = '';

  constructor(page: Page, from: Point) { [this.#page, this.#at] = [page, from]; }

  async see(lasts = AFTER, isDown = false): Promise<void> {
    await this.#page.run(drawHand, this.#at, isDown, this.says);
    const file = path.join(this.#folder, `${this.#images.length}.png`);
    await this.#page.picture(file);
    this.#images.push({ file, lasts });
  }

  /** The points to there, slower at both ends, as a hand goes. */
  #wayTo([toX, toY]: Point): Point[] {
    const [x, y] = this.#at;
    const steps = Math.max(5, Math.min(14, Math.round(Math.hypot(toX - x, toY - y) / 60)));
    return Array.from({ length: steps }, (_, i) => {
      const gone = (1 - Math.cos((Math.PI * (i + 1)) / steps)) / 2;
      return [x + (toX - x) * gone, y + (toY - y) * gone];
    });
  }

  async #reach(point: Point, isDown = false): Promise<void> {
    this.#at = point;
    await this.see(STEP, isDown);
  }

  async go(to: Point): Promise<void> {
    for (const point of this.#wayTo(to)) {
      await this.#page.mouse('mouseMoved', point);
      await this.#reach(point);
    }
  }

  async press(to: Point): Promise<void> {
    await this.go(to);
    await this.see(250, true);
    await this.#page.mouse('mousePressed', to, 1);
    await this.#page.mouse('mouseReleased', to);
    await wait(300);
    await this.see();
  }

  async drag(from: Point, to: Point): Promise<void> {
    await this.go(from);
    await this.see(300, true);
    await this.#page.drag(from, this.#wayTo(to), (point) => this.#reach(point, true));
    await wait(300);
    await this.see(1600);
  }

  async write(text: string): Promise<void> {
    for (const letter of text) {
      await this.#page.write(letter);
      await wait(40);
      await this.see(90);
    }
    await wait(300);
    await this.see();
  }

  save(to: string): void {
    this.#images.at(-1)!.lasts = END;
    const list = path.join(this.#folder, 'list.txt');
    // The last image is named twice: that is how its length is counted.
    const lines = [...this.#images.map(({ file, lasts }) => `file '${file}'\nduration ${lasts / 1000}`), `file '${this.#images.at(-1)!.file}'`];
    writeFileSync(list, lines.join('\n'));
    const looks = `scale=${WIDE}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${COLOURS}[c];[b][c]paletteuse=dither=none:diff_mode=rectangle`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-fps_mode', 'vfr', '-filter_complex', looks, '-loop', '0', to]);
    this.leave();
  }

  leave(): void { rmSync(this.#folder, { recursive: true, force: true }); }
}
