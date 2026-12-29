// The list in pictures, to sort with it in hand before any label is stuck.
import { useDesk } from '../../controller/desk.ts';
import { type Pictured, inPictures } from '../../model/print/in-pictures.ts';
import { codeOf, titleOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';
import { List } from './Lists.tsx';
import { Picture } from './Sheets.tsx';

/** How large a picture is, in millimetres. */
const SIDE = 12.5;
/** From how many lines of pictures a place may go on over the next sheet. */
const LONG = 3;

function Place({ of: { container, unit, filled, tiles, carried } }: { of: Pictured }) {
  const { say } = useDesk();
  const isWhole = container.cells === 1;
  const isLong = tiles.length > LONG * (isWhole ? 12 : 6);
  const { code, name } = titleOf({ container, unit, filled });
  return (
    <section className={`${isWhole ? 'whole' : ''}${isLong ? ' long' : ''}`}>
      <h2>
        <Badge mark={container.marks?.[unit]} code={code} />{name}
      </h2>
      {carried.length > 0 && (
        <p className="holds">
          {say(tiles.length ? 'print.alsoHolds' : 'print.holds')}
          {carried.map(({ container: own, unit: at }) =>
            <Badge key={`${own.id} ${at}`} mark={own.marks?.[at]} code={codeOf(own, at, null) || own.name} />)}
        </p>
      )}
      <div className="pictures">
        {tiles.map((tile) => (
          <figure key={tile.number}>
            <Picture of={tile.pictures} name={tile.name} side={SIDE} />
            <figcaption>{tile.number}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function ListInPictures() {
  const { say, plan, project: { containers }, printing: { ready, settings } } = useDesk();
  const places = ready ? inPictures(ready.contents, plan, containers, settings.withVariants) : [];
  return (
    <List title={say('print.inPictures')} told={say('print.picturesTold')}>
      <div className="in-pictures">
        {places.map((one) => <Place key={`${one.container.id} ${one.unit}.${one.filled.cell.cell}`} of={one} />)}
      </div>
    </List>
  );
}
