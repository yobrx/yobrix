// What one collects for a model, and how far one is: kept by the browser, apart from the project.
import type { Model } from '../model/picking/needs.ts';
import { chosenFiles } from './chosen.ts';
import { keep, kept } from './kept.ts';

const NAME = 'picking';
/** The form of what is kept: an older one is forgotten. */
const FORM = 1;

/** By `needKey`: `done`, `lost`, or the `needKey` of what was taken in its place. */
export type Ticks = Record<string, string>;
export interface KeptPicking {
  model: Model | null;
  /** The box one is at. */
  at: string | null;
  /** By key of model: one may leave a model for another, and come back. */
  ticks: Record<string, Ticks>;
}
export const NO_PICKING: KeptPicking = { model: null, at: null, ticks: {} };

export const keepPicking = (now: KeptPicking): Promise<void> => keep(NAME, { ...now, form: FORM });
export async function keptPicking(): Promise<KeptPicking> {
  const found = await kept(NAME) as (KeptPicking & { form: number }) | undefined;
  return found?.form === FORM ? { model: found.model, at: found.at, ticks: found.ticks } : NO_PICKING;
}

/** A list of parts, as Rebrickable writes it. */
export const chooseList = async (): Promise<File | null> => (await chosenFiles('.csv,text/csv'))[0] ?? null;
