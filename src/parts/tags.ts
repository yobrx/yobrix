// The parts as tags: `<yobrix-boxes project="/mine.yobrix.json" catalogue="/catalogue/">`, without a line of script.
import { THEMES } from '../controller/screen.ts';
import type { Part, PartOptions } from './part.tsx';

type Make = new (element: Element, options: PartOptions) => Part;

async function textAt(address: string): Promise<string> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address}: ${answer.status}`);
  return answer.text();
}

const tagOf = (Shown: Make) => class extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['project', 'catalogue', 'lang', 'theme'];
  readonly #field = this.attachInternals();
  /** The part, with all its methods, once `yobrix:ready` says that it is there. */
  yobrix: Part | null = null;
  /** It is about to be shown anew, with all that will have changed until then. */
  #isDue = false;

  connectedCallback(): void { this.#renew(); }
  disconnectedCallback(): void {
    // An element that is only moved comes back at once.
    queueMicrotask(() => { if (!this.isConnected) this.#leave(); });
  }
  attributeChangedCallback(name: string): void {
    if (name === 'theme' && this.yobrix) this.yobrix.theme = this.#theme();
    else this.#renew();
  }

  #theme() { return THEMES.find((one) => one === this.getAttribute('theme')) ?? 'light'; }
  #leave(): void {
    this.yobrix?.destroy();
    this.yobrix = null;
  }
  #renew(): void {
    if (this.#isDue) return;
    this.#isDue = true;
    queueMicrotask(() => {
      this.#isDue = false;
      if (this.isConnected) this.#show().catch((error: unknown) => this.#tell('error', { error }));
    });
  }
  async #show(): Promise<void> {
    this.#leave();
    if (!this.style.display) this.style.display = 'block';
    const [address, catalogue] = [this.getAttribute('project'), this.getAttribute('catalogue') ?? 'catalogue/'];
    const project = address ? await textAt(address) : undefined;
    // It left, or changed again meanwhile.
    if (!this.isConnected || this.#isDue || this.yobrix || this.getAttribute('project') !== address) return;
    const part = new Shown(this, {
      project, catalogue, lang: this.getAttribute('lang') ?? undefined, theme: this.#theme(),
      onChange: (value) => {
        this.#field.setFormValue(JSON.stringify(value));
        this.#tell('change', { value });
      },
      onLook: (place) => this.#tell('look', { place }),
      onError: (error) => this.#tell('error', { error }),
    });
    this.yobrix = part;
    await part.ready.then(() => this.#tell('ready', { part }), () => undefined);
  }
  #tell(event: string, detail: object): void { this.dispatchEvent(new CustomEvent(`yobrix:${event}`, { bubbles: true, detail })); }
};

export function defineTags(parts: Record<string, Make>): void {
  // A server that draws the page has no element to make.
  if (!globalThis.customElements) return;
  for (const [name, one] of Object.entries(parts)) if (!customElements.get(`yobrix-${name}`)) customElements.define(`yobrix-${name}`, tagOf(one));
}
