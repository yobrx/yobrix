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
/** What there is to set when children sort by colour. */
const FOR_KIDS: readonly Panel[] = ['colours', 'box', 'assistant'];
/** The panels for this mode. A page that wants only some pieces gets those it asked for. */
export function panelsFor({ panels, files }: Zones, mode?: Mode): readonly Panel[] {
  if (mode === 'kids' && files) return panels.filter((one) => FOR_KIDS.includes(one));
  return panels.filter((one) => one !== 'colours' && !(mode === 'parents' && files && FINE.includes(one)));
}
