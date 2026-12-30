// The whole screen of a child: one thing to do, large, with its colour and its box; then all the boxes and the stars.
import { useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import { ALL_STARS, type Challenge, starsWon } from '../model/colours/play.ts';
import { boxCalled } from '../told/colours.ts';
import { ColourBoxes } from './ColourBoxes.tsx';
import { Gate } from './Gate.tsx';
import { Hue, OneStar } from './Hue.tsx';
import { Icon, IconButton } from './basics.tsx';

function KidsBar({ onParents }: { onParents: () => void }) {
  const { say, icon, project, child: { voice } } = useDesk();
  const won = starsWon(project);
  const cups = project.play?.cups ?? 0;
  return (
    <header className="kids-bar">
      {icon && <img src={icon} alt="YoBriX" />}
      <span className="kids-count" role="img" aria-label={say('kids.stars', { won, all: ALL_STARS })}><OneStar /><b>{won}</b><i><i style={{ width: `${100 * won / ALL_STARS}%` }} /></i></span>
      {cups > 0 && <span className="kids-cups" role="img" aria-label={say('kids.cups', { count: cups })}>🏆 {cups}</span>}
      <span className="grow" />
      {voice.canSpeak && (
        <button type="button" className={`btn only${voice.isOn ? ' main' : ''}`} aria-pressed={voice.isOn} title={say('kids.voice')} aria-label={say('kids.voice')}
          onClick={() => voice.turn(!voice.isOn)}><Icon name="sound" /></button>
      )}
      <button type="button" className="btn" onClick={onParents}><Icon name="lock" />{say('kids.parents')}</button>
    </header>
  );
}

function ToDo({ challenge: { colour, boxes } }: { challenge: Challenge }) {
  const { say, child: { told, win, skip, hear, voice, won } } = useDesk();
  return (
    <section className="to-do" key={`${colour} ${won}`}>
      <p className="kids-won" role="status">{won && <><OneStar /><span>{say('kids.won', { pieces: say(`hue.${won}`) })}</span></>}</p>
      <div className="to-do-picture"><Hue of={colour} isBare /><span aria-hidden>→</span><b>{boxes.map(boxCalled).join(say('kids.or'))}</b></div>
      <h1>{told?.what}</h1>
      <p>{told?.where} {voice.canSpeak && <IconButton name="sound" label={say('kids.hear')} onPress={hear} />}</p>
      <div className="to-do-buttons">
        <button type="button" className="btn main" onClick={win}><OneStar />{say('kids.done')}</button>
        <button type="button" className="btn" onClick={skip}>{say('kids.other')}</button>
      </div>
    </section>
  );
}

export function Kids() {
  const { say, child: { challenge, playAgain } } = useDesk();
  const [asks, setAsks] = useState(false);
  return (
    <div className="kids">
      <KidsBar onParents={() => setAsks(true)} />
      <main>
        {challenge ? <ToDo challenge={challenge} /> : (
          <section className="to-do"><p className="to-do-cup" aria-hidden>🏆</p><h1>{say('kids.all')}</h1>
            <div className="to-do-buttons"><button type="button" className="btn main" onClick={playAgain}><OneStar />{say('kids.again')}</button></div></section>
        )}
        <ColourBoxes />
      </main>
      {asks && <Gate onClose={() => setAsks(false)} />}
    </div>
  );
}
