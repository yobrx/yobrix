// The boxes with the colours that go in each one, large enough to be seen from the floor.
import { useDesk } from '../controller/desk.ts';
import { type ColourBox, colourBoxesOf } from '../model/colours/boxes.ts';
import { boxCalled } from '../told/colours.ts';
import { Hue, Stars } from './Hue.tsx';

const keyOf = ({ container, unit }: ColourBox): string => `${container.id} ${unit}`;

function Inside({ box }: { box: ColourBox }) {
  const { say } = useDesk();
  return (
    <>
      <b>{boxCalled(box)}</b>
      {box.colours.map((one) => <span key={one} className="hue-line"><Hue of={one} /><Stars of={one} /></span>)}
      {!box.colours.length && <span className="muted">{say('kids.aside')}</span>}
    </>
  );
}

/** For a parent, pressing a box shows what it is; a child has only something to look at. */
export function ColourBoxes() {
  const { say, project, box: seen, screen: { look, open }, child: { isLocked, challenge } } = useDesk();
  const boxes = colourBoxesOf(project).filter(({ colours }) => !isLocked || colours.length);
  const isAsked = (box: ColourBox) => isLocked && challenge?.boxes.some((one) => keyOf(one) === keyOf(box));
  return (
    <ul className="colour-boxes" aria-label={say('kids.boxes')}>
      {boxes.map((box) => (
        <li key={keyOf(box)} className={isAsked(box) ? 'asked' : undefined}>
          {isLocked ? <div><Inside box={box} /></div> : (
            <button type="button" aria-pressed={seen?.container.id === box.container.id && seen.unit === box.unit} onClick={() => {
              look({ container: box.container.id, unit: box.unit, cell: 1 });
              open('box');
            }}><Inside box={box} /></button>
          )}
        </li>
      ))}
    </ul>
  );
}
