// The mat to lay parts on before a photo, as a PDF to print on A4 and to stick together. It needs Chrome.
//
//   node scripts/sorting-mat.ts <mat.pdf> [--lang fr]
//
// The first sheet says what to do, with a ruler that shows whether the printer kept the size.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { languageOf, sayIn } from '../src/i18n/words.ts';
import { ACROSS, DOWN, STUD, type Sheet, ZONE, matSheets } from '../src/model/table/mat.ts';
import { inChrome } from './look/chrome.ts';
import { safe } from './look/shelf.ts';

const [WIDE, HIGH] = [ACROSS.zones * ZONE, DOWN.zones * ZONE];
/** What a printer leaves white on each side, or more. */
const [LEFT, TOP] = [(297 - WIDE) / 2, (210 - HIGH) / 2];
const STEPS = ['print', 'measure', 'cut', 'lay', 'tape'] as const;

const { values, positionals: [out] } = parseArgs({ allowPositionals: true, options: { lang: { type: 'string' } } });
if (!out) throw new Error('node scripts/sorting-mat.ts <mat.pdf> [--lang fr]');
const language = languageOf(values.lang, process.env.YOBRIX_LANG, process.env.LANG);
const say = sayIn(language);
const sheets = matSheets();

const lines = (step: number, name: string): string => {
  const across = Array.from({ length: WIDE / step + 1 }, (_, i) => `M${i * step},0V${HIGH}`);
  const down = Array.from({ length: HIGH / step + 1 }, (_, i) => `M0,${i * step}H${WIDE}`);
  return `<path class="${name}" d="${[...across, ...down].join('')}"/>`;
};

/** Twice on each zone: a part may hide one of them. */
const nameOf = (zone: string, i: number): string => {
  const [x, y] = [(i % ACROSS.zones) * ZONE, Math.floor(i / ACROSS.zones) * ZONE];
  return [[x + ZONE - 2 * STUD, y], [x, y + ZONE - STUD]].map(([left, top]) => `<rect class="pale" x="${left + 0.6}" y="${top + 0.6}"
    width="${2 * STUD - 1.2}" height="${STUD - 1.2}"/><text class="zone" x="${left + STUD}" y="${top + STUD / 2}">${zone}</text>`).join('');
};

function sheetOf({ number, zones, mark, isCutRight, isCutBelow, under }: Sheet): string {
  const dot = (2 * STUD) / 6;
  const slanted = Array.from({ length: ((WIDE + HIGH) / STUD) * 2 + 1 }, (_, i) => `M${(i * STUD) / 2 - HIGH},${HIGH}l${HIGH},${-HIGH}`).join('');
  const side = `${say('mat.sheet', { number, count: sheets.length })} · ${under ? say('mat.under', { number: under }) : say('mat.edge')}`;
  const squares = mark.map(([x, y]) => `M${STUD / 2 + x * dot},${STUD / 2 + y * dot}h${dot + 0.02}v${dot + 0.02}h${-dot - 0.02}z`).join('');
  return `<section><svg viewBox="${-LEFT} ${-TOP} 297 210"><clipPath id="in${number}"><rect width="${WIDE}" height="${HIGH}"/></clipPath>
<rect class="pale" width="${WIDE}" height="${HIGH}"/><path class="slanted" clip-path="url(#in${number})" d="${slanted}"/>
${lines(STUD, 'stud')}${lines(ZONE, 'edge')}${zones.map(nameOf).join('')}
<rect x=".3" y=".3" width="${3 * STUD - 0.4}" height="${3 * STUD - 0.4}" fill="#fff"/><path d="${squares}"/>
<text class="told" transform="translate(-7 ${HIGH / 2}) rotate(-90)">${safe(side)}</text>
${isCutRight ? `<text class="told" transform="translate(${WIDE + 5} ${HIGH / 2}) rotate(-90)">${safe(say('mat.cutHere'))}</text>` : ''}
${isCutBelow ? `<text class="told" x="${WIDE / 2}" y="${HIGH + 3.4}">${safe(say('mat.cutHere'))}</text>` : ''}</svg></section>`;
}

const steps = STEPS.map((step) => `<li><b>${safe(say(`mat.${step}`))}</b><br>${safe(say(`mat.${step}.why`))}</li>`).join('');
const order = sheets.map(({ number, zones }) => `<li><b>${number}</b>${zones[0]} – ${zones.at(-1)}</li>`).join('');
const ticks = Array.from({ length: 11 }, (_, i) => `<i style="left:${i * 10}mm;height:${i % 5 ? 3 : 5}mm"></i>`).join('');
const html = `<!doctype html><html lang="${language}"><meta charset="utf-8"><title>${safe(say('mat.title'))}</title>
<style>${readFileSync(new URL('look/sorting-mat.css', import.meta.url), 'utf8')}</style>
<section class="first"><h1>${safe(say('mat.title'))}</h1><p>${safe(say('mat.size', { count: sheets.length }))}</p><div><ol>${steps}</ol>
<div><h2>${safe(say('mat.order'))}</h2><ul style="--across:${ACROSS.sheets}">${order}</ul><p>${safe(say('mat.small'))}</p></div></div>
<div class="ruler">${ticks}</div><p><b>${safe(say('mat.ruler'))}</b></p><p>${safe(say('mat.squares'))}</p></section>
${sheets.map(sheetOf).join('')}</html>`;
writeFileSync(out, await inChrome(async (page) => {
  await page.run((text) => {
    document.open();
    document.write(text);
    document.close();
  }, html);
  return page.paper();
}));
