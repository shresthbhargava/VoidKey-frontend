import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import type { FormDetail, LogicNode, LogicRule } from '../api/client';
import { VoidKeyMark } from '../components/VoidKeyLogo';
import { CheckCircle2, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

function evaluateRule(rule: LogicRule, answers: Record<number, string>): boolean {
  const rawVal = answers[rule.questionId] ?? '';
  const expected = rule.expectedValue ?? '';
  switch (rule.operator) {
    case 'EQUALS':
      return rawVal.trim().toLowerCase() === expected.trim().toLowerCase();
    case 'NOT_EQUALS':
      return rawVal.trim().toLowerCase() !== expected.trim().toLowerCase();
    case 'CONTAINS':
      return rawVal.toLowerCase().includes(expected.toLowerCase());
    case 'IS_TRUE':
      return rawVal.toLowerCase() === 'true' || rawVal.toLowerCase() === 'yes' || rawVal === '1';
    case 'IS_FALSE':
      return rawVal.toLowerCase() === 'false' || rawVal.toLowerCase() === 'no' || rawVal === '0';
    default:
      return true;
  }
}

function evaluateNode(node: LogicNode | null, answers: Record<number, string>): boolean {
  if (!node) return true;
  if (node.type === 'RULE') {
    return evaluateRule(node, answers);
  }
  if (node.type === 'GROUP') {
    if (!node.children || node.children.length === 0) return true;
    if (node.combinator === 'ALL') {
      return node.children.every((child) => evaluateNode(child, answers));
    } else {
      return node.children.some((child) => evaluateNode(child, answers));
    }
  }
  return true;
}

export const PublicFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);

  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form answer state: questionId -> value
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    async function loadPublicForm() {
      try {
        setLoading(true);
        const data = await api.getPublicForm(formId);
        setForm(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load public form.');
      } finally {
        setLoading(false);
      }
    }
    if (formId) {
      loadPublicForm();
    }
  }, [formId]);

  const handleAnswerChange = (qId: number, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: value,
    }));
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
    if (!form) return;

    // Validate visible required questions
    const visibleQuestions = form.questions.filter((q) => evaluateNode(q.logicJson, answers));
    const errors: Record<number, string> = {};

    for (const q of visibleQuestions) {
      if (q.required) {
        const val = answers[q.id];
        if (!val || val.trim() === '') {
          errors[q.id] = 'This question requires an answer.';
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await api.submitForm(formId, answers);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F8F9] flex flex-col items-center justify-center p-6 text-center text-xs text-neutral-500 space-y-3">
        <Loader2 size={24} className="animate-spin text-neutral-900" />
        <div>Connecting to form runtime...</div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-[#F8F8F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-8 bg-white rounded-3xl border border-neutral-200 text-center space-y-4 shadow-sm">
          <AlertCircle size={32} className="text-neutral-400 mx-auto" />
          <h2 className="text-xl font-bold text-neutral-900">Form Unavailable</h2>
          <p className="text-xs text-neutral-500">
            {error || 'This form does not exist or has not been published.'}
          </p>
          <Link
            to="/"
            className="inline-block pt-2 text-xs text-neutral-950 font-semibold underline"
          >
            ← Return to VoidKey Home
          </Link>
        </div>
      </div>
    );
  }

  // Submitted Success Confirmation
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F8F8F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-neutral-200/80 p-10 text-center space-y-6 shadow-sm">
          <div className="w-12 h-12 bg-neutral-100 rounded-full mx-auto flex items-center justify-center text-neutral-900">
            <CheckCircle2 size={24} />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              Response Submitted
            </h1>
            <p className="text-sm text-neutral-500 leading-relaxed font-normal">
              Thank you for filling out this questionnaire. Your response has been securely recorded.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
              }}
              className="px-5 py-2.5 rounded-full border border-neutral-200 text-xs font-medium text-neutral-800 hover:bg-neutral-50 transition-all"
            >
              Submit Another Response
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all"
            >
              Build with VoidKey
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F9] text-neutral-900 py-16 px-6">
      <div className="max-w-xl mx-auto space-y-8">
        {/* Top Minimal Brand Mark */}
        <div className="flex items-center justify-between pb-2">
          <Link to="/" className="inline-flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <VoidKeyMark size={24} color="#0A0A0A" />
            <span className="font-bold text-sm text-neutral-900">VoidKey</span>
          </Link>
          <span className="text-[11px] text-neutral-400 font-medium">
            Verified Form Runtime
          </span>
        </div>

        {/* Form Title & Description Card */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs p-8 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
            {form.title}
          </h1>
          {form.description && (
            <p className="text-sm text-neutral-500 leading-relaxed pt-1">
              {form.description}
            </p>
          )}
        </div>

        {/* Dynamic Questions Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {form.questions.map((q, idx) => {
            const isVisible = evaluateNode(q.logicJson, answers);
            if (!isVisible) return null;

            const val = answers[q.id] || '';
            const errorMsg = validationErrors[q.id];

            return (
              <div
                key={q.id}
                className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs p-8 space-y-4 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <label className="block text-sm font-semibold text-neutral-900 leading-snug">
                    <span className="text-xs text-neutral-400 font-bold mr-2">{idx + 1}.</span>
                    {q.label}
                    {q.required && <span className="text-neutral-900 ml-1 font-bold">*</span>}
                  </label>
                </div>

                {/* Input Fields by Type */}
                {q.type === 'TEXT' && (
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="Type your answer..."
                    className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                  />
                )}

                {q.type === 'NUMBER' && (
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="0"
                    className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                  />
                )}

                {q.type === 'BOOLEAN' && (
                  <div className="flex items-center gap-3 pt-1">
                    <label className={`flex items-center gap-2 px-5 py-2.5 rounded-full border cursor-pointer transition-all text-xs font-semibold ${
                      val === 'Yes' || val === 'true'
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}>
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={val === 'Yes' || val === 'true'}
                        onChange={() => handleAnswerChange(q.id, 'Yes')}
                        className="hidden"
                      />
                      <span>Yes</span>
                    </label>

                    <label className={`flex items-center gap-2 px-5 py-2.5 rounded-full border cursor-pointer transition-all text-xs font-semibold ${
                      val === 'No' || val === 'false'
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}>
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={val === 'No' || val === 'false'}
                        onChange={() => handleAnswerChange(q.id, 'No')}
                        className="hidden"
                      />
                      <span>No</span>
                    </label>
                  </div>
                )}

                {(q.type === 'CHOICE' || q.type === 'MULTIPLE_CHOICE') && (
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="Select or enter your option..."
                    className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                  />
                )}

                {errorMsg && (
                  <div className="text-xs text-neutral-800 flex items-center gap-1.5 pt-1 font-medium">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>
            );
          })}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-8 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-sm font-semibold rounded-full shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>Submit Form</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center text-xs text-neutral-400 pt-4">
          Powered by VoidKey · Zero External AI Telemetry
        </div>
      </div>
    </div>
  );
};

export default PublicFormPage;
