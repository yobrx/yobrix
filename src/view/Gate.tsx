// The small sum between a child and the settings. It keeps nothing secret: it only stops a hand that presses everywhere.
import { useEffect, useRef, useState } from 'react';
import { newSum } from '../controller/child.ts';
import { useDesk } from '../controller/desk.ts';
import { Icon } from './basics.tsx';

export function Gate({ onClose }: { onClose: () => void }) {
  const { say, child } = useDesk();
  const dialog = useRef<HTMLDialogElement>(null);
  const [sum, setSum] = useState(newSum);
  const [answer, setAnswer] = useState('');
  const [isWrong, setWrong] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);
  const check = () => {
    if (Number(answer) === sum.a * sum.b) return child.open();
    setWrong(true);
    setSum(newSum());
    setAnswer('');
  };
  return (
    <dialog ref={dialog} className="gate" aria-label={say('gate.title')} onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        check();
      }}>
        <h2>{say('gate.title')}</h2>
        <label><span>{say('gate.ask', sum)}</span>
          <input type="text" inputMode="numeric" autoComplete="off" autoFocus value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
        {isWrong && <p className="fault" role="alert">{say('gate.wrong')}</p>}
        <div>
          <button type="button" className="btn" onClick={onClose}><Icon name="close" />{say('do.close')}</button>
          <button type="submit" className="btn main" disabled={!answer.trim()}>{say('gate.go')}</button>
        </div>
      </form>
    </dialog>
  );
}
