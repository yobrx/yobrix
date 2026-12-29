// What the parts share: one is put in any page, in a shadow tree that the styles of the page do not reach, and asks nothing else of it.
import { type Root, createRoot } from 'react-dom/client';
import { catalogueAt } from '../browser/catalogue-files.ts';
import { printApart } from '../browser/print-apart.ts';
import type { Desk as Drawn } from '../controller/desk.ts';
import type { Theme } from '../controller/screen.ts';
import type { Zones } from '../controller/zones.ts';
import { languageOf, sayIn } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { CellPlace } from '../model/plan/held.ts';
import { type Project, newProject, readProject, writeProject } from '../model/project/project.ts';
import { Desk } from '../view/Desk.tsx';
import styles from '../view/yobrix.css?inline';

export interface PartOptions {
  /** Where the files made by `yobrix catalogue` are, or a catalogue that is already open. */
  catalogue: string | Catalogue;
  /** The project, or the text of its file; an empty one without it. */
  project?: Project | string;
  /** `en` or `fr`; that of the page without it. */
  lang?: string;
  /** `light` by default. */
  theme?: Theme;
  /** Replaces that of the browser for the catalogue, to add headers. */
  fetch?: typeof fetch;
  /** The person changed the project. */
  onChange?: (project: Project) => void;
  /** The person looks at a cell, or no longer at any. */
  onLook?: (place: CellPlace | null) => void;
  /** The catalogue cannot be read. */
  onError?: (error: unknown) => void;
}

const projectOf = (given: Project | string): Project => readProject(typeof given === 'string' ? given : writeProject(given));

export abstract class Part {
  /** The element that was added to the page. */
  readonly root = document.createElement('div');
  /** It is drawn, and can be driven. Fails when the catalogue cannot be read. */
  readonly ready: Promise<void>;
  readonly #options: PartOptions;
  readonly #zones: Zones;
  readonly #inside = document.createElement('div');
  readonly #react: Root;
  #catalogue: Catalogue | null = null;
  #project: Project;
  /** What the page knows of the project: only what is new is told. */
  #known: string;
  #theme: Theme;
  #desk: Drawn | null = null;
  #place: CellPlace | null = null;

  constructor(element: Element, options: PartOptions, zones: Zones) {
    this.#options = options;
    this.#zones = zones;
    this.#theme = options.theme ?? 'light';
    this.#project = options.project ? projectOf(options.project) : newProject('YoBriX');
    this.#known = writeProject(this.#project);
    this.root.style.cssText = 'display: block; height: 100%;';
    const shadow = this.root.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
    shadow.adoptedStyleSheets = [sheet];
    this.#inside.className = 'yobrix-part';
    shadow.append(this.#inside);
    element.append(this.root);
    this.#react = createRoot(this.#inside);
    this.ready = this.#open();
    this.ready.catch((error: unknown) => (options.onError ?? console.error)(error));
  }

  /** The project as it is now. Setting it does not call `onChange`. */
  get value(): Project { return this.#project; }
  set value(given: Project | string) {
    const project = projectOf(given);
    const text = writeProject(project);
    if (text === writeProject(this.#project)) return;
    this.#known = text;
    this.#project = project;
    this.#desk?.change(() => project);
  }
  get theme(): Theme { return this.#theme; }
  set theme(theme: Theme) {
    this.#theme = theme;
    this.#draw();
  }

  /** Shows a cell. */
  look(place: CellPlace | null): void {
    this.#place = place;
    this.#desk?.screen.look(place);
  }
  /** Asks where a part is, as if one typed it. */
  search(words: string): void { this.#desk?.screen.setQuery(words); }
  undo(): void { this.#desk?.undo(); }
  redo(): void { this.#desk?.redo(); }
  /** Takes it out of the page. */
  destroy(): void {
    this.#catalogue = null;
    this.#desk = null;
    this.#react.unmount();
    this.root.remove();
  }

  async #open(): Promise<void> {
    const { catalogue, fetch: ask } = this.#options;
    this.#catalogue = typeof catalogue === 'string' ? await catalogueAt(catalogue, ask) : catalogue;
    if (!this.root.isConnected && !this.root.parentNode) return;
    await new Promise<void>((done) => this.#draw(done));
  }

  /** `done`: it is on the page. */
  #draw(done?: () => void): void {
    if (!this.#catalogue) return;
    const { lang, onLook } = this.#options;
    const language = languageOf(lang, this.root.closest('[lang]')?.getAttribute('lang') ?? undefined);
    const keep = async (text: string, project: Project) => {
      this.#project = project;
      if (text === this.#known) return;
      this.#known = text;
      this.#options.onChange?.(project);
    };
    const drawn = (desk: Drawn) => {
      this.#desk = desk;
      const { place } = desk.screen;
      if (place !== this.#place) {
        this.#place = place;
        onLook?.(place);
      }
      done?.();
    };
    this.#react.render(
      <Desk first={this.#project} catalogue={this.#catalogue} onDrawn={drawn} around={{
        say: sayIn(language), language, zones: this.#zones, root: this.#inside, theme: this.#theme, keep, shared: null,
        print: (paper) => { printApart(paper, styles).catch(console.error); },
      }} />,
    );
  }
}
