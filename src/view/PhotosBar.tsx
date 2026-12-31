// Offers to get the photos that are not here: nothing is asked of Rebrickable before one says so.
import { useDesk } from '../controller/desk.ts';

/** What a photo weighs, in thousands of bytes. */
const PHOTO = 10;
const TERMS = 'https://rebrickable.com/terms/';

/** `left`: how many are still to come, once they are asked for. */
export function PhotosBar({ count, left, onGet }: { count: number; left: number | null; onGet: () => void }) {
  const { say } = useDesk();
  if (left !== null) return <span className="note" role="status">{say('photos.coming', { count: left })}</span>;
  if (!count) return null;
  return (
    <span className="note">
      {say('photos.missing', { count })}{' '}
      <button type="button" className="link" onClick={onGet}>{say('photos.get', { size: Math.ceil(count * PHOTO / 1000) })}</button>
      <a className="link" href={TERMS} target="_blank" rel="noreferrer">{say('photos.terms')}</a>
    </span>
  );
}
