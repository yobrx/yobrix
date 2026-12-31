// The page on its own: finds the catalogue and the project that the browser keeps, and shows the desk.
import '../view/yobrix.css';
import '../view/pick.css';
import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { findCatalogue, takeCatalogue } from '../browser/catalogue-files.ts';
import { choice, choose } from '../browser/choices.ts';
import { photoStore } from '../browser/photos.ts';
import { atWork, keepAtWork } from '../browser/project-files.ts';
import { type SharedFile, readShared, sharedFile } from '../browser/shared-file.ts';
import { WHOLE } from '../controller/zones.ts';
import { PRINTS } from '../controller/printing.ts';
import { type Language, type Say, languageOf, sayIn } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { MAIN_FILE } from '../model/catalogue/types.ts';
import { type Project, newProject, readProject } from '../model/project/project.ts';
import { Desk } from '../view/Desk.tsx';
import { Pick } from '../view/Pick.tsx';
import { Tidy } from '../view/Tidy.tsx';

/** The file one was started with; else what was at work the last time. Without it, or if it cannot be read any more, a new project. */
async function firstProject(say: Say, shared: SharedFile | null): Promise<Project> {
  const file = shared && await readShared();
  if (file) return readProject(file.text);
  try {
    const text = await atWork();
    if (text) return readProject(text);
  } catch (error) {
    console.warn(error);
  }
  return newProject(say('page.untitled'));
}

function NeedCatalogue({ say, onTaken, onLeave }: { say: Say; onTaken: (catalogue: Catalogue) => void; onLeave?: () => void }) {
  const [isWrong, setWrong] = useState(false);
  return (
    <section className="need">
      <img src="./icon.svg" alt="" />
      <h1>{say('need.title')}</h1>
      <p>{say('need.why')}</p>
      <label className="btn main">
        {say('need.choose')}
        <input type="file" multiple accept=".gz" className="sr" onChange={(event) => {
          takeCatalogue([...event.target.files ?? []]).then(onTaken, () => setWrong(true));
        }} />
      </label>
      {onLeave && <button type="button" className="btn" onClick={onLeave}>{say('do.close')}</button>}
      {isWrong && <p className="fault" role="alert">{say('need.wrong', { file: MAIN_FILE })}</p>}
    </section>
  );
}

/** `?print=labels`: what is to be printed is shown at once, for whoever comes from elsewhere. */
const asked = new URLSearchParams(location.search).get('print');
const opens = PRINTS.find((one) => one === asked);

const SCREENS = { Tidy, Pick };

function App() {
  const [language, setLanguage] = useState<Language>(() => languageOf(choice('language') ?? undefined, ...navigator.languages));
  const say = useMemo(() => sayIn(language), [language]);
  /** Undefined while one looks for it. */
  const [catalogue, setCatalogue] = useState<Catalogue | null>();
  const [first, setFirst] = useState<Project | null>(null);
  const [asks, setAsks] = useState(false);
  const [shared] = useState(sharedFile);
  const [fault, setFault] = useState('');
  useEffect(() => {
    findCatalogue().then(setCatalogue, () => setCatalogue(null));
    firstProject(say, shared).then(setFirst, (error: unknown) => setFault(say('tell.fault', { why: String(error) })));
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const around = useMemo(() => ({
    say, language, shared, opens, zones: WHOLE, icon: './icon.svg', root: document.documentElement, photos: photoStore(),
    keep: keepAtWork, print: () => window.print(), askCatalogue: () => setAsks(true),
    setLanguage: (next: Language) => {
      choose('language', next);
      setLanguage(next);
    },
  }), [say, language]);
  if (fault) return <p className="empty fault" role="alert">{fault}</p>;
  if (catalogue === undefined || !first) return <p className="empty">{say('page.wait')}</p>;
  const take = (taken: Catalogue) => {
    setCatalogue(taken);
    setAsks(false);
  };
  return (
    <>
      {(asks || !catalogue) && <NeedCatalogue say={say} onTaken={take} onLeave={catalogue ? () => setAsks(false) : undefined} />}
      {catalogue && <div hidden={asks}><Desk first={first} catalogue={catalogue} around={around} screens={SCREENS} /></div>}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
