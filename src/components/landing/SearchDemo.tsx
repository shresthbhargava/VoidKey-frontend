import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

const ANSWERS: { q: string; text: string; when: string }[] = [
  { q: 'What happened?', text: 'Itchy red rash on the arms and chest on day three of amoxicillin.', when: 'Today, 2:14 PM' },
  { q: 'What happened?', text: 'Severe muscle pain and weakness two weeks after starting atorvastatin.', when: 'Today, 11:02 AM' },
  { q: 'What happened?', text: 'Persistent dry cough a month after beginning lisinopril.', when: 'Yesterday' },
  { q: 'What happened?', text: 'Nausea during the first week of metformin, better when taken with food.', when: 'Yesterday' },
  { q: 'Other notes', text: 'Rash came back after a second course of the same antibiotic.', when: 'Mon' },
  { q: 'What happened?', text: 'Nose bleed that would not stop; INR was very high on warfarin.', when: 'Sun' },
];

const SUGGESTIONS = ['rash', 'pain', 'week', 'cough'];

function highlight(text: string, q: string): React.ReactNode {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-[#FCE588] text-[#18181B] rounded-[3px] px-0.5">{text.slice(i, i + q.length)}</mark>
      {highlight(text.slice(i + q.length), q)}
    </>
  );
}

/** Live "contains" search, the same kind of match the Responses tab does. */
export const SearchDemo: React.FC = () => {
  const [q, setQ] = useState('rash');
  const query = q.trim();
  const hits = useMemo(
    () => (query ? ANSWERS.filter((a) => a.text.toLowerCase().includes(query.toLowerCase())) : ANSWERS),
    [query]
  );

  return (
    <div className="bg-mint rounded-[14px] p-4 sm:p-6 space-y-3">
      <div className="h-10 px-3 bg-white border border-[#D9E1EA] rounded-[8px] flex items-center gap-2 focus-within:border-[#CC4A33] transition-colors">
        <Search size={15} className="text-[#52525B] shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search every answer…"
          aria-label="Search the sample answers"
          className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[#18181B] outline-none focus-visible:outline-none"
        />
        <span className="text-[12px] text-[#67707E] tabular-nums shrink-0">
          {hits.length} of {ANSWERS.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setQ(s)}
            className={`h-6 px-2 rounded-full text-[11.5px] border transition-colors cursor-pointer ${
              query.toLowerCase() === s
                ? 'bg-[#0E1A2B] text-white border-[#0E1A2B]'
                : 'bg-white text-[#2A3446] border-[#D3DCE7] hover:border-[#CC4A33]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <ul className="bg-white border border-[#D9E1EA] rounded-[8px] divide-y divide-[#ECEFF3] text-[13px] min-h-[168px]">
        {hits.map((a) => (
          <li key={a.text} className="enter-up px-4 py-2.5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#67707E]">{a.q}</div>
              <div className="text-[#18181B]">{highlight(a.text, query)}</div>
            </div>
            <span className="text-[11.5px] text-[#67707E] shrink-0 pt-0.5">{a.when}</span>
          </li>
        ))}
        {hits.length === 0 && (
          <li className="px-4 py-8 text-center text-[12.5px] text-[#67707E]">No answer contains “{query}”.</li>
        )}
      </ul>
    </div>
  );
};
