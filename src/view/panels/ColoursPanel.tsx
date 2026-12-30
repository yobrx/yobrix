// For a parent: the box of each colour, to choose another, and the stars.
import { useDesk } from '../../controller/desk.ts';
import { colourBoxesOf } from '../../model/colours/boxes.ts';
import { PART_COLOURS, type PartColour } from '../../model/colours/colours.ts';
import { mainBoxOf, playedAgain, starsWon, withColourIn } from '../../model/colours/play.ts';
import { unitKey } from '../../model/containers/nesting.ts';
import { boxCalled } from '../../told/colours.ts';
import { Hue, Stars } from '../Hue.tsx';

function Line({ colour }: { colour: PartColour }) {
  const { say, project, change } = useDesk();
  const boxes = colourBoxesOf(project).filter(({ colours }) => colours.length)
    .map((box) => ({ box, place: { container: box.container.id, unit: box.unit } }));
  const now = mainBoxOf(project, colour);
  const go = (key: string) => {
    const place = boxes.find((one) => unitKey(one.place) === key)?.place;
    if (place) change((before) => withColourIn(before, colour, place));
  };
  return (
    <li>
      <Hue of={colour} />
      <select aria-label={`${say('colours.where')} : ${say(`hue.${colour}`)}`} onChange={(event) => go(event.target.value)}
        value={now && unitKey({ container: now.container.id, unit: now.unit })}>
        {boxes.map(({ box, place }) => <option key={unitKey(place)} value={unitKey(place)}>{boxCalled(box)}</option>)}
      </select>
      <Stars of={colour} />
    </li>
  );
}

export function ColoursPanel() {
  const { say, project, change } = useDesk();
  return (
    <div className="colours-panel">
      <p className="muted">{say('colours.why')}</p>
      <ul>{PART_COLOURS.map((one) => <Line key={one} colour={one} />)}</ul>
      <button type="button" className="btn" disabled={!starsWon(project)} onClick={() => change(playedAgain)}>
        {say('colours.again')}
      </button>{' '}
      <button type="button" className="btn" disabled={!Object.keys(project.colourBoxes ?? {}).length}
        onClick={() => change(({ colourBoxes: _, ...others }) => others)}>{say('colours.anew')}</button>
    </div>
  );
}
