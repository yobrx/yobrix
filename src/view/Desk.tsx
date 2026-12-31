// The whole page: the bars, the boxes, and the panels under them.
import { type ReactNode, useEffect, useRef } from 'react';
import { type Around, type Desk as Shown, DeskShared, useDesk, useMadeDesk } from '../controller/desk.ts';
import { type Menu, menusOf, printLines, tidyLines } from '../controller/menus.ts';
import type { Panel } from '../controller/screen.ts';
import { useShortcuts } from '../controller/shortcuts.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { Project } from '../model/project/project.ts';
import { MenuBar, SearchBar, ToolBar } from './Bars.tsx';
import { Boxes } from './Boxes.tsx';
import { ColourBoxes } from './ColourBoxes.tsx';
import { Finds } from './Finds.tsx';
import { Kids } from './Kids.tsx';
import { Start } from './Start.tsx';
import { IconButton } from './basics.tsx';
import { AssistantPanel } from './panels/AssistantPanel.tsx';
import { BoxPanel } from './panels/BoxPanel.tsx';
import { CellPanel } from './panels/CellPanel.tsx';
import { ColoursPanel } from './panels/ColoursPanel.tsx';
import { LabelsPanel } from './panels/LabelsPanel.tsx';
import { PartsPanel } from './panels/PartsPanel.tsx';
import { RulesPanel } from './panels/RulesPanel.tsx';
import { SetsPanel } from './panels/SetsPanel.tsx';
import { SummaryPanel } from './panels/SummaryPanel.tsx';
import { PrintRoom } from './print/PrintRoom.tsx';

const SHOWN: Record<Panel, () => ReactNode> = {
  colours: ColoursPanel,
  summary: SummaryPanel, cell: CellPanel, box: BoxPanel, sets: SetsPanel, parts: PartsPanel, rules: RulesPanel, labels: LabelsPanel,
  assistant: AssistantPanel,
};

function Panels() {
  const { say, zones, screen: { panel, isFolded, setFolded, open } } = useDesk();
  if (!zones.panels.length) return null;
  const Shown = SHOWN[panel];
  const isAlone = !zones.boxes;
  if (zones.panels.length === 1)
    return <section className={`panels${isAlone ? ' alone' : ''}`} aria-label={say(`panel.${panel}`)}><div className="panel"><Shown /></div></section>;
  return (
    <section className={`panels${isFolded ? ' folded' : ''}${isAlone ? ' alone' : ''}`} aria-label={say('panel.panels')}>
      <div className="tabs">
        <div role="tablist" aria-label={say('panel.panels')}>
          {zones.panels.map((one) => (
            <button key={one} type="button" role="tab" aria-selected={panel === one && !isFolded} onClick={() => open(one)}>{say(`panel.${one}`)}</button>
          ))}
        </div>
        {!isAlone && <IconButton name={isFolded ? 'unfold' : 'fold'} label={say(isFolded ? 'do.unfold' : 'do.fold')} onPress={() => setFolded(!isFolded)} />}
      </div>
      {!isFolded && <div className="panel" role="tabpanel" key={panel}><Shown /></div>}
    </section>
  );
}

function Messages() {
  const { message } = useDesk();
  return <div className="messages" role="status">{message && <p className={message.isFault ? 'fault' : undefined}>{message.text}</p>}</div>;
}

/** What the keys do: only what is in sight. A child who presses them opens nothing. */
function linesOf(desk: Shown, menus: Menu[]) {
  if (desk.printing.shown) return printLines(desk);
  if (desk.child.isLocked) return [];
  // That screen has its own.
  if (desk.picking.isShown) return [];
  return desk.table.isShown ? tidyLines(desk) : menus.flatMap(({ groups }) => groups.flat());
}

/** The screens that only the page on its own has: to put a table away, and to collect the parts of a model. */
export interface Screens { Tidy: () => ReactNode; Pick: () => ReactNode }

const screenOf = ({ picking, table }: Shown, screens?: Screens) =>
  (picking.isShown && screens?.Pick) || (table.isShown && screens?.Tidy) || null;

function Page({ screens }: { screens?: Screens }) {
  const desk = useDesk();
  const field = useRef<HTMLInputElement>(null);
  const menus = menusOf(desk, () => field.current?.focus());
  useShortcuts(linesOf(desk, menus), desk.root);
  const { zones, found, isUnsaid, isSimple, isForKids, project } = desk;
  const isFinding = !!found && zones.tools !== null && !isForKids;
  if (desk.printing.shown) return <><PrintRoom /><Messages /></>;
  if (desk.child.isLocked) return <><Kids /><Messages /></>;
  const Screen = screenOf(desk, screens);
  if (Screen) return <><Screen /><Messages /></>;
  const Middle = isForKids && project.containers.length ? ColourBoxes : Boxes;
  return (
    <div className={`yobrix${isFinding ? ' finding' : ''}${isSimple ? ' simple' : ''}`}>
      {zones.menus && <MenuBar menus={menus} />}
      {isUnsaid && <main><Start /></main>}
      {zones.tools === 'all' && !isUnsaid && <ToolBar field={field} />}
      {zones.tools === 'search' && <SearchBar field={field} />}
      {isFinding && <Finds found={found} />}
      {!isFinding && !isUnsaid && <>{zones.boxes && <main><Middle /></main>}<Panels /></>}
      <Messages />
    </div>
  );
}

export function Desk({ first, catalogue, around, onDrawn, screens }: {
  first: Project; catalogue: Catalogue; around: Around;
  /** Gives the desk after each drawing, to whoever drives it from outside. */
  onDrawn?: (desk: Shown) => void;
  screens?: Screens;
}) {
  const desk = useMadeDesk(first, catalogue, around);
  useEffect(() => onDrawn?.(desk));
  return <DeskShared value={desk}><Page screens={screens} /></DeskShared>;
}
