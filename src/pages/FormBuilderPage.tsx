import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type {
  FormDetail,
  Question,
  QuestionType,
  LogicNode,
  LogicRule,
  LogicGroup,
  SubmittedResponseItem,
  AnswerDocument,
  AgentDecision,
} from '../api/client';
import {
  ADDABLE_QUESTION_TYPES,
  DEFAULT_OPTIONS,
  OPERATOR_LABELS,
  QUESTION_TYPE_LABELS,
  formatAnswer,
  isChoiceType,
  operatorLabel,
} from '../api/labels';
import { PageTopBar } from '../components/AppShell';
import { DeleteFormDialog } from '../components/DeleteFormDialog';
import { LogicDiagram } from '../components/LogicDiagram';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { Switch } from '../components/ui/Switch';
import { SidePanel } from '../components/ui/SidePanel';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../components/ui/Table';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Search,
  Check,
  X,
  ExternalLink,
  Copy,
  FileCheck2,
  RefreshCw,
  Loader2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';


/** Common English words skipped when highlighting shared words across duplicate answers. */
const STOPWORDS = new Set([
  'that', 'this', 'with', 'from', 'they', 'have', 'been', 'were', 'what',
  'when', 'where', 'which', 'there', 'their', 'about', 'would', 'could',
  'should', 'other', 'into', 'more', 'some', 'such', 'only', 'than',
  'then', 'also', 'very', 'just', 'your', 'will', 'each', 'them', 'here',
  'does', 'done', 'because', 'before', 'after', 'under', 'over', 'between',
  'these', 'those', 'being', 'while', 'through', 'during', 'above', 'below',
]);

function extractSignificantWords(text: string): Set<string> {
  const tokens = text.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  return new Set(tokens.filter((w) => !STOPWORDS.has(w)));
}

function getSharedWords(a: string, b: string): Set<string> {
  const wordsA = extractSignificantWords(a);
  const wordsB = extractSignificantWords(b);
  const shared = new Set<string>();
  for (const w of wordsA) {
    if (wordsB.has(w)) shared.add(w);
  }
  return shared;
}

function renderHighlightedAnswer(text: string, sharedWords: Set<string>): React.ReactNode {
  if (!text) return <span className="text-[#71717A] italic">Empty answer</span>;
  if (sharedWords.size === 0) return text;

  const parts = text.split(/([a-zA-Z0-9]+)/g);
  return parts.map((part, idx) => {
    const normalized = part.toLowerCase();
    if (part.length >= 4 && sharedWords.has(normalized)) {
      return (
        <mark
          key={idx}
          className="bg-[#FEF08A] text-[#18181B] rounded-[3px] px-0.5 font-medium"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function confidenceLabel(score: number): 'High' | 'Medium' | 'Low' {
  if (score >= 0.7) return 'High';
  if (score >= 0.4) return 'Medium';
  return 'Low';
}

function formatDateTime(dateIso?: string): string {
  if (!dateIso) return 'Recent';
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Human-readable rule renderer supporting nested ALL/ANY groups. */
const RuleSentenceNode: React.FC<{
  node: LogicNode;
  questionMap: Map<number, Question>;
  depth?: number;
}> = ({ node, questionMap, depth = 0 }) => {
  if (node.type === 'RULE') {
    const targetQ = questionMap.get(node.questionId);
    const label = targetQ ? `"${targetQ.label}"` : `Question #${node.questionId}`;
    const opLabel = operatorLabel(node.operator, targetQ);

    return (
      <span>
        <span className="font-medium text-[#18181B]">{label}</span>{' '}
        <span className="text-[#52525B]">{opLabel}</span>{' '}
        <span className="font-medium text-[#18181B]">"{node.expectedValue || ''}"</span>
      </span>
    );
  }

  return (
    <div className={depth > 0 ? 'mt-1.5 pl-3 border-l-2 border-[#E4E4E7]' : ''}>
      <div className="text-[#52525B] font-medium">
        {node.combinator === 'ALL' ? 'all of these:' : 'any of these:'}
      </div>
      <ul className="mt-1 space-y-1 pl-4 list-disc marker:text-[#71717A]">
        {node.children.map((child, idx) => (
          <li key={idx}>
            <RuleSentenceNode
              node={child}
              questionMap={questionMap}
              depth={depth + 1}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};

export const FormBuilderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'builder' | 'responses' | 'agent'>('builder');
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [newQuestionType, setNewQuestionType] = useState<QuestionType>('SHORT_TEXT');
  const [copiedLink, setCopiedLink] = useState(false);

  // Responses tab state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResponse, setSelectedResponse] = useState<SubmittedResponseItem | null>(null);

  // 1. Fetch Form Details
  const {
    data: form,
    isLoading: isFormLoading,
    error: formError,
  } = useQuery<FormDetail>({
    queryKey: ['form', formId],
    queryFn: () => api.getForm(formId),
    enabled: !!formId,
  });

  const questions = form?.questions || [];
  const selectedQuestion =
    questions.find((q) => q.id === selectedQuestionId) || questions[0] || null;

  // 2. Fetch Form Responses
  const {
    data: responses,
    isLoading: isResponsesLoading,
    refetch: refetchResponses,
  } = useQuery<SubmittedResponseItem[]>({
    queryKey: ['responses', formId],
    queryFn: () => api.getResponses(formId),
    enabled: !!formId,
  });

  // 3. Search Responses Query
  const {
    data: searchResults,
    isLoading: isSearchLoading,
    refetch: triggerSearch,
  } = useQuery<AnswerDocument[]>({
    queryKey: ['responses-search', formId, searchQuery],
    queryFn: () => api.searchResponses(formId, searchQuery),
    enabled: false,
  });

  const [addError, setAddError] = useState<string | null>(null);

  // 4. Mutations
  const addQuestionMutation = useMutation({
    mutationFn: (newQ: { type: QuestionType; label: string; required: boolean; options?: string[] }) =>
      api.addQuestion(formId, newQ),
    onSuccess: (created) => {
      queryClient.setQueryData(['form', formId], (old: FormDetail | undefined) => {
        if (!old) return old;
        const exists = old.questions.some((q) => q.id === created.id);
        if (exists) return old;
        return {
          ...old,
          questions: [...old.questions, created],
        };
      });
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
      setSelectedQuestionId(created.id);
      setAddError(null);
    },
    onError: (err: unknown) => {
      setAddError(
        err instanceof Error ? err.message : 'Failed to add question. Please try again.'
      );
    },
  });

  const updateQuestionMutation = useMutation({
    mutationFn: ({ qId, q }: { qId: number; q: { label: string; required: boolean; options?: string[] } }) =>
      api.updateQuestion(formId, qId, q),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: (qId: number) => api.deleteQuestion(formId, qId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
      setSelectedQuestionId(null);
    },
  });

  const reorderQuestionsMutation = useMutation({
    mutationFn: (orderedQuestionIds: number[]) =>
      api.reorderQuestions(formId, orderedQuestionIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
    },
  });

  const setLogicMutation = useMutation({
    mutationFn: ({ qId, logic }: { qId: number; logic: LogicNode | null }) =>
      api.setQuestionLogic(formId, qId, logic),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
    },
  });

  const [confirmDeleteForm, setConfirmDeleteForm] = useState(false);
  const navigate = useNavigate();

  const publishMutation = useMutation({
    mutationFn: () => api.publishForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  // 5. Duplicates & spam check state
  const [decisions, setDecisions] = useState<AgentDecision[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [agentMsg, setAgentMsg] = useState<string | null>(null);

  // Show suggestions saved by an earlier check as soon as the page opens, so the
  // review tab isn't empty until "Check responses" is clicked again.
  useEffect(() => {
    let cancelled = false;
    api
      .getPendingDecisions(formId)
      .then((saved) => {
        // Never overwrite results from a check the user started meanwhile.
        if (!cancelled) setDecisions((prev) => (prev.length > 0 ? prev : saved));
      })
      .catch(() => {
        /* Not critical: "Check responses" still works. */
      });
    return () => {
      cancelled = true;
    };
  }, [formId]);

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setAgentMsg(null);
    try {
      const results = await api.analyzeForm(formId);
      setDecisions(results);
      if (results.length === 0) {
        setAgentMsg('All clear: no duplicates or spam found.');
      }
    } catch (err: unknown) {
      setAgentMsg(
        err instanceof Error ? err.message : 'The check could not run. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const submitFeedback = async (decisionId: number, accepted: boolean) => {
    try {
      await api.feedbackDecision(formId, decisionId, accepted);
      setDecisions((prev) =>
        prev.map((d) =>
          d.id === decisionId ? { ...d, status: accepted ? 'ACCEPTED' : 'REJECTED' } : d
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (!form) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const newOrder = [...questions];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);
    reorderQuestionsMutation.mutate(newOrder.map((q) => q.id));
  };

  const handleAddQuestion = (type: QuestionType = newQuestionType) => {
    setAddError(null);
    addQuestionMutation.mutate({
      type,
      label: `Untitled question ${questions.length + 1}`,
      required: false,
      ...(isChoiceType(type) ? { options: DEFAULT_OPTIONS } : {}),
    });
  };

  const handleCopyPublicLink = async () => {
    if (!form) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/f/${form.id}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const pendingDecisions = decisions.filter((d) => d.status === 'PENDING');
  const reviewedDecisions = decisions.filter((d) => d.status !== 'PENDING');
  const previewColumns = questions.slice(0, 3);

  if (isFormLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <PageTopBar title="Loading form..." />
        <div className="flex-1 flex items-center justify-center p-12 text-[14px] text-[#52525B]">
          <div className="flex items-center gap-2.5">
            <Loader2 size={18} className="animate-spin text-[#CC4A33]" />
            <span>Loading form...</span>
          </div>
        </div>
      </div>
    );
  }

  if (formError || !form) {
    return (
      <div className="flex-1 flex flex-col">
        <PageTopBar title="Form not found" />
        <div className="p-6 max-w-lg mx-auto w-full mt-8">
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-6 text-center space-y-3">
            <AlertCircle size={24} className="mx-auto text-[#991B1B]" />
            <h2 className="text-[16px] font-semibold text-[#18181B]">Failed to load form</h2>
            <p className="text-[13px] text-[#52525B]">
              {(formError as Error)?.message || 'This form could not be found.'}
            </p>
            <div className="pt-1">
              <Link to="/dashboard">
                <Button variant="secondary" size="sm">
                  Back to My forms
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#E4E4E7] px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            aria-label="Back to My forms"
            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#18181B] truncate">
              {form.title}
            </h1>
            <Badge dot variant={form.status === 'PUBLISHED' ? 'teal' : 'neutral'}>
              {form.status === 'PUBLISHED' ? 'Published' : 'Draft'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={handleCopyPublicLink}>
            {copiedLink ? <Check size={14} className="text-[#CC4A33]" /> : <Copy size={14} />}
            <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
          </Button>

          <Link
            to={`/f/${form.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center h-8 px-3 text-[13px] font-medium gap-1.5 rounded-[6px] bg-white hover:bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors whitespace-nowrap"
          >
            <ExternalLink size={14} />
            <span>View public form</span>
          </Link>

          {form.status === 'DRAFT' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending}
            >
              {publishMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileCheck2 size={14} />
              )}
              <span>Publish</span>
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDeleteForm(true)}
            aria-label="Delete form"
            title="Delete form"
          >
            <Trash2 size={14} className="text-[#991B1B]" />
          </Button>
        </div>
      </header>

      {confirmDeleteForm && (
        <DeleteFormDialog
          form={{ id: form.id, title: form.title }}
          responseCount={responses?.length}
          onClose={() => setConfirmDeleteForm(false)}
          onDeleted={() => navigate('/dashboard', { replace: true })}
        />
      )}

      {/* Tabs Bar */}
      <div className="bg-white border-b border-[#E4E4E7] px-6">
        <Tabs
          className="border-b-0"
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'builder', label: 'Questions', count: questions.length },
            { id: 'responses', label: 'Responses', count: responses?.length ?? 0 },
            {
              id: 'agent',
              label: 'Duplicates & spam',
              count: pendingDecisions.length > 0 ? pendingDecisions.length : undefined,
            },
          ]}
        />
      </div>

      {/* TAB 1: QUESTIONS */}
      {activeTab === 'builder' && (
        <div className="flex-1 p-6 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Left: Question list */}
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E4E7] space-y-2.5">
              <span className="block text-[13px] font-semibold text-[#18181B]">
                Questions ({questions.length})
              </span>
              <div className="flex items-center gap-1.5">
                <label htmlFor="new-question-type" className="sr-only">
                  New question type
                </label>
                <select
                  id="new-question-type"
                  value={newQuestionType}
                  onChange={(e) => setNewQuestionType(e.target.value as QuestionType)}
                  className="h-8 flex-1 min-w-0 px-2 bg-white border border-[#E4E4E7] rounded-[6px] text-[13px] text-[#18181B]"
                >
                  {ADDABLE_QUESTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {QUESTION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleAddQuestion(newQuestionType)}
                  disabled={addQuestionMutation.isPending}
                >
                  {addQuestionMutation.isPending ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Plus size={13} />
                  )}
                  <span>Add</span>
                </Button>
              </div>
            </div>

            {addError && (
              <div className="m-3 p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] text-[12px] text-[#991B1B] flex items-center justify-between gap-2">
                <span>{addError}</span>
                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setAddError(null)}
                  className="p-0.5 rounded hover:bg-[#FEE2E2]"
                >
                  <X size={12} />
                </button>
              </div>
            )}

            <div className="p-2 space-y-1 max-h-[calc(100vh-260px)] overflow-y-auto">
              {questions.length === 0 ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-[13px] text-[#52525B]">
                    No questions yet. Add your first question to start building.
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {ADDABLE_QUESTION_TYPES.map((t, i) => (
                      <Button
                        key={t}
                        variant={i === 0 ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => handleAddQuestion(t)}
                        disabled={addQuestionMutation.isPending}
                      >
                        {i === 0 && <Plus size={13} />}
                        <span>{QUESTION_TYPE_LABELS[t]}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                questions.map((q, idx) => {
                  const isSelected = selectedQuestion?.id === q.id;
                  const hasLogic = !!q.logicJson;

                  return (
                    <div
                      key={q.id}
                      className={`group rounded-[6px] border transition-colors flex items-center justify-between gap-2 px-2.5 py-2 ${
                        isSelected
                          ? 'bg-[#FDF0EC]/60 border-[#F3BFB2]'
                          : 'bg-white border-transparent hover:bg-[#FAFAF9] hover:border-[#E4E4E7]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQuestionId(q.id)}
                        className="flex items-start gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="text-[12px] font-medium text-[#71717A] tabular-nums pt-0.5 w-4 shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-[#18181B] truncate">
                            {q.label}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-[#52525B]">
                            <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                            {q.required && (
                              <span className="text-[#991B1B] font-medium">Required</span>
                            )}
                            {hasLogic && (
                              <span className="text-[#CC4A33] font-medium">Rule</span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderQuestionsMutation.isPending}
                          onClick={() => moveQuestion(idx, 'up')}
                          aria-label={`Move question ${idx + 1} up`}
                          className="p-1 rounded-[4px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === questions.length - 1 || reorderQuestionsMutation.isPending
                          }
                          onClick={() => moveQuestion(idx, 'down')}
                          aria-label={`Move question ${idx + 1} down`}
                          className="p-1 rounded-[4px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronDown size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Selected question editor */}
          <div>
            {selectedQuestion ? (
              <QuestionEditorCard
                key={selectedQuestion.id}
                question={selectedQuestion}
                allQuestions={questions}
                isSavingQuestion={updateQuestionMutation.isPending}
                saveError={
                  updateQuestionMutation.error instanceof Error ? updateQuestionMutation.error.message : null
                }
                isSavingLogic={setLogicMutation.isPending}
                onUpdate={(updated) =>
                  updateQuestionMutation.mutate({ qId: selectedQuestion.id, q: updated })
                }
                onDelete={() => deleteQuestionMutation.mutate(selectedQuestion.id)}
                onSaveLogic={(logic) =>
                  setLogicMutation.mutate({ qId: selectedQuestion.id, logic })
                }
              />
            ) : (
              <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-12 text-center text-[14px] text-[#52525B]">
                Select a question on the left or add a new one to edit its label and rules.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RESPONSES */}
      {activeTab === 'responses' && (
        <div className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  triggerSearch();
                }
              }}
              className="flex items-center gap-2 flex-1 max-w-xl"
            >
              <div className="relative flex-1">
                <label htmlFor="responses-search" className="sr-only">
                  Search responses
                </label>
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none"
                />
                <input
                  id="responses-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inside answers..."
                  className="w-full h-9 pl-9 pr-3 bg-white border border-[#E4E4E7] rounded-[6px] text-[14px] text-[#18181B] placeholder-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:border-[#CC4A33] transition-colors"
                />
              </div>
              <Button type="submit" variant="primary" size="md" disabled={isSearchLoading}>
                {isSearchLoading ? 'Searching...' : 'Search'}
              </Button>
              {searchResults && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setSearchQuery('');
                    queryClient.removeQueries({ queryKey: ['responses-search', formId] });
                  }}
                >
                  Clear
                </Button>
              )}
            </form>

            <Button variant="secondary" size="md" onClick={() => refetchResponses()}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </Button>
          </div>

          {/* Search Matches */}
          {searchResults && (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#FAFAF9] flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#18181B]">
                  Search matches ({searchResults.length})
                </span>
                <span className="text-[#52525B]">Query: "{searchQuery}"</span>
              </div>
              {searchResults.length === 0 ? (
                <div className="p-6 text-[13px] text-[#52525B]">
                  No answers matched "{searchQuery}".
                </div>
              ) : (
                <div className="divide-y divide-[#E4E4E7]">
                  {searchResults.map((match) => (
                    <div key={match.id} className="px-4 py-3 space-y-1">
                      <div className="text-[12px] font-medium text-[#52525B]">
                        {match.questionLabel}
                      </div>
                      <div className="text-[14px] text-[#18181B]">{match.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Responses Table */}
          {isResponsesLoading ? (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-12 text-center text-[14px] text-[#52525B] space-y-2">
              <Loader2 size={20} className="animate-spin text-[#CC4A33] mx-auto" />
              <div>Loading responses...</div>
            </div>
          ) : !responses || responses.length === 0 ? (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-12 text-center space-y-2">
              <div className="text-[15px] font-medium text-[#18181B]">No responses yet</div>
              <p className="text-[13px] text-[#52525B]">
                Share your public link to start collecting answers.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <tr>
                  {previewColumns.length > 0 ? (
                    previewColumns.map((q) => (
                      <TableHead key={q.id} className="max-w-[220px] truncate">
                        {q.label}
                      </TableHead>
                    ))
                  ) : (
                    <TableHead>Submission</TableHead>
                  )}
                  <TableHead className="text-right">Submitted</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {responses.map((resp, idx) => (
                  <TableRow
                    key={resp.id || idx}
                    clickable
                    onClick={() => setSelectedResponse(resp)}
                  >
                    {previewColumns.length > 0 ? (
                      previewColumns.map((q) => {
                        const val = resp.answers[q.id];
                        return (
                          <TableCell key={q.id} className="max-w-[220px] truncate">
                            {val !== undefined && val !== '' ? (
                              formatAnswer(String(val))
                            ) : (
                              <span className="text-[#71717A]">—</span>
                            )}
                          </TableCell>
                        );
                      })
                    ) : (
                      <TableCell>Response #{resp.id}</TableCell>
                    )}
                    <TableCell className="text-right text-[13px] text-[#52525B] whitespace-nowrap">
                      {formatDateTime(resp.submittedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Right-hand SidePanel for full response */}
          <SidePanel
            open={!!selectedResponse}
            onClose={() => setSelectedResponse(null)}
            title={selectedResponse ? `Response #${selectedResponse.id}` : 'Response'}
            subtitle={
              selectedResponse
                ? `Submitted ${formatDateTime(selectedResponse.submittedAt)}`
                : undefined
            }
          >
            {selectedResponse && (
              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const val = selectedResponse.answers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="pb-4 border-b border-[#E4E4E7] last:border-b-0 space-y-1"
                    >
                      <div className="text-[12px] font-medium text-[#52525B]">
                        {idx + 1}. {q.label}
                      </div>
                      <div className="text-[14px] text-[#18181B] whitespace-pre-wrap">
                        {val !== undefined && val !== '' ? (
                          String(val)
                        ) : (
                          <span className="text-[#71717A] italic">No answer</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SidePanel>
        </div>
      )}

      {/* TAB 3: DUPLICATES & SPAM */}
      {activeTab === 'agent' && (
        <div className="flex-1 p-6 max-w-5xl w-full mx-auto space-y-6">
          {/* Top Check Bar */}
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-[#18181B]">
                Duplicates & spam
              </h2>
              <p className="text-[13px] text-[#52525B]">
                Checks every response for repeated answers and spam. Runs on your own server with no outside AI service.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={runAnalysis}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <ShieldAlert size={14} />
                  <span>Check responses</span>
                </>
              )}
            </Button>
          </div>

          {agentMsg && (
            <div className="p-3.5 bg-white border border-[#E4E4E7] rounded-[8px] text-[13px] text-[#18181B]">
              {agentMsg}
            </div>
          )}

          {/* Review Queue */}
          {decisions.length === 0 ? (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-12 text-center space-y-2">
              <div className="text-[15px] font-medium text-[#18181B]">Nothing to review yet</div>
              <p className="text-[13px] text-[#52525B]">
                Click "Check responses" above to scan for possible duplicates and spam.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Pending Flags */}
              {pendingDecisions.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#18181B]">
                      Waiting for your review ({pendingDecisions.length})
                    </span>
                    <span className="text-[12px] text-[#52525B]">
                      Your choices train the checker for future runs
                    </span>
                  </div>

                  {pendingDecisions.map((dec) => {
                    const isDuplicate = dec.actionType === 'SUGGEST_MERGE';
                    const confidence = confidenceLabel(dec.confidence || 0);
                    const firstTarget = dec.targets?.[0] ?? '';
                    const secondTarget = dec.targets?.[1] ?? '';
                    const sharedWords = isDuplicate
                      ? getSharedWords(firstTarget, secondTarget)
                      : new Set<string>();

                    return (
                      <div
                        key={dec.id}
                        className="bg-white border border-[#E4E4E7] rounded-[8px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7]">
                          <div className="flex items-center gap-3">
                            <Badge variant={isDuplicate ? 'amber' : 'red'}>
                              {isDuplicate ? 'Possible duplicate' : 'Looks like spam'}
                            </Badge>
                            <span
                              className="text-[12px] text-[#52525B] underline decoration-dotted underline-offset-2 cursor-help"
                              title={`Score ${Math.round((dec.confidence || 0) * 100)}%. It goes down when you dismiss this kind of flag and up when you confirm it.`}
                            >
                              Confidence: <strong className="text-[#18181B]">{confidence}</strong>
                            </span>
                          </div>
                          <span className="text-[12px] text-[#52525B]">
                            Waiting for your review
                          </span>
                        </div>

                        {isDuplicate ? (
                          <div className="space-y-2">
                            <div className="text-[12px] text-[#52525B]">
                              {Math.round(dec.rawScore * 100)}% alike in wording — matching words highlighted
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="p-3.5 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] space-y-1">
                                <div className="text-[11px] font-medium uppercase tracking-wider text-[#52525B]">
                                  Answer 1
                                </div>
                                <div className="text-[14px] text-[#18181B] leading-relaxed whitespace-pre-wrap">
                                  {renderHighlightedAnswer(firstTarget, sharedWords)}
                                </div>
                              </div>

                              <div className="p-3.5 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] space-y-1">
                                <div className="text-[11px] font-medium uppercase tracking-wider text-[#52525B]">
                                  Answer 2
                                </div>
                                <div className="text-[14px] text-[#18181B] leading-relaxed whitespace-pre-wrap">
                                  {renderHighlightedAnswer(secondTarget, sharedWords)}
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-[13px] text-[#52525B]">
                              This answer reads like spam or junk:
                            </p>
                            <div className="p-3.5 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] text-[14px] text-[#18181B] whitespace-pre-wrap">
                              {firstTarget}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => submitFeedback(dec.id, false)}
                          >
                            <X size={14} />
                            <span>{isDuplicate ? 'Not a duplicate' : 'Not spam'}</span>
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => submitFeedback(dec.id, true)}
                          >
                            <Check size={14} />
                            <span>{isDuplicate ? 'Yes, duplicate' : 'Yes, spam'}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Collapsed Reviewed Flags */}
              {reviewedDecisions.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-[12px] font-medium text-[#52525B]">
                    Reviewed ({reviewedDecisions.length})
                  </div>
                  <div className="bg-white border border-[#E4E4E7] rounded-[8px] divide-y divide-[#E4E4E7]">
                    {reviewedDecisions.map((dec) => {
                      const isDuplicate = dec.actionType === 'SUGGEST_MERGE';
                      const isConfirmed = dec.status === 'ACCEPTED';
                      const snippet = dec.targets?.[0] ?? '';

                      return (
                        <div
                          key={dec.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-4 text-[13px]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Badge variant={isConfirmed ? 'green' : 'grey'}>
                              {isConfirmed ? 'Confirmed' : 'Dismissed'}
                            </Badge>
                            <span className="text-[#52525B] shrink-0">
                              {isDuplicate ? 'Possible duplicate' : 'Looks like spam'}
                            </span>
                            <span className="text-[#18181B] truncate">
                              "{snippet}"
                            </span>
                          </div>
                          <span className="text-[12px] text-[#52525B] shrink-0">
                            Confidence: {confidenceLabel(dec.confidence || 0)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------
// QUESTION EDITOR & RECURSIVE CONDITIONAL LOGIC BUILDER
// ---------------------------------------------------------

interface QuestionEditorCardProps {
  question: Question;
  allQuestions: Question[];
  isSavingQuestion: boolean;
  saveError: string | null;
  isSavingLogic: boolean;
  onUpdate: (data: { label: string; required: boolean; options?: string[] }) => void;
  onDelete: () => void;
  onSaveLogic: (logic: LogicNode | null) => void;
}

function createDefaultRule(otherQuestions: Question[]): LogicRule {
  const first = otherQuestions[0];
  return {
    type: 'RULE',
    questionId: first?.id ?? 0,
    operator: 'EQUALS',
    expectedValue: first && isChoiceType(first.type) ? (first.options[0] ?? '') : '',
  };
}

const LogicGroupEditor: React.FC<{
  node: LogicNode;
  otherQuestions: Question[];
  onChange: (next: LogicNode) => void;
  onRemove?: () => void;
  depth?: number;
}> = ({ node, otherQuestions, onChange, onRemove, depth = 0 }) => {
  if (node.type === 'RULE') {
    const isNumeric = node.operator === 'GREATER_THAN' || node.operator === 'LESS_THAN';
    const source = otherQuestions.find((q) => q.id === node.questionId);
    const choice = !!source && isChoiceType(source.type);
    return (
      <div className="p-3 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Select
            label="Question"
            value={node.questionId}
            onChange={(e) => {
              const nextId = Number(e.target.value);
              const next = otherQuestions.find((q) => q.id === nextId);
              // A choice question is matched against one of its options with "is".
              onChange(
                next && isChoiceType(next.type)
                  ? { ...node, questionId: nextId, operator: 'EQUALS', expectedValue: next.options[0] ?? '' }
                  : { ...node, questionId: nextId }
              );
            }}
          >
            {otherQuestions.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </Select>

          <Select
            label="Condition"
            value={node.operator}
            onChange={(e) =>
              onChange({ ...node, operator: e.target.value as LogicRule['operator'] })
            }
          >
            {choice ? (
              <option value="EQUALS">{source?.type === 'CHECKBOXES' ? 'includes' : 'is'}</option>
            ) : (
              (Object.keys(OPERATOR_LABELS) as LogicRule['operator'][]).map((op) => (
                <option key={op} value={op}>
                  {OPERATOR_LABELS[op]}
                </option>
              ))
            )}
          </Select>

          {choice ? (
            <Select
              label="Option"
              value={node.expectedValue}
              onChange={(e) => onChange({ ...node, operator: 'EQUALS', expectedValue: e.target.value })}
            >
              {!source.options.includes(node.expectedValue) && (
                <option value={node.expectedValue}>{node.expectedValue || 'Pick an option'}</option>
              )}
              {source.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              label="Value"
              type={isNumeric ? 'number' : 'text'}
              value={node.expectedValue}
              onChange={(e) => onChange({ ...node, expectedValue: e.target.value })}
              placeholder={isNumeric ? 'e.g. 60' : 'e.g. Yes'}
            />
          )}
        </div>

        {onRemove && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onRemove}
              className="text-[12px] text-[#991B1B] hover:underline cursor-pointer"
            >
              Remove rule
            </button>
          </div>
        )}
      </div>
    );
  }

  const updateChild = (idx: number, nextChild: LogicNode) => {
    const children = [...node.children];
    children[idx] = nextChild;
    onChange({ ...node, children });
  };

  const removeChild = (idx: number) => {
    if (node.children.length <= 1) return;
    onChange({
      ...node,
      children: node.children.filter((_, i) => i !== idx),
    });
  };

  return (
    <div
      className={`p-3.5 rounded-[6px] border border-[#E4E4E7] space-y-3 ${
        depth > 0 ? 'bg-white' : 'bg-[#FAFAF9]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-[#52525B]">Match</span>
          <select
            aria-label="Group combinator"
            value={node.combinator}
            onChange={(e) =>
              onChange({ ...node, combinator: e.target.value as 'ALL' | 'ANY' })
            }
            className="h-8 px-2.5 bg-white border border-[#E4E4E7] rounded-[6px] text-[13px] font-medium text-[#18181B]"
          >
            <option value="ALL">All of these</option>
            <option value="ANY">Any of these</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              onChange({
                ...node,
                children: [...node.children, createDefaultRule(otherQuestions)],
              })
            }
          >
            <Plus size={12} />
            <span>Add rule</span>
          </Button>
          {depth < 2 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onChange({
                  ...node,
                  children: [
                    ...node.children,
                    {
                      type: 'GROUP',
                      combinator: 'ALL',
                      children: [createDefaultRule(otherQuestions)],
                    } satisfies LogicGroup,
                  ],
                })
              }
            >
              <Plus size={12} />
              <span>Add group</span>
            </Button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="text-[12px] text-[#991B1B] hover:underline cursor-pointer"
            >
              Remove group
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5 pl-3 border-l-2 border-[#E4E4E7]">
        {node.children.map((child, idx) => (
          <LogicGroupEditor
            key={idx}
            node={child}
            otherQuestions={otherQuestions}
            depth={depth + 1}
            onChange={(nextChild) => updateChild(idx, nextChild)}
            onRemove={node.children.length > 1 ? () => removeChild(idx) : undefined}
          />
        ))}
      </div>
    </div>
  );
};

/** Same rules as the backend (QuestionOptions.clean), so problems show before saving. */
function checkOptions(options: string[]): string | null {
  const trimmed = options.map((o) => o.trim());
  if (trimmed.some((o) => o === '')) return 'Options can\'t be empty.';
  if (trimmed.length < 2) return 'Add at least 2 options.';
  if (trimmed.length > 50) return 'A question can have at most 50 options.';
  if (trimmed.some((o) => o.length > 200)) return 'Options can be at most 200 characters.';
  const seen = new Set<string>();
  for (const o of trimmed) {
    const key = o.toLowerCase();
    if (seen.has(key)) return `"${o}" is listed twice.`;
    seen.add(key);
  }
  return null;
}

const OptionsEditor: React.FC<{
  type: QuestionType;
  options: string[];
  onChange: (next: string[]) => void;
  problem: string | null;
}> = ({ type, options, onChange, problem }) => {
  const marker =
    type === 'CHECKBOXES' ? (
      <span className="w-3.5 h-3.5 rounded-[3px] border-[1.5px] border-[#A1A1AA] shrink-0" aria-hidden="true" />
    ) : type === 'MULTIPLE_CHOICE' ? (
      <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-[#A1A1AA] shrink-0" aria-hidden="true" />
    ) : null;

  const set = (i: number, value: string) => onChange(options.map((o, j) => (j === i ? value : o)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= options.length) return;
    const next = [...options];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-medium text-[#18181B] mb-1.5">Options</legend>
      {options.map((o, i) => (
        <div key={i} className="flex items-center gap-2">
          {marker ?? <span className="w-5 text-[12px] text-[#71717A] tabular-nums shrink-0">{i + 1}.</span>}
          <input
            value={o}
            onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onChange([...options.slice(0, i + 1), '', ...options.slice(i + 1)]);
              }
            }}
            aria-label={`Option ${i + 1}`}
            maxLength={200}
            className="h-9 flex-1 min-w-0 px-3 bg-white border border-[#E4E4E7] rounded-[6px] text-[13px] text-[#18181B] focus:border-[#CC4A33]"
          />
          <button
            type="button"
            onClick={() => move(i, -1)}
            disabled={i === 0}
            aria-label={`Move option ${i + 1} up`}
            className="p-1.5 rounded text-[#52525B] hover:bg-[#F4F4F5] disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <ArrowUp size={13} />
          </button>
          <button
            type="button"
            onClick={() => move(i, 1)}
            disabled={i === options.length - 1}
            aria-label={`Move option ${i + 1} down`}
            className="p-1.5 rounded text-[#52525B] hover:bg-[#F4F4F5] disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <ArrowDown size={13} />
          </button>
          <button
            type="button"
            onClick={() => onChange(options.filter((_, j) => j !== i))}
            disabled={options.length <= 2}
            aria-label={`Remove option ${i + 1}`}
            title={options.length <= 2 ? 'A choice question needs at least 2 options' : 'Remove option'}
            className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <X size={13} />
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <button
          type="button"
          onClick={() => onChange([...options, `Option ${options.length + 1}`])}
          disabled={options.length >= 50}
          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#CC4A33] hover:underline cursor-pointer disabled:opacity-40"
        >
          <Plus size={13} /> Add option
        </button>
        {problem && <span className="text-[12px] text-[#991B1B]">{problem}</span>}
      </div>
    </fieldset>
  );
};

const QuestionEditorCard: React.FC<QuestionEditorCardProps> = ({
  question,
  allQuestions,
  isSavingQuestion,
  saveError,
  isSavingLogic,
  onUpdate,
  onDelete,
  onSaveLogic,
}) => {
  const [label, setLabel] = useState(question.label);
  const [required, setRequired] = useState(question.required);
  const hasOptions = isChoiceType(question.type);
  const [options, setOptions] = useState<string[]>(
    question.options?.length ? question.options : DEFAULT_OPTIONS
  );
  const optionsProblem = hasOptions ? checkOptions(options) : null;
  const [confirmDelete, setConfirmDelete] = useState(false);

  const otherQuestions = allQuestions.filter((q) => q.id !== question.id);
  const questionMap = useMemo(
    () => new Map(allQuestions.map((q) => [q.id, q])),
    [allQuestions]
  );

  const [draftLogic, setDraftLogic] = useState<LogicNode | null>(question.logicJson);
  const [isEditingLogic, setIsEditingLogic] = useState<boolean>(false);
  const [showDiagram, setShowDiagram] = useState<boolean>(false);

  const logicMode: 'NONE' | 'RULE' | 'GROUP' = !draftLogic ? 'NONE' : draftLogic.type;

  const setMode = (mode: 'NONE' | 'RULE' | 'GROUP') => {
    if (mode === 'NONE') {
      setDraftLogic(null);
      return;
    }
    if (mode === 'RULE') {
      if (draftLogic?.type === 'RULE') return;
      if (draftLogic?.type === 'GROUP' && draftLogic.children[0]?.type === 'RULE') {
        setDraftLogic(draftLogic.children[0]);
      } else {
        setDraftLogic(createDefaultRule(otherQuestions));
      }
      return;
    }
    if (mode === 'GROUP') {
      if (draftLogic?.type === 'GROUP') return;
      const firstChild =
        draftLogic?.type === 'RULE' ? draftLogic : createDefaultRule(otherQuestions);
      setDraftLogic({
        type: 'GROUP',
        combinator: 'ALL',
        children: [firstChild],
      });
    }
  };

  const handleSaveProperties = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || optionsProblem) return;
    onUpdate({
      label: label.trim(),
      required,
      ...(hasOptions ? { options: options.map((o) => o.trim()) } : {}),
    });
  };

  const handleSaveLogicTree = () => {
    onSaveLogic(draftLogic);
    setIsEditingLogic(false);
  };

  return (
    <div className="space-y-5">
      {/* Question Properties */}
      <div className="bg-white border border-[#E4E4E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold text-[#18181B]">Question settings</h2>
            <Badge variant="neutral">{QUESTION_TYPE_LABELS[question.type]}</Badge>
          </div>

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[#52525B]">Delete this question?</span>
              <Button variant="danger" size="sm" onClick={onDelete}>
                Confirm delete
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete question"
            >
              <Trash2 size={14} className="text-[#991B1B]" />
              <span className="text-[#991B1B]">Delete</span>
            </Button>
          )}
        </div>

        <form onSubmit={handleSaveProperties} className="space-y-4">
          <Input
            label="Question label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
          />

          {hasOptions && (
            <OptionsEditor type={question.type} options={options} onChange={setOptions} problem={optionsProblem} />
          )}

          {saveError && (
            <p className="text-[12.5px] text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] px-3 py-2">
              {saveError}
            </p>
          )}

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Switch
              checked={required}
              onCheckedChange={setRequired}
              label="Required question"
              description="Respondents must answer before submitting."
            />

            <Button type="submit" variant="primary" size="md" disabled={isSavingQuestion || !!optionsProblem}>
              {isSavingQuestion && <Loader2 size={14} className="animate-spin" />}
              <span>{isSavingQuestion ? 'Saving...' : 'Save question'}</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Conditional Visibility Rule */}
      <div className="bg-white border border-[#E4E4E7] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#18181B]">
              Conditional visibility
            </h2>
            <p className="text-[12px] text-[#52525B] mt-0.5">
              Choose when this question appears to respondents.
            </p>
          </div>

          {otherQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => setIsEditingLogic((v) => !v)}
              className="text-[13px] font-medium text-[#CC4A33] hover:text-[#B23D27] hover:underline cursor-pointer shrink-0"
            >
              {isEditingLogic ? 'Done' : 'Edit'}
            </button>
          )}
        </div>

        {/* Readable Rule Summary */}
        <div className="p-3.5 bg-[#FAFAF9] border border-[#E4E4E7] rounded-[6px] text-[13px] text-[#18181B]">
          {!question.logicJson ? (
            <span className="text-[#52525B]">Always show this question.</span>
          ) : (
            <div>
              <span className="text-[#52525B]">Show this question if </span>
              <RuleSentenceNode
                node={question.logicJson}
                questionMap={questionMap}
              />
            </div>
          )}
        </div>

        {otherQuestions.length === 0 && (
          <p className="text-[12px] text-[#52525B]">
            Add at least one other question to create a visibility rule.
          </p>
        )}

        {/* Rule Editor */}
        {isEditingLogic && otherQuestions.length > 0 && (
          <div className="pt-2 space-y-4 border-t border-[#E4E4E7]">
            <div
              role="group"
              aria-label="Rule mode"
              className="inline-flex items-center bg-[#F4F4F5] p-0.5 rounded-[6px] border border-[#E4E4E7]"
            >
              {(
                [
                  { id: 'NONE', label: 'Always show' },
                  { id: 'RULE', label: 'Single rule' },
                  { id: 'GROUP', label: 'Group (all / any)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`px-3 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer ${
                    logicMode === opt.id
                      ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {draftLogic && (
              <LogicGroupEditor
                node={draftLogic}
                otherQuestions={otherQuestions}
                onChange={(next) => setDraftLogic(next)}
              />
            )}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDraftLogic(question.logicJson);
                  setIsEditingLogic(false);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSaveLogicTree}
                disabled={isSavingLogic}
              >
                {isSavingLogic && <Loader2 size={13} className="animate-spin" />}
                <span>{isSavingLogic ? 'Saving...' : 'Save rule'}</span>
              </Button>
            </div>
          </div>
        )}

        {/* Collapsible View as diagram */}
        <div className="pt-2 border-t border-[#E4E4E7]">
          <button
            type="button"
            aria-expanded={showDiagram}
            onClick={() => setShowDiagram((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B] cursor-pointer"
          >
            {showDiagram ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span>View as diagram</span>
          </button>

          {showDiagram && (
            <div className="mt-3">
              <LogicDiagram
                questions={allQuestions}
                selectedQuestionId={question.id}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FormBuilderPage;
