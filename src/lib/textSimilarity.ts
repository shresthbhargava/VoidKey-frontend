/**
 * A small in-browser version of the duplicate check, used only by the landing-page demos.
 *
 * The real check runs on the server (TF-IDF fitted on a form's own answers, then cosine
 * similarity). Here there is no form to fit on, so this uses plain word counts with common
 * words left out. The numbers are close to, but not the same as, what the server reports.
 */

const WORD = /[\p{L}\p{N}]+/gu;

/** Same rule as the server: answers with fewer words than this are never compared. */
export const MIN_WORDS_TO_COMPARE = 4;

/** The server flags a pair as a possible duplicate above this similarity. */
export const DUPLICATE_THRESHOLD = 0.8;

const STOP_WORDS = new Set(
  (
    'a an the and or but if of to in on at for from by with without about after before ' +
    'over under up down is are was were be been being it its this that these those i me my ' +
    'we our you your he she they them his her their as so than then very just not no yes ' +
    'do does did done have has had get got go went any all some more most each every'
  ).split(' ')
);

export function words(text: string): string[] {
  return (text.toLowerCase().match(WORD) ?? []);
}

export function wordCount(text: string): number {
  return words(text).length;
}

/** Content words, with a light plural/past-tense trim so "raised" and "raise" meet. */
function terms(text: string): string[] {
  return words(text)
    .filter((w) => !STOP_WORDS.has(w))
    .map(stem);
}

export function stem(word: string): string {
  const w = word.toLowerCase();
  if (w.length > 4 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 3 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

function counts(list: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of list) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

/** Cosine similarity of the two answers' content-word counts, from 0 to 1. */
export function similarity(a: string, b: string): number {
  const ca = counts(terms(a));
  const cb = counts(terms(b));
  if (ca.size === 0 || cb.size === 0) return 0;
  let dot = 0;
  for (const [t, n] of ca) dot += n * (cb.get(t) ?? 0);
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((s, n) => s + n * n, 0));
  return dot / (norm(ca) * norm(cb));
}

/** Stems of the content words both answers use; drives the yellow highlights. */
export function sharedStems(a: string, b: string): Set<string> {
  const sb = new Set(terms(b));
  return new Set(terms(a).filter((t) => sb.has(t)));
}

export type Segment = { text: string; match: boolean };

/** Splits text into word / non-word pieces, marking words whose stem is in `stems`. */
export function segment(text: string, stems: Set<string>): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start), match: false });
    const w = m[0];
    out.push({ text: w, match: !STOP_WORDS.has(w.toLowerCase()) && stems.has(stem(w)) });
    last = start + w.length;
  }
  if (last < text.length) out.push({ text: text.slice(last), match: false });
  return out;
}
