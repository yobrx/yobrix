// The first thing one is asked: for whom it is. The page then shows what they need, and no more.
import { useDesk } from '../controller/desk.ts';
import { MODES } from '../model/project/project.ts';

export function Start() {
  const { say, choose } = useDesk();
  return (
    <section className="start">
      <h1>{say('mode.who')}</h1>
      <div>
        {MODES.map((one) => (
          <button key={one} type="button" onClick={() => choose(one)}><b>{say(`mode.${one}`)}</b><span>{say(`mode.${one}.what`)}</span></button>
        ))}
      </div>
      <p className="muted">{say('mode.later')}</p>
    </section>
  );
}
