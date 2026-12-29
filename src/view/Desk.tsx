// The whole page: the bars, the boxes, and the panels under them.
import { useRef } from 'react';
import { type Around, DeskShared, useDesk, useMadeDesk } from '../controller/desk.ts';
import { menusOf, printLines } from '../controller/menus.ts';
import { PANELS, type Panel } from '../controller/screen.ts';
import { useShortcuts } from '../controller/shortcuts.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { Project } from '../model/project/project.ts';
import { MenuBar, ToolBar } from './Bars.tsx';
import { Boxes } from './Boxes.tsx';
import { IconButton } from './basics.tsx';
import { BoxPanel } from './panels/BoxPanel.tsx';
import { CellPanel } from './panels/CellPanel.tsx';
import { LabelsPanel } from './panels/LabelsPanel.tsx';
import { PartsPanel } from './panels/PartsPanel.tsx';
import { RulesPanel } from './panels/RulesPanel.tsx';
import { SetsPanel } from './panels/SetsPanel.tsx';
import { SummaryPanel } from './panels/SummaryPanel.tsx';
import { PrintRoom } from './print/PrintRoom.tsx';

const SHOWN: Record<Panel, () => React.ReactNode> = {
  summary: SummaryPanel, cell: CellPanel, box: BoxPanel, sets: SetsPanel, parts: PartsPanel, rules: RulesPanel, labels: LabelsPanel,
};

function Panels() {
  const { say, screen: { panel, isFolded, setFolded, open } } = useDesk();
  const Shown = SHOWN[panel];
  return (
    <section className={`panels${isFolded ? ' folded' : ''}`} aria-label={say('panel.panels')}>
      <div className="tabs">
        <div role="tablist" aria-label={say('panel.panels')}>
          {PANELS.map((one) => (
            <button key={one} type="button" role="tab" aria-selected={panel === one && !isFolded} onClick={() => open(one)}>{say(`panel.${one}`)}</button>
          ))}
        </div>
        <IconButton name={isFolded ? 'unfold' : 'fold'} label={say(isFolded ? 'do.unfold' : 'do.fold')} onPress={() => setFolded(!isFolded)} />
      </div>
      {!isFolded && <div className="panel" role="tabpanel" key={panel}><Shown /></div>}
    </section>
  );
}

function Page() {
  const desk = useDesk();
  const field = useRef<HTMLInputElement>(null);
  const menus = menusOf(desk, () => field.current?.focus());
  useShortcuts(desk.printing.shown ? printLines(desk) : menus.flatMap(({ groups }) => groups.flat()));
  const { message } = desk;
  if (desk.printing.shown) return <PrintRoom />;
  return (
    <div className="yobrix">
      <MenuBar menus={menus} />
      <ToolBar field={field} />
      <main><Boxes /></main>
      <Panels />
      <div className="messages" role="status">{message && <p className={message.isFault ? 'fault' : undefined}>{message.text}</p>}</div>
    </div>
  );
}

export function Desk({ first, catalogue, around }: { first: Project; catalogue: Catalogue; around: Around }) {
  const desk = useMadeDesk(first, catalogue, around);
  return <DeskShared value={desk}><Page /></DeskShared>;
}
