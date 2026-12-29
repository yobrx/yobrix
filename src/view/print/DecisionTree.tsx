// The decision tree on paper: one question after another, with a part in the hand, until its box.
import { useMemo } from 'react';
import { useDesk } from '../../controller/desk.ts';
import { type Branch, decisionTree } from '../../model/print/decision-tree.ts';
import { inPictures } from '../../model/print/in-pictures.ts';
import { sizesTold } from '../../told/decision-tree.ts';
import { List } from './Lists.tsx';
import { Tabs, TreePages } from './TreePages.tsx';
import { Examples, Place } from './TreeParts.tsx';

/** How large a picture is on the first page, in millimetres. */
const SIDE = 11;

function First({ of: { kind, sizes, examples, only }, number, isLast }: { of: Branch; number: number; isLast: boolean }) {
  const { say } = useDesk();
  return (
    <li>
      <span className="number">{number}</span>
      <p>{say(`tree.ask.${kind}`)}{sizes && <small>{sizesTold(sizes, say, 'from')}</small>}</p>
      <Examples of={examples} side={SIDE} />
      <span className="yes">{say('tree.yes')} →</span>
      {only ? <Place of={only} /> : <span className="to">{number} · {say(`tree.kind.${kind}`)}</span>}
      {!isLast && <span className="no">{say('tree.no')} ↓</span>}
    </li>
  );
}

export function DecisionTree() {
  const { say, plan, project: { containers }, printing: { ready } } = useDesk();
  const branches = useMemo(
    () => (ready ? decisionTree(inPictures(ready.contents, plan, containers, false)) : []),
    [ready, plan, containers],
  );
  const families = useMemo(() => branches.map((of, i) => ({ of, number: i + 1 })).filter(({ of }) => of.questions.length), [branches]);
  return (
    <>
      <List title={say('print.tree')} told={say('tree.told')}>
        <Tabs families={families} here={new Set(families.keys())} />
        <ol className="tree-start">
          {branches.map((one, i) => <First key={one.kind} of={one} number={i + 1} isLast={i === branches.length - 1} />)}
        </ol>
        <p className="tree-help"><b>{say('tree.start')}</b> {say('tree.lost')}</p>
      </List>
      <TreePages families={families} />
    </>
  );
}
