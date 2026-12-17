import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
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
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Search,
  Cpu,
  Check,
  X,
  ExternalLink,
  Code,
  GitBranch,
  Layers,
  FileCheck2,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';

/** Plain-language status for a flag. */
const STATUS_LABEL: Record<AgentDecision['status'], string> = {
  PENDING: 'Waiting for your review',
  ACCEPTED: 'Confirmed',
  REJECTED: 'Dismissed',
};

/** The checker's score after reviewer feedback, as a word instead of a bare percentage. */
function confidenceLabel(score: number): 'High' | 'Medium' | 'Low' {
  if (score >= 0.7) return 'High';
  if (score >= 0.4) return 'Medium';
  return 'Low';
}

export const FormBuilderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'builder' | 'responses' | 'agent'>('builder');
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);

  // Search input state for Responses tab
  const [searchQuery, setSearchQuery] = useState('');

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

  // Auto-select first question if none selected
  const questions = form?.questions || [];
  const selectedQuestion = questions.find((q) => q.id === selectedQuestionId) || questions[0] || null;

  // 2. Fetch Form Responses
  const {
    data: responses,
    isLoading: isResponsesLoading,
    refetch: refetchResponses,
  } = useQuery<SubmittedResponseItem[]>({
    queryKey: ['responses', formId],
    queryFn: () => api.getResponses(formId),
    // Load on page open, not only on the Responses tab, so the tab label shows the real count.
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

  // Error state for question addition
  const [addError, setAddError] = useState<string | null>(null);

  // 4. Mutations
  const addQuestionMutation = useMutation({
    mutationFn: (newQ: { type: QuestionType; label: string; required: boolean }) =>
      api.addQuestion(formId, newQ),
    onSuccess: (created) => {
      // Optimistically update query data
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
      const msg = err instanceof Error ? err.message : 'Failed to add question. Please try again.';
      setAddError(msg);
    },
  });

  const updateQuestionMutation = useMutation({
    mutationFn: ({ qId, q }: { qId: number; q: { label: string; required: boolean } }) =>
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

  const publishMutation = useMutation({
    mutationFn: () => api.publishForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form', formId] });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  // 5. AI Agent Analysis & Feedback
  const [decisions, setDecisions] = useState<AgentDecision[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [agentMsg, setAgentMsg] = useState<string | null>(null);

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
      setAgentMsg(err instanceof Error ? err.message : 'The check could not run. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const submitFeedback = async (decisionId: number, accepted: boolean) => {
    try {
      await api.feedbackDecision(formId, decisionId, accepted);
      setDecisions((prev) =>
        prev.map((d) => (d.id === decisionId ? { ...d, status: accepted ? 'ACCEPTED' : 'REJECTED' } : d))
      );
    } catch (err) {
      console.error(err);
    }
  };

  // Reorder handlers
  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (!form) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const newOrder = [...questions];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);

    const orderedIds = newOrder.map((q) => q.id);
    reorderQuestionsMutation.mutate(orderedIds);
  };

  const handleAddQuestion = (type: QuestionType = 'TEXT') => {
    setAddError(null);
    addQuestionMutation.mutate({
      type,
      label: `Untitled Question ${questions.length + 1}`,
      required: false,
    });
  };

  if (isFormLoading) {
    return (
      <div className="relative min-h-[calc(100vh-80px)] bg-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center text-xs text-neutral-400 space-y-3 overflow-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src="/colorful-bg.jpg"
            alt="Atmospheric Background"
            className="w-full h-full object-cover opacity-40 scale-105"
          />
          <div className="absolute inset-0 bg-neutral-950/65 backdrop-blur-[2px]" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-white" />
          <span className="text-sm font-medium text-white">Loading schema #{formId}...</span>
        </div>
      </div>
    );
  }

  if (formError || !form) {
    return (
      <div className="relative min-h-[calc(100vh-80px)] bg-[#0A0A0A] flex items-center justify-center p-6 overflow-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src="/colorful-bg.jpg"
            alt="Atmospheric Background"
            className="w-full h-full object-cover opacity-40 scale-105"
          />
          <div className="absolute inset-0 bg-neutral-950/65 backdrop-blur-[2px]" />
        </div>
        <div className="relative z-10 max-w-md w-full p-8 bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 text-neutral-900 text-sm space-y-4 shadow-xl text-center">
          <AlertCircle size={32} className="mx-auto text-neutral-800" />
          <div className="font-bold text-base text-neutral-900">Failed to load form</div>
          <div className="text-neutral-500 text-xs">{(formError as Error)?.message || 'Resource not found.'}</div>
          <Link
            to="/dashboard"
            className="inline-block mt-2 px-5 py-2.5 bg-[#0A0A0A] hover:bg-neutral-800 text-white rounded-full text-xs font-semibold shadow-xs transition-all"
          >
            ← Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full bg-[#0A0A0A] min-h-[calc(100vh-80px)] flex flex-col overflow-hidden">
      {/* Immersive AI Chromatic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/colorful-bg.jpg"
          alt="Atmospheric Background"
          className="w-full h-full object-cover opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-neutral-950/65 backdrop-blur-[2px]" />
      </div>

      {/* TOP HEADER TOOLBAR — Fillout Style */}
      <div className="relative z-10 border-b border-white/10 bg-neutral-950/70 backdrop-blur-md px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="text-xs font-medium text-neutral-400 hover:text-white px-3 py-1.5 rounded-full hover:bg-white/10 transition-all flex items-center gap-1.5"
            >
              ← My forms
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="text-base font-bold text-white truncate max-w-sm sm:max-w-md">
                {form.title}
              </span>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider font-semibold ${
                  form.status === 'PUBLISHED'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-white/10 text-neutral-300 border border-white/15'
                }`}
              >
                {form.status}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {form.status === 'DRAFT' && (
              <button
                onClick={() => publishMutation.mutate()}
                disabled={publishMutation.isPending}
                className="px-4 py-2 bg-white hover:bg-neutral-100 text-xs font-semibold text-neutral-950 rounded-full transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
              >
                {publishMutation.isPending ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <FileCheck2 size={13} />
                )}
                <span>Publish</span>
              </button>
            )}

            <Link
              to={`/f/${form.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-xs font-medium text-white border border-white/15 rounded-full transition-all flex items-center gap-1.5 active:scale-95"
            >
              <ExternalLink size={13} />
              <span>Public View</span>
            </Link>
          </div>
        </div>
      </div>

      {/* PILL TAB SWITCHER */}
      <div className="relative z-10 px-6 py-3 bg-neutral-950/40 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center overflow-x-auto">
          <div className="bg-white/10 backdrop-blur-md p-1 rounded-full flex gap-1 text-xs border border-white/10">
            <button
              onClick={() => setActiveTab('builder')}
              className={`px-4 py-1.5 rounded-full font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'builder'
                  ? 'bg-white text-neutral-950 shadow-md font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <GitBranch size={13} />
              <span>Questions & Logic</span>
            </button>

            <button
              onClick={() => setActiveTab('responses')}
              className={`px-4 py-1.5 rounded-full font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'responses'
                  ? 'bg-white text-neutral-950 shadow-md font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Layers size={13} />
              <span>Responses ({responses?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('agent')}
              className={`px-4 py-1.5 rounded-full font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'agent'
                  ? 'bg-white text-neutral-950 shadow-md font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Cpu size={13} />
              <span>Duplicates & spam</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB CONTENT 1: QUESTION BUILDER & LOGIC AST */}
      {activeTab === 'builder' && (
        <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: QUESTIONS SIDEBAR (4 cols) */}
          <div className="lg:col-span-4 bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Questions ({questions.length})
              </span>
              <button
                type="button"
                onClick={() => handleAddQuestion('TEXT')}
                disabled={addQuestionMutation.isPending}
                className="px-3.5 py-1.5 bg-[#0A0A0A] hover:bg-neutral-800 active:scale-95 text-white text-xs font-semibold rounded-full shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {addQuestionMutation.isPending ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Plus size={13} />
                )}
                <span>Add</span>
              </button>
            </div>

            {addError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle size={14} className="shrink-0 text-red-600" />
                  <span className="truncate">{addError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAddError(null)}
                  className="p-1 hover:bg-red-100 rounded-full shrink-0"
                >
                  <X size={12} />
                </button>
              </div>
            )}

            <div className="space-y-2 max-h-[calc(100vh-320px)] overflow-y-auto pr-1">
              {questions.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 bg-neutral-50/90 rounded-2xl border border-dashed border-neutral-300 space-y-3">
                  <div>
                    <div className="font-semibold text-neutral-900 text-xs">No questions yet</div>
                    <p className="text-neutral-500 text-[11px] mt-0.5">Click below to create your first question.</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('TEXT')}
                      disabled={addQuestionMutation.isPending}
                      className="px-4 py-2 bg-[#0A0A0A] hover:bg-neutral-800 active:scale-95 text-white text-xs font-semibold rounded-full shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {addQuestionMutation.isPending ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Plus size={13} />
                      )}
                      <span>+ Add Text Field</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('CHOICE')}
                      disabled={addQuestionMutation.isPending}
                      className="px-3.5 py-2 bg-neutral-200 hover:bg-neutral-300 active:scale-95 text-neutral-900 text-xs font-medium rounded-full transition-all cursor-pointer"
                    >
                      + Choice
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('NUMBER')}
                      disabled={addQuestionMutation.isPending}
                      className="px-3.5 py-2 bg-neutral-200 hover:bg-neutral-300 active:scale-95 text-neutral-900 text-xs font-medium rounded-full transition-all cursor-pointer"
                    >
                      + Number
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {questions.map((q, idx) => {
                    const isSelected = selectedQuestion?.id === q.id;
                    const hasLogic = !!q.logicJson;

                    return (
                      <div
                        key={q.id}
                        onClick={() => setSelectedQuestionId(q.id)}
                        className={`p-3.5 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-2 border ${
                          isSelected
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                            : 'bg-neutral-50/90 border-neutral-200/80 text-neutral-900 hover:bg-neutral-100/90'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`text-xs font-bold w-5 shrink-0 ${isSelected ? 'text-neutral-400' : 'text-neutral-400'}`}>
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className={`text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-neutral-900'}`}>
                              {q.label}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] mt-0.5">
                              <span className={isSelected ? 'text-neutral-400' : 'text-neutral-500'}>
                                {q.type}
                              </span>
                              {q.required && (
                                <span className={`font-semibold ${isSelected ? 'text-neutral-300' : 'text-neutral-900'}`}>
                                  • REQUIRED
                                </span>
                              )}
                              {hasLogic && (
                                <span className={`px-1.5 py-0.2 rounded-full font-medium ${
                                  isSelected ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200 text-neutral-700'
                                }`}>
                                  LOGIC
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(idx, 'up')}
                            className={`p-1 rounded-full hover:bg-white/20 disabled:opacity-20 ${
                              isSelected ? 'text-neutral-300' : 'text-neutral-500'
                            }`}
                            title="Move Up"
                          >
                            <ChevronUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === questions.length - 1}
                            onClick={() => moveQuestion(idx, 'down')}
                            className={`p-1 rounded-full hover:bg-white/20 disabled:opacity-20 ${
                              isSelected ? 'text-neutral-300' : 'text-neutral-500'
                            }`}
                            title="Move Down"
                          >
                            <ChevronDown size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('TEXT')}
                      disabled={addQuestionMutation.isPending}
                      className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-neutral-300 hover:border-neutral-900 bg-neutral-50/80 hover:bg-neutral-100 text-xs font-semibold text-neutral-700 hover:text-neutral-950 transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                    >
                      {addQuestionMutation.isPending ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Plus size={13} />
                      )}
                      <span>+ Add Another Question</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: QUESTION & LOGIC AST WORKBENCH (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {selectedQuestion ? (
              <QuestionEditorCard
                key={selectedQuestion.id}
                formId={formId}
                question={selectedQuestion}
                allQuestions={questions}
                onUpdate={(updated) =>
                  updateQuestionMutation.mutate({ qId: selectedQuestion.id, q: updated })
                }
                onDelete={() => deleteQuestionMutation.mutate(selectedQuestion.id)}
                onSaveLogic={(logic) =>
                  setLogicMutation.mutate({ qId: selectedQuestion.id, logic })
                }
              />
            ) : (
              <div className="p-16 rounded-3xl border border-white/40 bg-white/95 backdrop-blur-md text-center text-xs text-neutral-400 shadow-xl">
                Select a question on the left or click "+ Add" to configure properties and conditional visibility.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: RESPONSES LEDGER & FULL-TEXT SEARCH */}
      {activeTab === 'responses' && (
        <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full p-6 space-y-6">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 p-8 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                  Submissions & Search
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Execute full-text indexing queries across respondent freeform answers.
                </p>
              </div>

              <button
                onClick={() => refetchResponses()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-xs font-medium text-neutral-800 rounded-full transition-all shrink-0 cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Search Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  triggerSearch();
                }
              }}
              className="flex gap-2.5"
            >
              <div className="relative flex-1">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search respondent keywords (e.g. 'enterprise', 'budget')..."
                  className="w-full pl-11 pr-4 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-xs text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchLoading}
                className="px-6 py-3 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all shrink-0 cursor-pointer"
              >
                {isSearchLoading ? 'Indexing...' : 'Search'}
              </button>
              {searchResults && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    queryClient.removeQueries({ queryKey: ['responses-search', formId] });
                  }}
                  className="px-4 py-3 bg-neutral-100 hover:bg-neutral-200 text-xs font-medium text-neutral-700 rounded-full transition-all cursor-pointer"
                >
                  Clear
                </button>
              )}
            </form>
          </div>

          {/* Search Results Display */}
          {searchResults && (
            <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 p-6 space-y-4 shadow-xl">
              <div className="text-xs font-bold text-neutral-900 flex items-center justify-between">
                <span>Search Matches ({searchResults.length})</span>
                <span className="text-neutral-500 font-normal">Query: "{searchQuery}"</span>
              </div>
              {searchResults.length === 0 ? (
                <div className="text-xs text-neutral-400 py-2">
                  No textual answers matched the query terms.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {searchResults.map((match) => (
                    <div key={match.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-neutral-900">
                          {match.questionLabel}
                        </span>
                        <span className="text-neutral-400 text-[11px]">ID: {match.id}</span>
                      </div>
                      <div className="p-3 bg-neutral-50 rounded-2xl text-xs text-neutral-800 font-mono">
                        "{match.value}"
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Submissions List */}
          <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-900 border-b border-neutral-100 pb-3">
              <span>All Submissions ({responses?.length || 0})</span>
              <span className="text-neutral-400 font-normal">Chronological Order</span>
            </div>

            {isResponsesLoading ? (
              <div className="p-12 text-center text-xs text-neutral-500">
                <Loader2 size={20} className="animate-spin text-neutral-900 mx-auto mb-2" />
                Loading submissions...
              </div>
            ) : !responses || responses.length === 0 ? (
              <div className="p-12 text-center text-xs text-neutral-400">
                No submissions recorded yet. Test a submission via "Public View".
              </div>
            ) : (
              <div className="space-y-4">
                {responses.map((resp, idx) => (
                  <div key={resp.id || idx} className="p-5 bg-neutral-50/80 rounded-2xl space-y-3 border border-neutral-200/60">
                    <div className="flex items-center justify-between text-xs font-semibold text-neutral-900">
                      <span>Submission #{resp.id}</span>
                      <span className="text-neutral-400 font-normal">
                        {resp.submittedAt ? new Date(resp.submittedAt).toLocaleString() : 'Recent'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {questions.map((q) => {
                        const val = resp.answers[q.id];
                        return (
                          <div
                            key={q.id}
                            className="p-3 bg-white rounded-xl border border-neutral-200/70 space-y-1 text-xs"
                          >
                            <div className="text-[10px] text-neutral-400 uppercase font-semibold truncate">
                              {q.label}
                            </div>
                            <div className="text-neutral-900 font-medium truncate">
                              {val !== undefined && val !== '' ? String(val) : (
                                <span className="text-neutral-400 italic font-normal">Not answered</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: DUPLICATE & SPAM CHECKER */}
      {activeTab === 'agent' && (
        <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full p-6 space-y-6">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 p-8 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 text-xs font-semibold text-neutral-700">
                  <Cpu size={14} />
                  <span>Built-in checker</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                  Find duplicates and spam
                </h2>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Checks every response for answers that repeat another one, and for junk or spam. Runs on your own server; no answers are sent to outside AI services.
                </p>
              </div>

              <button
                onClick={runAnalysis}
                disabled={isAnalyzing}
                className="px-6 py-3 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all disabled:opacity-50 inline-flex items-center gap-2 shrink-0 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <>
                    <Cpu size={14} />
                    <span>Check responses</span>
                  </>
                )}
              </button>
            </div>

            {agentMsg && (
              <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs text-neutral-700">
                {agentMsg}
              </div>
            )}
          </div>

          {/* Decisions List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="uppercase tracking-wider">To review ({decisions.length})</span>
              <span className="text-neutral-400 font-normal">Your answers teach the checker what to flag</span>
            </div>

            {decisions.length === 0 ? (
              <div className="p-12 bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 text-center text-xs text-neutral-400 space-y-2 shadow-xl">
                <div>Nothing to review yet.</div>
                <div>Click "Check responses" above to look for duplicates and spam.</div>
              </div>
            ) : (
              <div className="space-y-4">
                {decisions.map((dec) => {
                  const isMerge = dec.actionType === 'SUGGEST_MERGE';
                  const confidence = confidenceLabel(dec.confidence || 0);

                  return (
                    <div
                      key={dec.id}
                      className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 p-6 space-y-4 shadow-xl"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                              isMerge
                                ? 'bg-neutral-900 text-white'
                                : 'bg-neutral-200 text-neutral-800'
                            }`}
                          >
                            {isMerge ? 'Possible duplicate' : 'Looks like spam'}
                          </span>
                          <span
                            className="text-xs text-neutral-500"
                            title={`Score ${Math.round((dec.confidence || 0) * 100)}%. It goes down when you dismiss this kind of flag and up when you confirm it.`}
                          >
                            Confidence: <strong className="text-neutral-900">{confidence}</strong>
                          </span>
                        </div>

                        <div className="text-xs">
                          <strong className="text-neutral-900">{STATUS_LABEL[dec.status]}</strong>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs text-neutral-400 uppercase font-semibold">Why it was flagged</div>
                        <p className="text-xs text-neutral-700 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/60 leading-relaxed">
                          {dec.reasoning}
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                          onClick={() => submitFeedback(dec.id, false)}
                          disabled={dec.status !== 'PENDING'}
                          className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-all disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                        >
                          <X size={13} />
                          <span>{isMerge ? 'Not a duplicate' : 'Not spam'}</span>
                        </button>
                        <button
                          onClick={() => submitFeedback(dec.id, true)}
                          disabled={dec.status !== 'PENDING'}
                          className="px-5 py-2 rounded-full bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold transition-all disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check size={13} />
                          <span>{isMerge ? 'Yes, duplicate' : 'Yes, spam'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------
// QUESTION EDITOR CARD & LOGIC TREE (FILLOUT / TYPEFORM STYLE)
// ---------------------------------------------------------

interface QuestionEditorCardProps {
  formId: number;
  question: Question;
  allQuestions: Question[];
  onUpdate: (data: { label: string; required: boolean }) => void;
  onDelete: () => void;
  onSaveLogic: (logic: LogicNode | null) => void;
}

const QuestionEditorCard: React.FC<QuestionEditorCardProps> = ({
  question,
  allQuestions,
  onUpdate,
  onDelete,
  onSaveLogic,
}) => {
  const [label, setLabel] = useState(question.label);
  const [required, setRequired] = useState(question.required);

  const otherQuestions = allQuestions.filter((q) => q.id !== question.id);

  const [logicMode, setLogicMode] = useState<'NONE' | 'RULE' | 'GROUP'>(() => {
    if (!question.logicJson) return 'NONE';
    return question.logicJson.type;
  });

  const [ruleQId, setRuleQId] = useState<number>(() => {
    if (question.logicJson?.type === 'RULE') return question.logicJson.questionId;
    return otherQuestions[0]?.id || 0;
  });
  const [ruleOp, setRuleOp] = useState<LogicRule['operator']>(() => {
    if (question.logicJson?.type === 'RULE') return question.logicJson.operator;
    return 'EQUALS';
  });
  const [ruleVal, setRuleVal] = useState<string>(() => {
    if (question.logicJson?.type === 'RULE') return question.logicJson.expectedValue;
    return '';
  });

  const [groupCombinator, setGroupCombinator] = useState<'ALL' | 'ANY'>('ALL');

  const handleSaveProperties = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({ label, required });
  };

  const handleSaveLogicTree = () => {
    if (logicMode === 'NONE') {
      onSaveLogic(null);
      return;
    }

    if (logicMode === 'RULE') {
      const node: LogicRule = {
        type: 'RULE',
        questionId: ruleQId,
        operator: ruleOp,
        expectedValue: ruleVal,
      };
      onSaveLogic(node);
      return;
    }

    if (logicMode === 'GROUP') {
      const node: LogicGroup = {
        type: 'GROUP',
        combinator: groupCombinator,
        children: [
          {
            type: 'RULE',
            questionId: ruleQId,
            operator: ruleOp,
            expectedValue: ruleVal,
          },
        ],
      };
      onSaveLogic(node);
    }
  };

  const currentLogicJson = (): LogicNode | null => {
    if (logicMode === 'NONE') return null;
    if (logicMode === 'RULE') {
      return {
        type: 'RULE',
        questionId: ruleQId,
        operator: ruleOp,
        expectedValue: ruleVal,
      };
    }
    return {
      type: 'GROUP',
      combinator: groupCombinator,
      children: [
        {
          type: 'RULE',
          questionId: ruleQId,
          operator: ruleOp,
          expectedValue: ruleVal,
        },
      ],
    };
  };

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/40 shadow-xl p-8 space-y-8">
      {/* Question Properties */}
      <form onSubmit={handleSaveProperties} className="space-y-5">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            Question Configuration · ID #{question.id}
          </div>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            title="Delete Question"
          >
            <Trash2 size={16} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-neutral-700 ml-1">
              Question Title / Prompt *
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
              className="w-full px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 focus:bg-white transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700 ml-1">
                Data Type
              </label>
              <div className="px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-xs font-medium text-neutral-800">
                {question.type}
              </div>
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-neutral-800">
                <input
                  type="checkbox"
                  checked={required}
                  onChange={(e) => setRequired(e.target.checked)}
                  className="w-4 h-4 rounded-sm accent-black"
                />
                <span>Required Question</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all flex items-center gap-1.5"
          >
            <Save size={13} />
            <span>Save Question</span>
          </button>
        </div>
      </form>

      {/* Conditional Logic AST Builder */}
      <div className="space-y-4 pt-6 border-t border-neutral-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-900">
            <GitBranch size={14} />
            <span>Conditional Logic Tree</span>
          </div>
          <span className="text-[11px] text-neutral-400">
            Evaluated before displaying to respondents
          </span>
        </div>

        {otherQuestions.length === 0 ? (
          <div className="p-4 bg-neutral-50 rounded-2xl text-xs text-neutral-500">
            Add at least one antecedent question to construct visibility branching rules.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Logic Type Pills */}
            <div className="bg-neutral-100 p-1 rounded-full flex gap-1 text-xs">
              <button
                type="button"
                onClick={() => setLogicMode('NONE')}
                className={`flex-1 py-1.5 rounded-full font-medium transition-all ${
                  logicMode === 'NONE'
                    ? 'bg-white text-neutral-950 font-semibold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Always Visible
              </button>
              <button
                type="button"
                onClick={() => setLogicMode('RULE')}
                className={`flex-1 py-1.5 rounded-full font-medium transition-all ${
                  logicMode === 'RULE'
                    ? 'bg-white text-neutral-950 font-semibold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Single Rule
              </button>
              <button
                type="button"
                onClick={() => setLogicMode('GROUP')}
                className={`flex-1 py-1.5 rounded-full font-medium transition-all ${
                  logicMode === 'GROUP'
                    ? 'bg-white text-neutral-950 font-semibold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Combinator Group (AST)
              </button>
            </div>

            {/* Rule Config */}
            {logicMode !== 'NONE' && (
              <div className="p-6 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-4 text-xs">
                {logicMode === 'GROUP' && (
                  <div className="flex items-center gap-3">
                    <span className="text-neutral-500 font-semibold uppercase text-[10px]">
                      Group Combinator:
                    </span>
                    <select
                      value={groupCombinator}
                      onChange={(e) => setGroupCombinator(e.target.value as 'ALL' | 'ANY')}
                      className="px-4 py-2 bg-white border border-neutral-200 rounded-full text-xs text-neutral-900 font-medium"
                    >
                      <option value="ALL">ALL (Conjunction / AND)</option>
                      <option value="ANY">ANY (Disjunction / OR)</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-500 ml-1">IF Question</span>
                    <select
                      value={ruleQId}
                      onChange={(e) => setRuleQId(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-white border border-neutral-200 rounded-full text-xs text-neutral-900 font-medium"
                    >
                      {otherQuestions.map((q) => (
                        <option key={q.id} value={q.id}>
                          #{q.id}: {q.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-500 ml-1">Operator</span>
                    <select
                      value={ruleOp}
                      onChange={(e) => setRuleOp(e.target.value as LogicRule['operator'])}
                      className="w-full px-4 py-2.5 bg-white border border-neutral-200 rounded-full text-xs text-neutral-900 font-medium"
                    >
                      <option value="EQUALS">EQUALS</option>
                      <option value="NOT_EQUALS">NOT_EQUALS</option>
                      <option value="CONTAINS">CONTAINS</option>
                      <option value="IS_TRUE">IS_TRUE</option>
                      <option value="IS_FALSE">IS_FALSE</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-500 ml-1">Expected Value</span>
                    <input
                      type="text"
                      value={ruleVal}
                      onChange={(e) => setRuleVal(e.target.value)}
                      placeholder="e.g. Yes"
                      className="w-full px-4 py-2 bg-white border border-neutral-200 rounded-full text-xs text-neutral-900 font-medium"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-neutral-500 pt-1">
                  THEN: Reveal <strong>"{question.label}"</strong> when condition evaluates to true.
                </div>
              </div>
            )}

            {/* AST JSON Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500">
                <span className="flex items-center gap-1 font-medium">
                  <Code size={13} />
                  Compiled AST Shape (JSON)
                </span>
                <span>Deterministic</span>
              </div>
              <pre className="p-4 bg-neutral-950 text-neutral-100 rounded-2xl font-mono text-[11px] overflow-x-auto border border-neutral-800">
                {JSON.stringify(currentLogicJson(), null, 2)}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveLogicTree}
                className="px-5 py-2.5 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all flex items-center gap-1.5"
              >
                <Save size={13} />
                <span>Save Logic Tree</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FormBuilderPage;
