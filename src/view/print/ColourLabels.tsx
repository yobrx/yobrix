// A large label for each box, with the colours that go in it: whoever does not read yet knows where a brick goes.
import { useDesk } from '../../controller/desk.ts';
import { colourBoxesOf } from '../../model/colours/boxes.ts';
import { boxCalled } from '../../told/colours.ts';
import { Hue } from '../Hue.tsx';

export function ColourLabels() {
  const { project } = useDesk();
  return (
    <ul className="list colour-labels">
      {colourBoxesOf(project).filter(({ colours }) => colours.length).map((box) => (
        <li key={`${box.container.id} ${box.unit}`} className={box.colours.length > 3 ? 'many' : undefined}>
          <b>{boxCalled(box)}</b><div>{box.colours.map((one) => <Hue key={one} of={one} />)}</div>
        </li>
      ))}
    </ul>
  );
}
