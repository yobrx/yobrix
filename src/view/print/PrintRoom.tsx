// What is going to be printed, as it will be on paper. It takes the place of the page until one goes back.
import { useDesk } from '../../controller/desk.ts';
import type { Print } from '../../controller/printing.ts';
import { Check, Field, Icon } from '../basics.tsx';
import { BoxLabels } from './BoxLabels.tsx';
import { ColourLabels } from './ColourLabels.tsx';
import { DecisionTree } from './DecisionTree.tsx';
import { ListByNumber, ListByPlace, ListBySet } from './Lists.tsx';
import { ListInPictures } from './PictureList.tsx';
import { Sheets } from './Sheets.tsx';

const SHOWN: Record<Print, () => React.ReactNode> = {
  labels: Sheets, boxes: BoxLabels, byNumber: ListByNumber, bySet: ListBySet, byPlace: ListByPlace, inPictures: ListInPictures,
  tree: DecisionTree, colours: ColourLabels,
};

/** How many sheets there are, and what does not hold on them. */
function LabelsBar() {
  const { say, project: { containers }, printing: { sheets, count, only, setOnly, tooFull, withoutNumbers } } = useDesk();
  return (
    <>
      <Field label={say('print.which')}>
        <select value={only ?? ''} onChange={(event) => setOnly(event.target.value || null)}>
          <option value="">{say('print.everyBox')}</option>
          {containers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </Field>
      <span role="status">{say('print.count', { labels: count, sheets: sheets.length })}</span>
      {withoutNumbers > 0 && <span className="note">{say('print.withoutNumbers', { count: withoutNumbers })}</span>}
      {tooFull > 0 && <span className="note">{say('print.tooFull', { count: tooFull })}</span>}
    </>
  );
}

/** Kilobytes, one with another. */
const PHOTO = 10;
const TERMS = 'https://rebrickable.com/terms/';

/** Offers to get the photos that are not here: nothing is asked of Rebrickable before one says so. */
function PhotosBar() {
  const { say, printing: { ready, photosLeft, getPhotos } } = useDesk();
  if (photosLeft !== null) return <span className="note" role="status">{say('photos.coming', { count: photosLeft })}</span>;
  const count = ready?.photosMissing.length ?? 0;
  if (!count) return null;
  return (
    <span className="note">
      {say('photos.missing', { count })}{' '}
      <button type="button" className="link" onClick={getPhotos}>{say('photos.get', { size: Math.ceil(count * PHOTO / 1000) })}</button>
      <a className="link" href={TERMS} target="_blank" rel="noreferrer">{say('photos.terms')}</a>
    </span>
  );
}

export function PrintRoom() {
  const { say, printing: { shown, show, ready, paper, print, withCells, setWithCells } } = useDesk();
  if (!shown) return null;
  const Shown = SHOWN[shown];
  return (
    <div className="print-room">
      <div className="bar tools">
        <button type="button" className="btn" autoFocus onClick={() => show(null)}><Icon name="close" />{say('print.back')}</button>
        <h1>{say(`print.${shown}`)}</h1>
        {shown === 'labels' && ready && <LabelsBar />}
        {shown === 'boxes' && <Check label={say('print.withCells')} checked={withCells} onChange={setWithCells} />}
        {shown !== 'boxes' && shown !== 'colours' && <PhotosBar />}
        <span className="grow" />
        <span className="muted small">{say('print.advice')}</span>
        <button type="button" className="btn main" disabled={!ready} onClick={print}><Icon name="print" />{say('print.go')}</button>
      </div>
      <div className="paper" ref={paper}>{ready ? <Shown /> : <p className="empty" role="status">{say('page.wait')}</p>}</div>
    </div>
  );
}
