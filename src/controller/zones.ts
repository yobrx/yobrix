// What is shown of the page: all of it, or the only pieces that another page wants.
import type { Mode } from '../model/project/project.ts';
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

/** What parents do without: it is all there again in the other mode. */
const FINE: readonly Panel[] = ['parts', 'rules'];
/** The panels for this mode. A page that wants only some pieces gets those it asked for. */
export const panelsFor = ({ panels, files }: Zones, mode?: Mode): readonly Panel[] =>
  (mode === 'parents' && files ? panels.filter((one) => !FINE.includes(one)) : panels);
