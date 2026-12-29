// The decision tree on paper: one question after another, with a part in the hand, until its box.
import { useDesk } from '../../controller/desk.ts';
import { type Answer, type Branch, type Example, decisionTree } from '../../model/print/decision-tree.ts';
import { type Pictured, inPictures } from '../../model/print/in-pictures.ts';
import { answerTold, sizesTold, studsTold } from '../../told/decision-tree.ts';
import { titleOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';
import { List } from './Lists.tsx';
import { Picture } from './Sheets.tsx';

/** How large a picture is on the first page, then on the others, in millimetres. */
const LARGE = 11;
const SMALL = 7.6;
/** From how many answers a question may go on in the next column. */
const LONG = 12;

const Place = ({ of: place }: { of: Pictured }) =>
  <Badge mark={place.container.marks?.[place.unit]} code={titleOf(place).code || place.container.name} />;

const Examples = ({ of, side }: { of: Example[]; side: number }) => (
  <div className="examples">
    {of.map(({ tile: { number, name, pictures }, studs }) =>
      <span key={number}><Picture of={pictures} name={name} side={side} />{studs && studsTold(studs)}</span>)}
  </div>
);

function First({ of: { kind, sizes, examples, only }, number, isLast }: { of: Branch; number: number; isLast: boolean }) {
  const { say } = useDesk();
  return (
    <li>
      <span className="number">{number}</span>
      <p>{say(`tree.ask.${kind}`)}{sizes && <small>{sizesTold(sizes, say, 'from')}</small>}</p>
      <Examples of={examples} side={LARGE} />
      <span className="yes">{say('tree.yes')} →</span>
      {only ? <Place of={only} /> : <span className="to">{number} · {say(`tree.kind.${kind}`)}</span>}
      {!isLast && <span className="no">{say('tree.no')} ↓</span>}
    </li>
  );
}

function Line({ of }: { of: Answer }) {
  const { say } = useDesk();
  const { size, name } = answerTold(of, say);
  return (
    <li>
      <p>{size && <b>{size}</b>}{name && <small>{name}</small>}</p>
      <Examples of={of.examples} side={SMALL} />
      <Place of={of.place} />
    </li>
  );
}

export function DecisionTree() {
  const { say, plan, project: { containers }, printing: { ready } } = useDesk();
  const branches = ready ? decisionTree(inPictures(ready.contents, plan, containers, false)) : [];
  return (
    <List title={say('print.tree')} told={say('tree.told')}>
      <ol className="tree-start">
        {branches.map((one, i) => <First key={one.kind} of={one} number={i + 1} isLast={i === branches.length - 1} />)}
      </ol>
      <p className="tree-help"><b>{say('tree.start')}</b> {say('tree.lost')}</p>
      {branches.map(({ kind, questions }, i) => questions.length > 0 && (
        <section key={kind}>
          <h2 className="tree-kind">{i + 1} · {say(`tree.kind.${kind}`)}</h2>
          <div className="questions">
            {questions.map(({ shape, answers }) => (
              <div key={shape} className={answers.length > LONG ? 'long' : undefined}>
                <h3>{say(`tree.shape.${shape}`)}</h3>
                <ul>{answers.map((one, at) => <Line key={at} of={one} />)}</ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </List>
  );
}
