// The labels and the lists: what is on them, on which faces of which boxes, and the way to the printer.
import { useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import { PRINTS } from '../../controller/printing.ts';
import type { Container } from '../../model/containers/containers.ts';
import { FACES, type Face, missingFor } from '../../model/print/faces.ts';
import {
  CONTENTS, type Faces, type LabelSettings, MOST_MARGIN, MOST_PLAY, PAPERS, type Paper, PRESETS, SWITCHES, type Switch, facesOf, presetOf,
} from '../../model/print/settings.ts';
import { withLabels } from '../../model/project/changes.ts';
import { Fine } from '../Fine.tsx';
import { Check, Empty, Field, Icon, Num } from '../basics.tsx';

const useLabels = () => {
  const { change } = useDesk();
  return (next: Partial<LabelSettings>, gesture?: string) => change((now) => withLabels(now, next), gesture);
};

function OnThem() {
  const { say, photos, printing: { settings } } = useDesk();
  const set = useLabels();
  const switches = (Object.keys(SWITCHES) as Switch[]).filter((one) => photos || one !== 'withPhotos');
  return (
    <fieldset>
      <legend>{say('labels.what')}</legend>
      {switches.map((one) => (
        <Check key={one} label={say(`labels.${one}`)} checked={settings[one]} onChange={(on) => set({ [one]: on })} />
      ))}
      <Field label={say('labels.paper')}>
        <select value={settings.paper} disabled={settings.onePerPage} onChange={(event) => set({ paper: event.target.value as Paper })}>
          {Object.keys(PAPERS).map((paper) => <option key={paper}>{paper}</option>)}
        </select>
      </Field>
      <Field label={say('labels.margin')}>
        <Num value={settings.margin} least={0} most={MOST_MARGIN} onChange={(margin) => set({ margin }, 'margin')} />
      </Field>
      <Field label={say('labels.play')}>
        <Num value={settings.play} least={0} most={MOST_PLAY} onChange={(play) => set({ play }, 'play')} />
      </Field>
    </fieldset>
  );
}

function FaceField({ container, face }: { container: Container; face: Face }) {
  const { say, printing: { settings } } = useDesk();
  const set = useLabels();
  const faces = facesOf(settings, container.id);
  const missing = missingFor(face, container);
  const choose = (said: string) => {
    const { [face]: _, ...others } = faces;
    const content = CONTENTS.find((one) => one === said);
    set({ faces: { ...settings.faces, [container.id]: content ? { ...others, [face]: content } : others } });
  };
  return (
    <Field label={say(`face.${face}`)}>
      <select value={missing ? '' : faces[face] ?? ''} disabled={!!missing} title={missing ? say(`labels.missing.${missing}`) : undefined}
        onChange={(event) => choose(event.target.value)}>
        <option value="">{say(missing ? `labels.missing.${missing}` : 'labels.nothing')}</option>
        {CONTENTS.map((one) => <option key={one} value={one}>{say(`labels.${one}`)}</option>)}
      </select>
    </Field>
  );
}

/** The faces of one kind of box at a time: a dozen for each would hide the rest. */
function WhichFaces() {
  const { say, project: { containers }, box, printing: { settings } } = useDesk();
  const set = useLabels();
  const [chosen, choose] = useState(box?.container.id);
  const container = containers.find(({ id }) => id === chosen) ?? containers[0];
  const put = (all: Container[], facesFor: (one: Container) => Faces) =>
    set({ faces: { ...settings.faces, ...Object.fromEntries(all.map((one) => [one.id, facesFor(one)])) } });
  return (
    <fieldset>
      <legend>{say('labels.where')}</legend>
      <Field label={say('labels.box')}>
        <select value={container.id} onChange={(event) => choose(event.target.value)}>
          {containers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </Field>
      {PRESETS.map((one) => (
        <button key={one} type="button" className="btn" onClick={() => put([container], (kind) => presetOf(one, kind))}>{say(`labels.preset.${one}`)}</button>
      ))}
      <button type="button" className="link" onClick={() => put(containers, () => facesOf(settings, container.id))}>{say('labels.sameForAll')}</button>
      <div className="faces wide">{FACES.map((face) => <FaceField key={`${container.id} ${face}`} container={container} face={face} />)}</div>
    </fieldset>
  );
}

export function LabelsPanel() {
  const { say, project, printing: { show } } = useDesk();
  if (!project.containers.length) return <Empty>{say('page.noBoxes')}</Empty>;
  return (
    <div className="box-fields">
      <div className="panel-head">
        {PRINTS.map((one) => (
          <button key={one} type="button" className={`btn${one === 'labels' ? ' main' : ''}`} onClick={() => show(one)}><Icon name="print" />{say(`print.${one}`)}</button>
        ))}
      </div>
      <WhichFaces />
      <Fine><OnThem /></Fine>
    </div>
  );
}
