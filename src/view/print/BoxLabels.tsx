// One small label for each box, on as few sheets as it takes. A case has its letter alone: what is in it is told cell by cell.
import { useDesk } from '../../controller/desk.ts';
import { type BoxLabel, boxLabels } from '../../model/print/box-labels.ts';
import { titleOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';

function Small({ of }: { of: BoxLabel }) {
  const { container, unit, filled } = of;
  const { code, name } = titleOf(of);
  const mark = container.marks?.[unit];
  const isAlone = container.cells > 1 && !filled;
  if (isAlone) return <li className="alone"><Badge mark={mark && { ...mark, symbol: undefined }} code={code || name} /></li>;
  return <li>{(code || mark) && <Badge mark={mark} code={code} />}<p>{name}</p></li>;
}

export function BoxLabels() {
  const { project: { containers }, printing: { ready, withCells } } = useDesk();
  const labels = ready ? boxLabels(ready.contents.filled, containers, withCells) : [];
  return (
    <ul className="list box-labels">
      {labels.map((one) => <Small key={`${one.container.id} ${one.unit}.${one.filled?.cell.cell ?? ''}`} of={one} />)}
    </ul>
  );
}
