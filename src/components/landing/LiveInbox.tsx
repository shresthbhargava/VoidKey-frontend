import React, { useEffect, useMemo, useState } from 'react';
import { useInView, usePrefersReducedMotion } from '../../hooks/useInView';
import { segment, sharedStems, similarity } from '../../lib/textSimilarity';

type Report = {
  id: number;
  drug: string;
  text: string;
  dupOf?: number;
  spam?: boolean;
};

const REPORTS: Report[] = [
  { id: 1041, drug: 'Lisinopril 10 mg', text: 'Persistent dry cough that started a month after beginning lisinopril.' },
  {
    id: 1042,
    drug: 'Atorvastatin 20 mg',
    text: 'Severe muscle pain and weakness two weeks after starting atorvastatin. CK raised, drug stopped.',
  },
  { id: 1043, drug: 'Amoxicillin 500 mg', text: 'Itchy red rash on the arms and chest on day three of amoxicillin.' },
  {
    id: 1044,
    drug: 'Atorvastatin 20mg',
    text: 'Patient had severe muscle pain and weakness two weeks after starting atorvastatin; CK was raised and the drug stopped.',
    dupOf: 1042,
  },
  { id: 1045, drug: 'asdf', text: 'free free click here to win cash prize now, buy cheap meds online', spam: true },
];

// [wait before this step in ms, what happens]
type Step = [number, { add: number } | { flag: number } | { reset: true }];
const TIMELINE: Step[] = [
  [500, { add: 1041 }],
  [1500, { add: 1042 }],
  [1500, { add: 1043 }],
  [1600, { add: 1044 }],
  [900, { flag: 1044 }],
  [2200, { add: 1045 }],
  [800, { flag: 1045 }],
  [5200, { reset: true }],
];

const VISIBLE = 4;
const byId = (id: number) => REPORTS.find((r) => r.id === id)!;

/**
 * The hero's live demo: answers arrive one by one and the checker flags the near-duplicate
 * and the spam as they come in. The similarity shown is computed from the two texts.
 */
export const LiveInbox: React.FC = () => {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>('0px');
  const [shown, setShown] = useState<number[]>([]);
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  // Reduced motion: show the end state without animating.
  useEffect(() => {
    if (!reduced) return;
    setShown(REPORTS.map((r) => r.id));
    setFlagged(new Set([1044, 1045]));
  }, [reduced]);

  useEffect(() => {
    if (reduced || !inView || paused) return;
    const [wait, action] = TIMELINE[step];
    const t = window.setTimeout(() => {
      if ('add' in action) setShown((s) => [...s, action.add]);
      if ('flag' in action) setFlagged((f) => new Set(f).add(action.flag));
      if ('reset' in action) {
        setShown([]);
        setFlagged(new Set());
      }
      setStep((s) => (s + 1) % TIMELINE.length);
    }, wait);
    return () => window.clearTimeout(t);
  }, [step, inView, paused, reduced]);

  const dup = byId(1044);
  const original = byId(1042);
  const dupScore = useMemo(() => similarity(dup.text, original.text), [dup.text, original.text]);
  const stems = useMemo(() => sharedStems(dup.text, original.text), [dup.text, original.text]);
  const dupFlagged = flagged.has(1044);

  const visible = shown.slice(-VISIBLE).reverse(); // newest first
  const received = shown.length;
  const nDup = dupFlagged ? 1 : 0;
  const nSpam = flagged.has(1045) ? 1 : 0;

  return (
    <div
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="bg-white rounded-[12px] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] overflow-hidden text-[#18181B]"
    >
      {/* Window bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#ECE9E1] bg-[#FAF8F3] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate">Adverse event reports</div>
          <div className="text-[11.5px] text-[#67707E]">Public form · voidkey.vercel.app/f/1</div>
        </div>
        <span className="inline-flex items-center gap-2 text-[11.5px] font-medium text-[#CC4A33] shrink-0">
          <span className="live-dot w-2 h-2 rounded-full bg-[#E8604C] text-[#E8604C]" aria-hidden="true" />
          {paused ? 'Paused' : 'Receiving answers'}
        </span>
      </div>

      {/* Incoming answers */}
      <ol className="p-3 sm:p-4 space-y-2.5 h-[372px] sm:h-[356px] overflow-hidden" aria-live="polite">
        {visible.map((id) => {
          const r = byId(id);
          const isDup = r.id === 1044 && dupFlagged;
          const isOriginal = r.id === 1042 && dupFlagged;
          const isSpam = !!r.spam && flagged.has(r.id);
          const showHl = isDup || isOriginal;
          return (
            <li
              key={id}
              className={`enter-up rounded-[8px] border px-3.5 py-3 transition-colors duration-500 ${
                isDup || isOriginal
                  ? 'border-[#F5D77A] bg-[#FFFCF0]'
                  : isSpam
                    ? 'border-[#F6CACA] bg-[#FFF7F7]'
                    : 'border-[#ECE9E1] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11.5px] text-[#67707E]">
                  <span className="font-medium text-[#3B4557]">#{r.id}</span> · {r.drug}
                </span>
                {isDup && (
                  <span className="pop-in text-[11px] font-medium px-1.5 py-0.5 rounded-[5px] border bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] whitespace-nowrap">
                    Possible duplicate of #{r.dupOf} · {Math.round(dupScore * 100)}% alike
                  </span>
                )}
                {isOriginal && (
                  <span className="pop-in text-[11px] text-[#92400E] whitespace-nowrap">Matched</span>
                )}
                {isSpam && (
                  <span className="pop-in text-[11px] font-medium px-1.5 py-0.5 rounded-[5px] border bg-[#FEF2F2] text-[#991B1B] border-[#FECACA] whitespace-nowrap">
                    Looks like spam
                  </span>
                )}
              </div>
              <p
                className={`text-[13px] leading-relaxed transition-colors duration-500 ${
                  isSpam ? 'text-[#A1A1AA] line-through decoration-[#F0A5A5]' : 'text-[#18181B]'
                }`}
              >
                {showHl
                  ? segment(r.text, stems).map((s, i) =>
                      s.match ? (
                        <span key={i} className="hl is-on" style={{ transitionDelay: `${i * 18}ms` }}>
                          {s.text}
                        </span>
                      ) : (
                        <React.Fragment key={i}>{s.text}</React.Fragment>
                      )
                    )
                  : r.text}
              </p>
            </li>
          );
        })}
        {visible.length === 0 && (
          <li className="h-full flex items-center justify-center text-[12.5px] text-[#98A0AC]">
            Waiting for the first answer…
          </li>
        )}
      </ol>

      {/* Running tally */}
      <div className="px-4 sm:px-5 py-2.5 border-t border-[#ECE9E1] bg-[#FAF8F3] flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#52525B]">
        <span>
          <strong className="text-[#18181B] tabular-nums">{received}</strong> received
        </span>
        <span>
          <strong className="text-[#92400E] tabular-nums">{nDup}</strong> possible duplicate
        </span>
        <span>
          <strong className="text-[#991B1B] tabular-nums">{nSpam}</strong> spam
        </span>
        <span className="ml-auto text-[#98A0AC] hidden sm:inline">Hover to pause</span>
      </div>
    </div>
  );
};
