// The small pieces that the whole page is made of.
import { type ReactNode, useEffect, useState } from 'react';
import { ICONS } from './look/drawings.ts';

export type IconName = keyof typeof ICONS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 16 16" className="icon" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={ICONS[name]} />
  </svg>
);

/** A button that only shows a drawing: its name is said, and seen under the mouse. */
export const IconButton = ({ name, label, onPress, off, main }: {
  name: IconName; label: string; onPress: () => void; off?: boolean; main?: boolean;
}) => (
  <button type="button" className={`btn only${main ? ' main' : ''}`} title={label} aria-label={label} disabled={off} onClick={onPress}><Icon name={name} /></button>
);

export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}</label>;

export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) => (
  <label className="check"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span>{label}</span></label>
);

/** A text that counts once one leaves the field, or presses Enter. */
export function Text({ value, onChange, ...field }: {
  value: string; onChange: (text: string) => void; className?: string; placeholder?: string; 'aria-label'?: string;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const settle = () => { if (text !== value) onChange(text); };
  return (
    <input type="text" {...field} value={text} onChange={(event) => setText(event.target.value)} onBlur={settle}
      onKeyDown={(event) => { if (event.key === 'Enter') settle(); }} />
  );
}

/** A number that counts as soon as it is within its bounds. What is typed and refused does not stay. `empty`: what an empty field says. */
export function Num({ value, least, most, whole, onChange, onEmpty, label }: {
  value: number | null; least: number; most: number; whole?: boolean;
  onChange: (value: number) => void; onEmpty?: () => void; label?: string;
}) {
  const told = value === null ? '' : String(value);
  const [text, setText] = useState(told);
  useEffect(() => setText(told), [told]);
  const read = (typed: string) => {
    setText(typed);
    if (!typed.trim()) return onEmpty?.();
    const number = Number(typed);
    if (number >= least && number <= most && (!whole || Number.isInteger(number))) onChange(number);
  };
  return (
    <input type="number" value={text} min={least} max={most} step={whole ? 1 : 'any'} aria-label={label} onChange={(event) => read(event.target.value)}
      onBlur={() => setText(told)} />
  );
}

/** The names of the columns of a table. `buttons`: how many columns after them only have buttons. */
export const Heads = ({ names, buttons = 0 }: { names: string[]; buttons?: number }) => (
  <tr>{names.map((name) => <th key={name} scope="col">{name}</th>)}{Array.from({ length: buttons }, (_, i) => <td key={i} />)}</tr>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;
