// What the first page of the decision tree and the others both show: some parts, and the box where one ends.
import type { Example } from '../../model/print/decision-tree.ts';
import type { Pictured } from '../../model/print/in-pictures.ts';
import { studsTold } from '../../told/decision-tree.ts';
import { titleOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';
import { Picture } from './Sheets.tsx';

export const Place = ({ of: place }: { of: Pictured }) =>
  <Badge mark={place.container.marks?.[place.unit]} code={titleOf(place).code || place.container.name} />;

export const Examples = ({ of, side }: { of: Example[]; side: number }) => (
  <div className="examples">
    {of.map(({ tile: { number, name, pictures }, studs }) =>
      <span key={number}><Picture of={pictures} name={name} side={side} />{studs && studsTold(studs)}</span>)}
  </div>
);
