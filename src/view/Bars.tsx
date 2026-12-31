// The two bars over the boxes: the menus and the name of the project, then what one does all the time.
import type { RefObject } from 'react';
import { useDesk } from '../controller/desk.ts';
import type { Line, Menu } from '../controller/menus.ts';
import { useMenuLine } from '../controller/menu-line.ts';
import { keysTold } from '../controller/shortcuts.ts';
import { collectionTold } from '../told/plan.ts';
import { Icon, IconButton, Text } from './basics.tsx';

const MenuLineOf = ({ of: { label, run, keys, off, on }, onPress }: { of: Line; onPress: () => void }) => (
  <button type="button" role={on === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={on} tabIndex={-1} disabled={off} onClick={() => {
    onPress();
    run();
  }}>
    <span className="mark-on">{on && <Icon name="check" />}</span><span className="grow">{label}</span>{keys && <kbd>{keysTold(keys)}</kbd>}
  </button>
);

export function MenuBar({ menus }: { menus: Menu[] }) {
  const { say, project, change, icon, zones, files: { isSaved } } = useDesk();
  const { open, box, show, onKey, close } = useMenuLine();
  return (
    <header className="bar menus">
      {icon && <img src={icon} alt="YoBriX" />}
      <div role="menubar" aria-label={say('menu.menus')} ref={box} onKeyDown={onKey}>
        {menus.map(({ id, label, groups }, i) => (
          <div key={id} role="none" className="menu">
            <button type="button" role="menuitem" data-menu={id} aria-haspopup="menu" aria-expanded={open === id} tabIndex={(open ?? menus[0].id) === id || (!i && !open) ? 0 : -1}
              onClick={(event) => show(open === id ? null : id, !event.detail)}
              onPointerEnter={(event) => { if (open !== null && event.pointerType === 'mouse') show(id); }}>
              {label}
            </button>
            {open === id && (
              <div role="menu" aria-label={label}>
                {groups.map((lines) => <div key={lines[0].id} role="none">{lines.map((line) => <MenuLineOf key={line.id} of={line} onPress={close} />)}</div>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <Text className="title" aria-label={say('page.name')} value={project.name}
        onChange={(name) => { if (name.trim()) change((now) => ({ ...now, name: name.trim() })); }} />
      {zones.files && <span className={`saved${isSaved ? ' ok' : ''}`} title={say(isSaved ? 'page.saved' : 'page.unsaved')}>{isSaved ? <Icon name="check" /> : '●'}</span>}
    </header>
  );
}

function Search({ field }: { field: RefObject<HTMLInputElement | null> }) {
  const { say, found, screen: { query, setQuery } } = useDesk();
  const isEmpty = found && !found.parts.length && !found.cells.size;
  return (
    <div className="search" role="search">
      <Icon name="search" />
      <input ref={field} type="text" value={query} placeholder={say('page.search')} aria-label={say('page.search')} onChange={(event) => setQuery(event.target.value)}
        enterKeyHint="search" onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('');
          // On a phone, the keyboard leaves the room to what is found.
          if (event.key === 'Enter') event.currentTarget.blur();
        }} />
      {found && !found.likely && <span className="muted" role="status">{isEmpty ? say('page.notFound') : say('page.found', { parts: found.parts.length, cells: found.cells.size })}</span>}
      {query && <button type="button" className="btn only bare" aria-label={say('do.close')} onClick={() => setQuery('')}><Icon name="close" /></button>}
    </div>
  );
}

/** The search alone, for a page that only asks where a part goes. */
export const SearchBar = ({ field }: { field: RefObject<HTMLInputElement | null> }) => <div className="bar tools"><Search field={field} /></div>;

export function ToolBar({ field }: { field: RefObject<HTMLInputElement | null> }) {
  const { say, project, collection, plan, canUndo, canRedo, undo, redo, addBox, makeAnew, files, zones, screen } = useDesk();
  const { isSimple, isForKids, child, table, picking } = useDesk();
  return (
    <div className="bar tools">
      {isForKids && (
        <button type="button" className="btn main" disabled={!project.containers.length} onClick={child.close}>
          <Icon name="star" />{say('kids.screen')}
        </button>
      )}
      {isSimple && !isForKids && <Search field={field} />}
      <button type="button" className="btn" hidden={!zones.panels.includes('sets')} onClick={() => screen.open('sets')}><Icon name="set" /><span>{say('do.addSet')}</span></button>
      <button type="button" className="btn" onClick={addBox}><Icon name="box" /><span>{say('do.addBox')}</span></button>
      {zones.files && !isForKids && project.containers.length > 0 && (
        <>
          <button type="button" className="btn" title={say('table.tidy')} aria-label={say('table.tidy')} onClick={table.show}><Icon name="photo" /><span>{say('table.tidy')}</span></button>
          <button type="button" className="btn" title={say('pick.title')} aria-label={say('pick.title')} onClick={() => picking.show()}><Icon name="pick" /><span>{say('pick.title')}</span></button>
        </>
      )}
      {!isSimple && <Search field={field} />}
      {isForKids ? <span className="grow" /> : <span className="muted counts">{collectionTold(collection, plan, say, project.withUsual)}</span>}
      {project.held && !isForKids && <button type="button" className="btn" title={say('page.held')} onClick={makeAnew}><Icon name="anew" /><span>{say('do.anew')}</span></button>}
      <IconButton name="undo" label={say('do.undo')} off={!canUndo} onPress={undo} />
      <IconButton name="redo" label={say('do.redo')} off={!canRedo} onPress={redo} />
      {zones.files && <IconButton name="save" label={say('do.save')} onPress={files.save} main />}
    </div>
  );
}
