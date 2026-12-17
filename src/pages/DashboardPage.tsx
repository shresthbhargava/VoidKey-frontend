import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { FormSummary } from '../api/client';
import { VoidKeyMark } from '../components/VoidKeyLogo';
import {
  Plus,
  ExternalLink,
  Edit3,
  Calendar,
  Layers,
  BarChart2,
  X,
  Loader2,
  AlertCircle,
  FileCheck2,
  Search,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Fetch Forms
  const {
    data: forms,
    isLoading,
    isError,
    error,
  } = useQuery<FormSummary[]>({
    queryKey: ['forms'],
    queryFn: () => api.getForms(),
  });

  // Create Form Mutation
  const createMutation = useMutation({
    mutationFn: (newForm: { title: string; description: string }) =>
      api.createForm(newForm.title, newForm.description),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      setIsCreateModalOpen(false);
      setTitle('');
      setDescription('');
      navigate(`/builder/${created.id}`);
    },
    onError: (err: Error) => {
      setCreateError(err.message || 'Failed to create form.');
    },
  });

  // Publish Form Mutation
  const publishMutation = useMutation({
    mutationFn: (formId: number) => api.publishForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setCreateError('Form title is required.');
      return;
    }
    setCreateError(null);
    createMutation.mutate({ title, description });
  };

  const filteredForms = forms?.filter((f) =>
    f.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
    (f.description && f.description.toLowerCase().includes(filterQuery.toLowerCase()))
  );

  return (
    <div className="relative w-full min-h-[calc(100vh-80px)] py-12 px-6 overflow-hidden bg-[#0A0A0A]">
      {/* Immersive AI Chromatic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/colorful-bg.jpg"
          alt="Atmospheric Background"
          className="w-full h-full object-cover opacity-45 scale-105"
        />
        <div className="absolute inset-0 bg-neutral-950/55 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-10">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
              My forms
            </h1>
            <p className="text-sm text-neutral-300">
              Create forms, set which questions show when, and see who answered.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search filter */}
            <div className="relative">
              <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter forms..."
                className="pl-10 pr-4 py-2.5 bg-white/90 backdrop-blur-sm border border-neutral-200 rounded-full text-xs text-neutral-900 placeholder-neutral-500 focus:bg-white shadow-sm transition-all w-48 sm:w-60"
              />
            </div>

            <button
              onClick={() => {
                setCreateError(null);
                setIsCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-neutral-100 text-neutral-950 text-xs font-semibold rounded-full shadow-lg transition-all shrink-0"
            >
              <Plus size={15} />
              <span>New Form</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="p-16 rounded-3xl border border-neutral-200/80 bg-white text-center space-y-3 text-sm text-neutral-500 shadow-xs">
            <Loader2 size={24} className="animate-spin text-neutral-800 mx-auto" />
            <div>Loading registered form schemas...</div>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="p-6 rounded-3xl border border-neutral-300 bg-neutral-100 text-neutral-900 text-sm flex items-start gap-3">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Failed to load form schemas from backend.</div>
              <div className="mt-1 text-xs text-neutral-600">
                {(error as Error)?.message || 'Please check backend connectivity.'}
              </div>
            </div>
          </div>
        )}

        {/* Dense Forms Ledger in Fillout Card Style */}
        {!isLoading && !isError && filteredForms && filteredForms.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              {filteredForms.map((form) => (
                <div
                  key={form.id}
                  className="p-6 bg-white border border-neutral-200/80 rounded-3xl shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to={`/builder/${form.id}`}
                        className="text-lg font-bold text-neutral-900 hover:text-neutral-600 transition-colors truncate"
                      >
                        {form.title}
                      </Link>

                      {/* Status Pill */}
                      <span
                        className={`text-[11px] px-3 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                          form.status === 'PUBLISHED'
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {form.status}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-500 line-clamp-1 max-w-2xl font-normal">
                      {form.description || 'No description provided.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-400 pt-1">
                      <span className="flex items-center gap-1.5 text-neutral-600">
                        <Layers size={13} className="text-neutral-400" />
                        {form.questionCount || 0} questions
                      </span>
                      <span className="flex items-center gap-1.5 text-neutral-600">
                        <BarChart2 size={13} className="text-neutral-400" />
                        {form.responseCount || 0} {form.responseCount === 1 ? 'response' : 'responses'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar size={13} className="text-neutral-400" />
                        {form.createdAt ? new Date(form.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                      <span>ID #{form.id}</span>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex items-center gap-2.5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-neutral-100">
                    {form.status === 'DRAFT' && (
                      <button
                        onClick={() => publishMutation.mutate(form.id)}
                        disabled={publishMutation.isPending}
                        className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-medium rounded-full transition-all flex items-center gap-1.5"
                      >
                        <FileCheck2 size={13} />
                        <span>Publish</span>
                      </button>
                    )}

                    <Link
                      to={`/f/${form.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-medium rounded-full transition-all flex items-center gap-1.5"
                    >
                      <ExternalLink size={13} />
                      <span>Public Fill</span>
                    </Link>

                    <Link
                      to={`/builder/${form.id}`}
                      className="px-5 py-2 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all flex items-center gap-1.5"
                    >
                      <Edit3 size={13} />
                      <span>Open Builder</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clean Fillout-Style Empty State */}
        {!isLoading && !isError && forms && forms.length === 0 && (
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-14 text-center space-y-6 max-w-lg mx-auto shadow-xs">
            <div className="w-14 h-14 mx-auto flex items-center justify-center rounded-2xl bg-neutral-100">
              <VoidKeyMark size={32} color="#0A0A0A" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                No forms created yet
              </h2>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                Create your first form to set up branching conditional logic, share public questionnaires, and analyze responses.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  setCreateError(null);
                  setIsCreateModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all"
              >
                <Plus size={15} />
                <span>Create First Form</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE FORM MODAL — Rounded-3xl Fillout Style */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-neutral-200 shadow-2xl p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-2.5">
                <VoidKeyMark size={24} color="#0A0A0A" />
                <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                  New Form Schema
                </h2>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {createError && (
              <div className="p-3.5 bg-neutral-100 border border-neutral-300 rounded-2xl text-neutral-900 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-neutral-700 ml-1">
                  Form Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Enterprise Security Audit 2026"
                  required
                  className="w-full px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-neutral-700 ml-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the questionnaire..."
                  rows={3}
                  className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-neutral-200 text-neutral-700 text-xs font-medium hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-6 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {createMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                  <span>{createMutation.isPending ? 'Creating...' : 'Create Form'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
