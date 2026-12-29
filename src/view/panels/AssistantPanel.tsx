// How an assistant works on the same project as the person, and what one may ask it.
import { useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import { Check, Icon } from '../basics.tsx';

const EXAMPLES = ['assistant.example1', 'assistant.example2', 'assistant.example3', 'assistant.example4'] as const;

function Connecting({ command }: { command: string }) {
  const { say, tell } = useDesk();
  const [mayWrite, setMayWrite] = useState(false);
  const whole = `claude mcp add yobrix -- ${command}${mayWrite ? ' --write' : ''}`;
  const copy = () => navigator.clipboard.writeText(whole).then(() => tell(say('tell.copied')), () => tell(say('tell.notCopied'), true));
  return (
    <>
      <p>{say('assistant.connect')}</p>
      <Check label={say('assistant.write')} checked={mayWrite} onChange={setMayWrite} />
      <div className="command">
        <code>{whole}</code>
        <button type="button" className="btn" onClick={copy}><Icon name="copy" />{say('do.copy')}</button>
      </div>
    </>
  );
}

export function AssistantPanel() {
  const { say, shared, files: { isLinked } } = useDesk();
  return (
    <div className="summary">
      <p>{say('assistant.what')}</p>
      {shared && isLinked ? <Connecting command={shared.command} /> : (
        <>
          <p className="note">{say('assistant.noFile')}</p>
          <div className="command"><code>yobrix page my-bricks.yobrix.json</code></div>
        </>
      )}
      <h2>{say('assistant.ask')}</h2>
      <ul>{EXAMPLES.map((one) => <li key={one}>{say(one)}</li>)}</ul>
      <p className="muted small">{say('assistant.private')}</p>
    </div>
  );
}
