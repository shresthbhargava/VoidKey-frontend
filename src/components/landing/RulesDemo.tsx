import React, { useState } from 'react';

/** A two-question form where question 2 only shows when the age is over 60. */
export const RulesDemo: React.FC = () => {
  const [age, setAge] = useState(72);
  const show = age > 60;

  return (
    <div className="bg-mint rounded-[14px] p-4 sm:p-6 space-y-4">
      <div className="px-3.5 py-2.5 bg-white border border-[#D9E1EA] rounded-[8px] text-[13px] text-[#52525B] flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#CC4A33] mr-1">Rule</span>
        Show question 2 if <span className="font-medium text-[#18181B]">Patient age</span> is more than
        <span className="font-medium text-[#18181B]">60</span>
        <span
          key={String(show)}
          className={`pop-in ml-auto text-[11.5px] font-medium px-2 py-0.5 rounded-full ${
            show ? 'bg-[#FBE4DE] text-[#B23D27]' : 'bg-[#F1F1EF] text-[#67707E]'
          }`}
        >
          {show ? 'Rule met' : 'Rule not met'}
        </span>
      </div>

      <div className="bg-white border border-[#D9E1EA] rounded-[10px] p-4 sm:p-5">
        <label htmlFor="demo-age" className="block text-[13px] font-medium text-[#18181B]">
          1. Patient age <span className="font-normal text-[#67707E]">(drag or type)</span>
        </label>
        <div className="mt-2.5 flex items-center gap-4">
          <input
            type="range"
            min={1}
            max={100}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            aria-label="Patient age slider"
            className="flex-1 accent-[#CC4A33] cursor-pointer"
          />
          <input
            id="demo-age"
            type="number"
            min={0}
            max={120}
            value={age}
            onChange={(e) => setAge(Number(e.target.value || 0))}
            className="h-9 w-20 px-3 bg-white border border-[#D9D6CC] rounded-[6px] text-[13px] text-[#18181B] tabular-nums focus:border-[#CC4A33]"
          />
        </div>

        <div className={`expand ${show ? 'is-open' : ''}`} aria-hidden={!show}>
          <div>
            <div className="mt-4 pt-4 border-t border-[#ECEFF3] space-y-1.5">
              <div className="text-[13px] font-medium text-[#18181B]">2. Any heart problems in the last year?</div>
              <div className="flex gap-2">
                {['Yes', 'No', 'Not sure'].map((o) => (
                  <span
                    key={o}
                    className="h-8 px-3 inline-flex items-center rounded-[6px] border border-[#E4E2DA] bg-[#FAF8F3] text-[12.5px] text-[#52525B]"
                  >
                    {o}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className={`expand ${show ? '' : 'is-open'}`} aria-hidden={show}>
          <div>
            <p className="mt-4 pt-4 border-t border-[#ECEFF3] text-[12.5px] text-[#67707E]">
              Question 2 stays hidden: people aged 60 or under never see it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
