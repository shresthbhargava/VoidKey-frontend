import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DUPLICATE_THRESHOLD,
  MIN_WORDS_TO_COMPARE,
  segment,
  sharedStems,
  similarity,
  wordCount,
} from '../../lib/textSimilarity';

const PRESETS: { label: string; a: string; b: string }[] = [
  {
    label: 'Same event, reworded',
    a: 'Severe muscle pain and weakness two weeks after starting atorvastatin. CK raised, drug stopped.',
    b: 'Patient had severe muscle pain and weakness two weeks after starting atorvastatin; CK was raised and the drug stopped.',
  },
  {
    label: 'Two different events',
    a: 'Itchy red rash on the arms and chest on day three of amoxicillin.',
    b: 'Persistent dry cough that started a month after beginning lisinopril.',
  },
  {
    label: 'Short answers',
    a: '54',
    b: '54',
  },
];

/** Animates a number towards `value`. */
function useTweened(value: number, ms = 450) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = a + (value - a) * eased;
      setShown(v);
      from.current = v;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export const ComparePlayground: React.FC = () => {
  const [a, setA] = useState(PRESETS[0].a);
  const [b, setB] = useState(PRESETS[0].b);

  const tooShort = wordCount(a) < MIN_WORDS_TO_COMPARE || wordCount(b) < MIN_WORDS_TO_COMPARE;
  const score = useMemo(() => (tooShort ? 0 : similarity(a, b)), [a, b, tooShort]);
  const stems = useMemo(() => sharedStems(a, b), [a, b]);
  const shown = useTweened(score * 100);
  const flagged = !tooShort && score > DUPLICATE_THRESHOLD;

  const shared = useMemo(() => {
    const seen = new Set<string>();
    return segment(a, stems)
      .filter((s) => s.match)
      .map((s) => s.text.toLowerCase())
      .filter((w) => (seen.has(w) ? false : (seen.add(w), true)));
  }, [a, stems]);

  const field =
    'w-full min-h-[104px] resize-none bg-white border border-[#D9E1EA] rounded-[8px] px-3.5 py-3 text-[13.5px] leading-relaxed text-[#18181B] focus:border-[#CC4A33] focus:outline-none transition-colors';

  return (
    <div className="bg-mint rounded-[14px] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-[#4A5465] mr-1">Try:</span>
        {PRESETS.map((p) => {
          const active = p.a === a && p.b === b;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setA(p.a);
                setB(p.b);
              }}
              className={`h-7 px-2.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0E1A2B] text-white border-[#0E1A2B]'
                  : 'bg-white text-[#2A3446] border-[#D3DCE7] hover:border-[#CC4A33]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#4A5465]">Answer 1</span>
          <textarea className={field} value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#4A5465]">Answer 2</span>
          <textarea className={field} value={b} onChange={(e) => setB(e.target.value)} />
        </label>
      </div>

      <div className="bg-white border border-[#D9E1EA] rounded-[10px] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#67707E]">Alike in wording</div>
            <div className="font-display text-[40px] leading-none text-[#101B2A] tabular-nums">
              {tooShort ? '—' : `${Math.round(shown)}%`}
            </div>
          </div>
          <div
            key={`${flagged}-${tooShort}`}
            className={`pop-in text-right text-[13px] font-medium ${
              flagged ? 'text-[#92400E]' : tooShort ? 'text-[#67707E]' : 'text-[#166534]'
            }`}
          >
            {tooShort
              ? `Too short to compare (under ${MIN_WORDS_TO_COMPARE} words)`
              : flagged
                ? 'Would be flagged as a possible duplicate'
                : 'Not a duplicate'}
          </div>
        </div>

        {/* Meter with the flagging line at 80% */}
        <div className="relative h-2 rounded-full bg-[#EDF1F5]" aria-hidden="true">
          <div
            className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-500 ${
              flagged ? 'bg-[#E9B949]' : 'bg-[#E8604C]'
            }`}
            style={{ width: `${tooShort ? 0 : Math.max(2, shown)}%` }}
          />
          <div className="absolute -top-1 -bottom-1 w-px bg-[#0E1A2B]" style={{ left: `${DUPLICATE_THRESHOLD * 100}%` }} />
        </div>
        <div className="relative h-4 text-[11px] text-[#98A0AC]">
          <span className="absolute left-0">0%</span>
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap text-[#4A5465]"
            style={{ left: `${DUPLICATE_THRESHOLD * 100}%` }}
          >
            flagged above {DUPLICATE_THRESHOLD * 100}%
          </span>
          <span className="absolute right-0 hidden sm:inline">100%</span>
        </div>

        {!tooShort && shared.length > 0 && (
          <div className="pt-1 text-[12.5px] text-[#52525B] leading-7">
            <span className="mr-1.5">Shared words:</span>
            {shared.map((w, i) => (
              <span key={w} className="hl is-on mr-1.5 text-[#18181B]" style={{ transitionDelay: `${i * 30}ms` }}>
                {w}
              </span>
            ))}
          </div>
        )}
      </div>

      <p className="text-[11.5px] text-[#5B6575]">
        A simplified copy of the check, running in your browser. The real one runs on the server and weighs words
        by how rare they are in that form, so its numbers differ a little.
      </p>
    </div>
  );
};
