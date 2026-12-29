// The photos of the parts, when `yobrix page` serves the page: it keeps them on this computer, and gets the others from Rebrickable.

/** What the page can ask of the computer that serves it. */
export interface PhotoStore {
  /** Those that are not on this computer. */
  missing: (links: string[]) => Promise<string[]>;
  /** Asks Rebrickable for them. Only once a person said so. */
  get: (links: string[]) => Promise<void>;
  addressOf: (link: string) => string;
}

async function ask(method: 'POST' | 'PUT', links: string[]): Promise<Response> {
  const answer = await fetch('photos', { method, body: JSON.stringify(links), headers: { 'content-type': 'application/json' } });
  if (!answer.ok) throw new Error(await answer.text());
  return answer;
}

const STORE: PhotoStore = {
  missing: async (links) => await (await ask('POST', links)).json() as string[],
  get: async (links) => { await ask('PUT', links); },
  addressOf: (link) => `photos/${link}`,
};

/** Null when the page is served by anything else. */
export const photoStore = (): PhotoStore | null => (document.querySelector('meta[name=yobrix-photos]') ? STORE : null);
