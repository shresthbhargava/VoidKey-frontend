import React from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';
import type { LogicNode, Question } from '../api/client';
import { OPERATOR_LABELS } from '../api/labels';
import { Badge } from './ui/Badge';

interface LogicDiagramProps {
  questions?: Question[];
  selectedQuestionId?: number | null;
}


function collectSourceQuestionIds(node: LogicNode | null): number[] {
  if (!node) return [];
  if (node.type === 'RULE') return [node.questionId];
  return node.children.flatMap(collectSourceQuestionIds);
}

function formatRuleShort(node: LogicNode, byId: Map<number, Question>): string {
  if (node.type === 'RULE') {
    const q = byId.get(node.questionId);
    const name = q ? `"${q.label}"` : `Question #${node.questionId}`;
    return `${name} ${OPERATOR_LABELS[node.operator]} "${node.expectedValue}"`;
  }
  const joiner = node.combinator === 'ALL' ? ' and ' : ' or ';
  return node.children.map((c) => formatRuleShort(c, byId)).join(joiner);
}

export const LogicDiagram: React.FC<LogicDiagramProps> = ({
  questions = [],
  selectedQuestionId = null,
}) => {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const conditionalQuestions = questions.filter((q) => q.logicJson !== null);

  if (questions.length === 0) {
    return (
      <div className="p-4 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] text-[13px] text-[#52525B]">
        Add questions to see how they connect.
      </div>
    );
  }

  if (conditionalQuestions.length === 0) {
    return (
      <div className="p-4 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] text-[13px] text-[#52525B] flex items-center gap-2">
        <GitBranch size={14} className="text-[#52525B] shrink-0" />
        <span>All {questions.length} questions are currently always shown.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {conditionalQuestions.map((target) => {
        const sourceIds = Array.from(new Set(collectSourceQuestionIds(target.logicJson)));
        const isCurrent = target.id === selectedQuestionId;

        return (
          <div
            key={target.id}
            className={`p-3.5 rounded-[6px] border text-[13px] flex flex-col sm:flex-row sm:items-center gap-2.5 ${
              isCurrent
                ? 'bg-[#FDF0EC]/50 border-[#F3BFB2]'
                : 'bg-[#FAFAF9] border-[#E4E4E7]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {sourceIds.map((srcId) => {
                const src = byId.get(srcId);
                return (
                  <Badge key={srcId} variant="neutral">
                    {src ? src.label : `Question #${srcId}`}
                  </Badge>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 text-[12px] text-[#52525B] shrink-0">
              <ArrowRight size={13} className="text-[#CC4A33]" />
              <span>
                if {target.logicJson ? formatRuleShort(target.logicJson, byId) : ''}
              </span>
              <ArrowRight size={13} className="text-[#CC4A33]" />
            </div>

            <div className="font-medium text-[#18181B] truncate">{target.label}</div>
          </div>
        );
      })}
    </div>
  );
};
