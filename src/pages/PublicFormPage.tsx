import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import type { FormDetail, LogicNode, Question } from '../api/client';
import { joinCheckboxAnswer, ruleMatches, splitCheckboxAnswer } from '../api/labels';
import { VoidKeyLogo } from '../components/VoidKeyLogo';
import { Button } from '../components/ui/Button';
import { CheckCircle2, AlertCircle, Loader2, Lock, ChevronDown, EyeOff } from 'lucide-react';

/** Same semantics as the backend's LogicEvaluator: an empty group never matches. */
function nodeMatches(node: LogicNode, answers: Record<number, string>): boolean {
  if (node.type === 'RULE') {
    return ruleMatches(node.operator, answers[node.questionId], node.expectedValue ?? '');
  }
  if (!node.children || node.children.length === 0) return false;
  return node.combinator === 'ALL'
    ? node.children.every((child) => nodeMatches(child, answers))
    : node.children.some((child) => nodeMatches(child, answers));
}

/**
 * Walks questions in order, like the backend does on submit: an answer to a hidden question
 * counts as not given, so it cannot make a later question appear.
 */
function visibleQuestionIds(questions: Question[], answers: Record<number, string>): Set<number> {
  const effective: Record<number, string> = {};
  const visible = new Set<number>();
  for (const q of questions) {
    const shown = !q.logicJson || nodeMatches(q.logicJson, effective);
    if (shown) {
      visible.add(q.id);
      if (answers[q.id] !== undefined) effective[q.id] = answers[q.id];
    }
  }
  return visible;
}

const FIELD =
  'w-full bg-white border rounded-[8px] text-[15px] text-[#18181B] placeholder-[#89919E] px-3.5 transition-colors focus:border-[#CC4A33]';

/** Radio buttons (one answer) or checkboxes (any number, stored one per line in option order). */
const ChoiceGroup: React.FC<{
  question: Question;
  inputId: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}> = ({ question, inputId, value, invalid, onChange }) => {
  const multi = question.type === 'CHECKBOXES';
  const ticked = new Set(multi ? splitCheckboxAnswer(value) : value ? [value] : []);

  const toggle = (option: string) => {
    if (!multi) {
      onChange(option);
      return;
    }
    const next = new Set(ticked);
    if (next.has(option)) next.delete(option);
    else next.add(option);
    onChange(joinCheckboxAnswer(question.options, next));
  };

  return (
    <div
      id={inputId}
      role={multi ? 'group' : 'radiogroup'}
      aria-labelledby={`${inputId}-label`}
      aria-invalid={invalid}
      tabIndex={-1}
      className="space-y-2 outline-none"
    >
      {multi && <p className="text-[13px] text-[#67707E] -mt-1">Pick all that apply.</p>}
      {question.options.map((option, i) => {
        const on = ticked.has(option);
        return (
          <label
            key={option}
            className={`flex items-center gap-3 min-h-11 px-3.5 py-2 rounded-[8px] border cursor-pointer transition-colors ${
              on ? 'border-[#CC4A33] bg-[#FDF3F1]' : 'border-[#D9D6CC] bg-white hover:border-[#B8B4A8]'
            }`}
          >
            <input
              type={multi ? 'checkbox' : 'radio'}
              name={`${inputId}-choice`}
              value={option}
              checked={on}
              onChange={() => toggle(option)}
              id={`${inputId}-opt-${i}`}
              className="w-[18px] h-[18px] accent-[#CC4A33] shrink-0 cursor-pointer"
            />
            <span className="text-[15px] text-[#18181B] leading-snug">{option}</span>
          </label>
        );
      })}
    </div>
  );
};

export const PublicFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);

  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    async function loadPublicForm() {
      try {
        setLoading(true);
        setForm(await api.getPublicForm(formId));
      } catch (err: unknown) {
        setLoadError(err instanceof Error ? err.message : 'Unable to load form.');
      } finally {
        setLoading(false);
      }
    }
    if (formId) loadPublicForm();
  }, [formId]);

  const questions = useMemo(
    () => [...(form?.questions ?? [])].sort((a, b) => a.orderIndex - b.orderIndex),
    [form],
  );
  // A draft can be looked at (the owner previewing it) but takes no answers until published.
  const isDraft = form?.status === 'DRAFT';
  const visible = useMemo(() => visibleQuestionIds(questions, answers), [questions, answers]);
  const shownQuestions = questions.filter((q) => visible.has(q.id));
  const answeredCount = shownQuestions.filter((q) => (answers[q.id] ?? '').trim() !== '').length;

  const handleAnswerChange = (qId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
    if (validationErrors[qId]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[qId];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || isDraft) return;

    const errors: Record<number, string> = {};
    for (const q of shownQuestions) {
      if (q.required && (answers[q.id] ?? '').trim() === '') {
        errors[q.id] = 'This question is required.';
      }
    }
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      document.getElementById(`question-${Object.keys(errors)[0]}`)?.focus();
      return;
    }

    // Send only answers to questions the person could actually see.
    const payload: Record<number, string> = {};
    for (const q of shownQuestions) {
      const value = (answers[q.id] ?? '').trim();
      if (value !== '') payload[q.id] = value;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitForm(formId, payload);
      setSubmitted(true);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-canvas text-[#18181B]">
      <div className="bg-ink h-52 sm:h-60">
        <div className="max-w-[680px] mx-auto px-5 pt-6">
          <Link to="/" className="inline-block opacity-90 hover:opacity-100 transition-opacity">
            <VoidKeyLogo size={18} variant="full" color="light" />
          </Link>
        </div>
      </div>
      <main className="max-w-[680px] mx-auto px-5 -mt-32 sm:-mt-40 pb-16">{children}</main>
    </div>
  );

  if (loading) {
    return shell(
      <div className="card p-10 flex flex-col items-center gap-3 text-[14px] text-[#52525B]">
        <Loader2 size={20} className="animate-spin text-[#CC4A33]" />
        <span>Loading form…</span>
      </div>,
    );
  }

  if (loadError || !form) {
    return shell(
      <div className="card p-10 text-center space-y-3">
        <AlertCircle size={26} className="text-[#B42318] mx-auto" />
        <h1 className="text-[20px] font-semibold">This form isn't available</h1>
        <p className="text-[14px] text-[#52525B]">
          {loadError || 'It may not exist, or it has not been published yet.'}
        </p>
      </div>,
    );
  }

  if (submitted) {
    return shell(
      <div className="card p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#F2F5F9] text-[#CC4A33] mx-auto flex items-center justify-center">
          <CheckCircle2 size={24} />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-[30px] leading-tight text-[#101B2A]">Thanks, your answer is in</h1>
          <p className="text-[15px] text-[#52525B]">Your response to "{form.title}" has been recorded.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setAnswers({});
            setSubmitted(false);
          }}
        >
          Submit another response
        </Button>
      </div>,
    );
  }

  return shell(
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <header className="card overflow-hidden">
        <div className="h-1.5 bg-[#CC4A33]" aria-hidden="true" />
        <div className="p-7 sm:p-8 space-y-2.5">
          <h1 className="font-display text-[34px] leading-[1.1] text-[#101B2A]">{form.title}</h1>
          {form.description && (
            <p className="text-[15px] text-[#4A5465] leading-relaxed">{form.description}</p>
          )}
          <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#67707E]">
            <span>
              <span className="text-[#B42318]">*</span> Required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={13} /> Your answers go only to the form's owner
            </span>
          </div>
        </div>
      </header>

      {isDraft && (
        <div
          role="status"
          className="card p-4 sm:p-5 border-[#FEDF89] bg-[#FFFAEB] text-[14px] text-[#93370D] flex gap-3"
        >
          <EyeOff size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">This form isn't published yet</p>
            <p className="leading-relaxed">
              You can look through the questions, but answers can't be sent until the owner publishes it.
              If this is your form, open it in VoidKey and click Publish.
            </p>
          </div>
        </div>
      )}

      {shownQuestions.map((q, index) => {
        const val = answers[q.id] ?? '';
        const errorMsg = validationErrors[q.id];
        const inputId = `question-${q.id}`;
        const border = errorMsg ? 'border-[#D92D20]' : 'border-[#D9D6CC]';

        return (
          <section
            key={q.id}
            className={`card p-6 sm:p-7 space-y-3 ${errorMsg ? 'ring-1 ring-[#D92D20]' : ''}`}
          >
            {(() => {
              const heading = (
                <>
                  <span className="text-[#CC4A33] tabular-nums">{index + 1}.</span>
                  <span>
                    {q.label}
                    {q.required && <span className="text-[#B42318] ml-1">*</span>}
                  </span>
                </>
              );
              return q.type === 'MULTIPLE_CHOICE' || q.type === 'CHECKBOXES' ? (
                <div id={`${inputId}-label`} className="flex gap-3 text-[16px] font-medium leading-snug">
                  {heading}
                </div>
              ) : (
                <label htmlFor={inputId} className="flex gap-3 text-[16px] font-medium leading-snug">
                  {heading}
                </label>
              );
            })()}

            {q.type === 'MULTIPLE_CHOICE' || q.type === 'CHECKBOXES' ? (
              <ChoiceGroup
                question={q}
                inputId={inputId}
                value={val}
                invalid={!!errorMsg}
                onChange={(v) => handleAnswerChange(q.id, v)}
              />
            ) : q.type === 'DROPDOWN' ? (
              <div className="relative max-w-[360px]">
                <select
                  id={inputId}
                  value={val}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  aria-invalid={!!errorMsg}
                  className={`${FIELD} ${border} h-11 appearance-none pr-10 cursor-pointer ${val ? '' : 'text-[#89919E]'}`}
                >
                  <option value="">Choose</option>
                  {q.options.map((o) => (
                    <option key={o} value={o} className="text-[#18181B]">
                      {o}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#67707E] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            ) : q.type === 'PARAGRAPH' ? (
              <textarea
                id={inputId}
                rows={4}
                value={val}
                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                placeholder="Write your answer"
                aria-invalid={!!errorMsg}
                className={`${FIELD} ${border} py-2.5 resize-y leading-relaxed`}
              />
            ) : q.type === 'DATE' ? (
              <input
                id={inputId}
                type="date"
                value={val}
                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                aria-invalid={!!errorMsg}
                className={`${FIELD} ${border} h-11 max-w-[240px]`}
              />
            ) : q.type === 'FILE_UPLOAD' ? (
              <p className="text-[14px] text-[#67707E] bg-[#F5F4EF] border border-dashed border-[#D9D6CC] rounded-[8px] p-4">
                File uploads aren't available on this form yet.
              </p>
            ) : (
              <input
                id={inputId}
                type="text"
                value={val}
                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                placeholder="Your answer"
                aria-invalid={!!errorMsg}
                className={`${FIELD} ${border} h-11`}
              />
            )}

            {errorMsg && (
              <p className="text-[13px] text-[#B42318] flex items-center gap-1.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </section>
        );
      })}

      {submitError && (
        <div className="card p-4 border-[#FECDCA] bg-[#FEF3F2] text-[14px] text-[#B42318] flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pt-2">
        <span className="text-[13px] text-[#67707E]">
          {answeredCount} of {shownQuestions.length} answered
        </span>
        {isDraft ? (
          <span className="text-[13px] font-medium text-[#93370D]">Preview only: not published yet</span>
        ) : (
          <Button type="submit" variant="primary" size="lg" disabled={submitting} className="min-w-[140px]">
            {submitting && <Loader2 size={15} className="animate-spin" />}
            <span>{submitting ? 'Sending…' : 'Submit'}</span>
          </Button>
        )}
      </div>

      <p className="pt-6 text-center text-[12px] text-[#89919E]">
        Made with <Link to="/" className="font-medium text-[#CC4A33] hover:underline">VoidKey</Link>.
        Never share passwords in a form.
      </p>
    </form>,
  );
};

export default PublicFormPage;
