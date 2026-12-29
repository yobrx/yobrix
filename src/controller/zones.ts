// What is shown of the page: all of it, or the only pieces that another page wants.
import { PANELS, type Panel } from './screen.ts';

export interface Zones {
  menus: boolean;
  /** `search`: only the field where one asks for a part. */
  tools: 'all' | 'search' | null;
  boxes: boolean;
  /** From left to right; the first one is open. */
  panels: readonly Panel[];
  /** Opening and saving a file. Without it, the page around keeps the project. */
  files: boolean;
}

export const WHOLE: Zones = { menus: true, tools: 'all', boxes: true, panels: PANELS, files: true };
