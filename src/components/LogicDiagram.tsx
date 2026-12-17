import React, { useState } from 'react';
import { GitCommit, Eye, EyeOff } from 'lucide-react';

export const LogicDiagram: React.FC = () => {
  const [q1Answer, setQ1Answer] = useState<string>('Developer');
  const [q2Answer, setQ2Answer] = useState<string>('Rust / Go');

  const q2Visible = q1Answer === 'Developer' || q1Answer === 'Architect';

  return (
    <div className="w-full bg-[#141416] border border-[#232326] p-6 md:p-8 font-sans">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-[#232326] pb-4 mb-6">
        <div>
          <div className="text-xs font-mono text-[#C8FF00] tracking-widest uppercase mb-1">
            [ ENGINE DEMO ]
          </div>
          <h3 className="text-lg md:text-xl font-heading font-bold text-[#F2F2F0]">
            AST Visibility Propagation Graph
          </h3>
        </div>
        <div className="mt-2 md:mt-0 flex items-center gap-2 text-xs font-mono text-[#8A8A8E] bg-[#0A0A0B] px-3 py-1.5 border border-[#232326]">
          <span className="w-2 h-2 rounded-none bg-[#C8FF00] inline-block animate-pulse"></span>
          <span>EVALUATION: REALTIME</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
        {/* Node 1: Root Question */}
        <div className="bg-[#0A0A0B] border border-[#232326] p-5 relative">
          <div className="flex items-center justify-between text-xs font-mono text-[#8A8A8E] mb-3">
            <span>NODE_01 (ROOT)</span>
            <span className="text-[#C8FF00] font-semibold">Q_ID: 101</span>
          </div>
          <h4 className="text-sm font-semibold text-[#F2F2F0] mb-4">
            What is your primary engineering role?
          </h4>
          <div className="space-y-2 font-mono text-xs">
            {['Developer', 'Architect', 'Product Manager', 'Other'].map((role) => (
              <button
                key={role}
                onClick={() => setQ1Answer(role)}
                className={`w-full text-left px-3 py-2 border transition-colors flex items-center justify-between ${
                  q1Answer === role
                    ? 'border-[#C8FF00] bg-[#C8FF00]/10 text-[#C8FF00]'
                    : 'border-[#232326] text-[#8A8A8E] hover:border-[#8A8A8E]'
                }`}
              >
                <span>{role}</span>
                {q1Answer === role && <span className="text-xs">[SELECTED]</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Node Connector Line 1-2 */}
        <div className="hidden lg:flex flex-col items-center justify-center -mx-3 z-10">
          <div className="flex items-center gap-1 font-mono text-[10px] text-[#8A8A8E] bg-[#141416] px-2 py-1 border border-[#232326] mb-1">
            <GitCommit className="w-3 h-3 text-[#C8FF00]" />
            <span>IF Q1 = 'Dev'|'Arch'</span>
          </div>
          <div className={`w-full h-0.5 transition-colors ${q2Visible ? 'bg-[#C8FF00]' : 'bg-[#232326]'}`}></div>
        </div>

        {/* Node 2: Conditional Question */}
        <div className={`border p-5 transition-all duration-300 relative ${
          q2Visible 
            ? 'bg-[#0A0A0B] border-[#232326] opacity-100' 
            : 'bg-[#0A0A0B]/40 border-[#232326]/50 opacity-40 grayscale'
        }`}>
          <div className="flex items-center justify-between text-xs font-mono mb-3">
            <span className={q2Visible ? 'text-[#8A8A8E]' : 'text-[#8A8A8E]/50'}>NODE_02 (DEPENDENT)</span>
            <div className="flex items-center gap-1 font-mono text-xs">
              {q2Visible ? (
                <span className="text-[#C8FF00] flex items-center gap-1">
                  <Eye className="w-3 h-3" /> VISIBLE
                </span>
              ) : (
                <span className="text-[#8A8A8E] flex items-center gap-1">
                  <EyeOff className="w-3 h-3" /> HIDDEN
                </span>
              )}
            </div>
          </div>
          <h4 className="text-sm font-semibold text-[#F2F2F0] mb-4">
            Which languages form your main backend stack?
          </h4>
          <div className="space-y-2 font-mono text-xs">
            {['Rust / Go', 'Java / Spring Boot', 'TypeScript / Node'].map((stack) => (
              <button
                key={stack}
                disabled={!q2Visible}
                onClick={() => setQ2Answer(stack)}
                className={`w-full text-left px-3 py-2 border transition-colors flex items-center justify-between ${
                  q2Answer === stack && q2Visible
                    ? 'border-[#C8FF00] bg-[#C8FF00]/10 text-[#C8FF00]'
                    : 'border-[#232326] text-[#8A8A8E] hover:border-[#8A8A8E]'
                }`}
              >
                <span>{stack}</span>
                {q2Answer === stack && q2Visible && <span className="text-xs">[SELECTED]</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Logic Rule AST Code Preview */}
      <div className="mt-6 pt-4 border-t border-[#232326] font-mono text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0A0A0B] p-3">
        <div className="flex items-center gap-2 text-[#8A8A8E]">
          <span className="text-[#C8FF00]">AST Node Output:</span>
          <code className="text-[#F2F2F0]">
            {JSON.stringify({
              type: 'RULE',
              questionId: 101,
              operator: 'IN',
              expectedValue: ['Developer', 'Architect'],
              resultVisibility: q2Visible
            })}
          </code>
        </div>
        <div className="text-[11px] text-[#8A8A8E]">
          State: <span className={q2Visible ? 'text-[#C8FF00]' : 'text-[#E5484D]'}>{q2Visible ? 'EVALUATED_TRUE' : 'EVALUATED_FALSE'}</span>
        </div>
      </div>
    </div>
  );
};
