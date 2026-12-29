// The sheets of the decision tree that come after its questions: the answers, and tabs at the edge that say which families are there.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { Answer, Branch, Question } from '../../model/print/decision-tree.ts';
import { type Block, type Part, treePages } from '../../model/print/tree-pages.ts';
import { answerTold } from '../../told/decision-tree.ts';
import { Badge } from '../Badge.tsx';
import { Examples, Place } from './TreeParts.tsx';

/** How large a picture is, in millimetres. */
const SIDE = 7.6;
const PX = 96 / 25.4;
/** What a sheet holds between its margins, but for a little that a printer may round. */
const ROOM = { height: 274 * PX, title: 13 * PX, gap: 2 * PX };

/** A family, with its number on the first page. */
interface Family { of: Branch; number: number }

function Line({ of }: { of: Answer }) {
  const { say } = useDesk();
  const { size, name } = answerTold(of, say);
  return (
    <li>
      <p>{size && <b>{size}</b>}{name && <small>{name}</small>}</p>
      <Examples of={of.examples} side={SIDE} />
      <Place of={of.place} />
    </li>
  );
}

function Asked({ of: { shape, answers }, from = 0, to }: { of: Question; from?: number; to?: number }) {
  const { say } = useDesk();
  return (
    <div className="question">
      <h3>{say(`tree.shape.${shape}`)}</h3>
      <ul>{answers.slice(from, to).map((one, i) => <Line key={i} of={one} />)}</ul>
    </div>
  );
}

/** The colour of the box where most of its answers go. */
function markOf({ questions }: Branch) {
  const marks = questions.flatMap(({ answers }) => answers.map(({ place: { container, unit } }) => container.marks?.[unit]));
  const alike = [...Map.groupBy(marks, (mark) => JSON.stringify(mark)).values()];
  const [mark] = alike.sort((a, b) => b.length - a.length)[0];
  return mark && { ...mark, symbol: undefined };
}

/** Each family has its place along the edge, the same on every sheet: one finds it without opening the pile. */
export function Tabs({ families, here }: { families: Family[]; here: Set<number> }) {
  const { say } = useDesk();
  return (
    <ul className="tree-tabs" style={{ gridTemplateRows: `repeat(${families.length}, minmax(0, 1fr))` }}>
      {families.map(({ of, number }, i) => here.has(i) && (
        <li key={of.kind} style={{ gridRow: i + 1 }}><Badge mark={markOf(of)} code={`${number} · ${say(`tree.kind.${of.kind}`)}`} /></li>
      ))}
    </ul>
  );
}

/** How high each question is, once drawn in a column. */
function measured(drawn: HTMLElement, families: Family[]): Block[][] {
  const blocks = [...drawn.querySelectorAll<HTMLElement>('.question')].map((one): Block => {
    const lines = [...one.querySelectorAll('li')].map((line) => line.getBoundingClientRect().height);
    return { head: one.getBoundingClientRect().height - lines.reduce((total, line) => total + line, 0), lines };
  });
  return families.map(({ of: { questions } }) => blocks.splice(0, questions.length));
}

function Sheet({ parts, families }: { parts: Part[]; families: Family[] }) {
  const { say } = useDesk();
  return (
    <article className="list tree-page">
      <Tabs families={families} here={new Set(parts.map(({ family }) => family))} />
      {parts.map(({ family, isNext, columns }) => {
        const { of: { kind, questions }, number } = families[family];
        return (
          <section key={kind}>
            <h2 className="tree-kind">{number} · {say(`tree.kind.${kind}`)}{isNext && ` ${say('tree.next')}`}</h2>
            <div className="questions">
              {columns.map((column, i) => (
                <div key={i}>
                  {column.map(({ question, from, to }) => <Asked key={question} of={questions[question]} from={from} to={to} />)}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </article>
  );
}

export function TreePages({ families }: { families: Family[] }) {
  const { say } = useDesk();
  const drawn = useRef<HTMLDivElement>(null);
  const asked = useMemo(() => ({ families, say }), [families, say]);
  const [made, setMade] = useState<{ asked: typeof asked; pages: Part[][] } | null>(null);
  useLayoutEffect(() => {
    if (drawn.current) setMade({ asked, pages: treePages(measured(drawn.current, families), ROOM) });
  }, [asked]);
  if (made?.asked === asked) return made.pages.map((parts, i) => <Sheet key={i} parts={parts} families={families} />);
  return (
    <article className="list tree-page">
      <div className="questions"><div ref={drawn}>{families.flatMap(({ of }) => of.questions.map((one) => <Asked key={one.shape} of={one} />))}</div></div>
    </article>
  );
}
