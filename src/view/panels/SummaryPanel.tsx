// What the whole amounts to, what there is to do, and how far one is.
import { useMemo } from 'react';
import { useDesk } from '../../controller/desk.ts';
import { familiesIn } from '../../model/families/report.ts';
import { collectionTold, summaryTold } from '../../told/plan.ts';

export function SummaryPanel() {
  const { say, plan, project, collection, toName, nameAll } = useDesk();
  const told = useMemo(() => summaryTold(plan, project, collection, say), [plan, project, collection, say]);
  const full = plan.cells.filter(({ items }) => items.length);
  const families = Map.groupBy(full, (cell) => familiesIn(cell, project.families ?? {})[0]);
  const done = project.held?.filter(({ isDone }) => isDone).length ?? 0;
  return (
    <div className="summary">
      <p><b>{collectionTold(collection, plan, say, project.withUsual)}</b></p>
      {project.withUsual && <p className="note">{say('plan.usualWhy')}</p>}
      {done > 0 && <p>{say('cell.done', { done, all: full.length })} <progress max={full.length} value={done} /></p>}
      {project.held && <p className="note">{say('page.held')}</p>}
      {told.length > 0 && <ul>{told.map((line) => <li key={line}>{line}</li>)}</ul>}
      {toName > 0 && (
        <p>{say('plan.names', { count: toName })} <button type="button" className="btn" onClick={nameAll}>{say('do.nameAll')}</button></p>
      )}
      {families.size > 0 && <h2>{say('family.cells')}</h2>}
      <dl>{[...families].map(([family, cells]) => <div key={family}><dt>{say(`family.${family}`)}</dt><dd>{cells.length}</dd></div>)}</dl>
      <p className="muted small">{say('page.credit')}</p>
    </div>
  );
}
