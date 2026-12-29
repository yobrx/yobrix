// What the browser keeps for this page, by name: the project at work and the catalogue. Nothing leaves the computer.
const BASE = 'yobrix';
const STORE = 'kept';

const answer = <T>(request: IDBRequest<T>): Promise<T> => new Promise((done, fail) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => fail(request.error ?? new Error('IndexedDB'));
});

let opened: Promise<IDBDatabase> | undefined;
function base(): Promise<IDBDatabase> {
  if (opened) return opened;
  const request = indexedDB.open(BASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  opened = answer(request);
  // What failed is tried again the next time.
  opened.catch(() => { opened = undefined; });
  return opened;
}

const store = async (mode: IDBTransactionMode) => (await base()).transaction(STORE, mode).objectStore(STORE);
export const keep = async (name: string, value: unknown): Promise<void> => { await answer((await store('readwrite')).put(value, name)); };
export const kept = async (name: string): Promise<unknown> => answer((await store('readonly')).get(name));
