import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { FormSummary } from '../api/client';
import { PageTopBar } from '../components/AppShell';
import { DeleteFormDialog } from '../components/DeleteFormDialog';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../components/ui/Table';
import {
  Plus,
  Search,
  MoreHorizontal,
  ExternalLink,
  Copy,
  Check,
  FileCheck2,
  X,
  Loader2,
  AlertCircle,
  FolderOpen,
  Trash2,
  FileText,
} from 'lucide-react';

type StatusFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';

function formatShortDate(dateIso?: string): string {
  if (!dateIso) return '—';
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [createError, setCreateError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [copiedFormId, setCopiedFormId] = useState<number | null>(null);

  // The row menu is drawn in a portal with fixed position, so the table's
  // horizontal scroll area can't clip it.
  const [menuPos, setMenuPos] = useState<{ right: number; top?: number; bottom?: number } | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // `/` keyboard shortcut to focus search
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        !isCreateModalOpen
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isCreateModalOpen]);

  useEffect(() => {
    if (openMenuId === null) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuContainerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpenMenuId(null);
    };
    const close = () => setOpenMenuId(null);
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [openMenuId]);

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCreateModalOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isCreateModalOpen]);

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

  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);

  // Publish Form Mutation
  const publishMutation = useMutation({
    mutationFn: (formId: number) => api.publishForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      setOpenMenuId(null);
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setCreateError('Form title is required.');
      return;
    }
    setCreateError(null);
    createMutation.mutate({ title: title.trim(), description: description.trim() });
  };

  const handleCopyLink = async (formId: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const url = `${window.location.origin}/f/${formId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedFormId(formId);
      setTimeout(() => {
        setCopiedFormId((curr) => (curr === formId ? null : curr));
      }, 2000);
    } catch {
      setCopiedFormId(null);
    }
  };

  const openCreateModal = () => {
    setCreateError(null);
    setIsCreateModalOpen(true);
  };

  const allForms = forms ?? [];
  const publishedCount = allForms.filter((f) => f.status === 'PUBLISHED').length;
  const draftCount = allForms.length - publishedCount;
  const totalResponses = allForms.reduce((sum, f) => sum + (f.responseCount ?? 0), 0);
  const firstName = user?.name?.split(' ')[0] ?? '';

  const filteredForms = allForms.filter((f) => {
    const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
    const q = filterQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      f.title.toLowerCase().includes(q) ||
      (f.description && f.description.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="flex-1 flex flex-col">
      <PageTopBar
        title="My forms"
        actions={
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus size={15} />
            <span>New form</span>
          </Button>
        }
      />

      <div className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* Welcome banner with the headline numbers */}
        {!isLoading && !isError && (
          <section className="bg-ink rounded-[12px] px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-1.5 max-w-md">
              <p className="text-[13px] font-medium text-[#F49A86]">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
              <h2 className="font-display text-[28px] !text-white leading-tight">
                {totalResponses > 0
                  ? `Your forms have collected ${totalResponses} ${totalResponses === 1 ? 'response' : 'responses'}.`
                  : 'Create a form, share the link, and answers will appear here.'}
              </h2>
              <p className="text-[13px] text-[#AFBDD0]">
                Open a form and use Duplicates &amp; spam to check its answers.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              {[
                { label: 'Forms', value: allForms.length },
                { label: 'Published', value: publishedCount },
                { label: 'Responses', value: totalResponses },
              ].map((m) => (
                <div key={m.label} className="bg-white/8 border border-white/12 rounded-[8px] px-4 py-3 min-w-[96px]">
                  <dt className="text-[12px] text-[#AFBDD0]">{m.label}</dt>
                  <dd className="mt-0.5 text-[24px] font-semibold text-white tabular-nums leading-tight">{m.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {/* Toolbar above the table */}
        {!isLoading && !isError && allForms.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <label htmlFor="forms-search" className="sr-only">
                Search forms
              </label>
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none"
              />
              <input
                ref={searchInputRef}
                id="forms-search"
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search forms..."
                className="w-full h-9 pl-9 pr-14 bg-white border border-[#E4E4E7] rounded-[6px] text-[14px] text-[#18181B] placeholder-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:border-[#CC4A33] transition-colors"
              />
              {filterQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setFilterQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-[4px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <X size={13} />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 h-5 text-[11px] font-mono text-[#71717A] bg-[#F4F4F5] border border-[#E4E4E7] rounded-[4px] pointer-events-none">
                  /
                </kbd>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div
                role="group"
                aria-label="Filter forms by status"
                className="inline-flex items-center bg-[#F4F4F5] p-0.5 rounded-[6px] border border-[#E4E4E7]"
              >
                {(
                  [
                    { id: 'ALL', label: 'All', count: allForms.length },
                    { id: 'PUBLISHED', label: 'Published', count: publishedCount },
                    { id: 'DRAFT', label: 'Draft', count: draftCount },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {tab.label}
                      <span className="ml-1.5 text-[11px] text-[#71717A] tabular-nums">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>


            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-14 text-center space-y-2.5 text-[14px] text-[#52525B]">
            <Loader2 size={20} className="animate-spin text-[#CC4A33] mx-auto" />
            <div>Loading your forms...</div>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="bg-white border border-[#FECACA] rounded-[8px] p-4 text-[14px] text-[#991B1B] flex items-start gap-3">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Could not load forms</div>
              <div className="text-[12px] text-[#7F1D1D] mt-0.5">
                {(error as Error)?.message || 'Please check your connection and try again.'}
              </div>
            </div>
          </div>
        )}

        {/* Empty State (no forms created yet) */}
        {!isLoading && !isError && allForms.length === 0 && (
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-14 text-center space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="w-10 h-10 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center mx-auto text-[#52525B]">
              <FileText size={18} />
            </div>
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-[#18181B]">No forms yet</h2>
              <p className="text-[14px] text-[#52525B] max-w-md mx-auto">
                Create your first form to add questions, set conditional rules, and collect responses.
              </p>
            </div>
            <div className="pt-1">
              <Button variant="primary" size="md" onClick={openCreateModal}>
                <Plus size={15} />
                <span>Create your first form</span>
              </Button>
            </div>
          </div>
        )}

        {/* Empty Filter State */}
        {!isLoading &&
          !isError &&
          allForms.length > 0 &&
          filteredForms.length === 0 && (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-10 text-center space-y-3">
              <p className="text-[14px] text-[#52525B]">
                No forms match your current search or filter.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFilterQuery('');
                  setStatusFilter('ALL');
                }}
              >
                Reset filters
              </Button>
            </div>
          )}

        {/* Forms Table */}
        {!isLoading && !isError && filteredForms.length > 0 && (
          <div ref={menuContainerRef}>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Form name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Questions</TableHead>
                  <TableHead className="text-right">Responses</TableHead>
                  <TableHead className="hidden md:table-cell">Created</TableHead>
                  <TableHead className="text-right w-24">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredForms.map((form) => {
                  const isMenuOpen = openMenuId === form.id;
                  const isCopied = copiedFormId === form.id;

                  return (
                    <TableRow
                      key={form.id}
                      clickable
                      onClick={() => navigate(`/builder/${form.id}`)}
                      className="group"
                    >
                      <TableCell className="w-full max-w-0">
                        <Link
                          to={`/builder/${form.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-medium text-[#18181B] group-hover:text-[#CC4A33] transition-colors block truncate"
                        >
                          {form.title}
                        </Link>
                        {form.description ? (
                          <div className="text-[12px] text-[#52525B] truncate mt-0.5">
                            {form.description}
                          </div>
                        ) : (
                          <div className="text-[12px] text-[#71717A] mt-0.5">No description</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          dot
                          variant={form.status === 'PUBLISHED' ? 'teal' : 'neutral'}
                        >
                          {form.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-[#52525B] hidden md:table-cell">
                        {form.questionCount ?? 0}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-[#18181B] font-medium">
                        {form.responseCount ?? 0}
                      </TableCell>
                      <TableCell className="text-[13px] text-[#52525B] whitespace-nowrap hidden md:table-cell">
                        {formatShortDate(form.createdAt)}
                      </TableCell>
                      <TableCell
                        className="text-right relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Copy public link for ${form.title}`}
                            title={isCopied ? 'Copied' : 'Copy link'}
                            onClick={(e) => handleCopyLink(form.id, e)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <Check size={14} className="text-[#CC4A33]" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>

                          <button
                            type="button"
                            aria-label={`Actions for ${form.title}`}
                            aria-expanded={isMenuOpen}
                            aria-haspopup="menu"
                            onClick={(e) => {
                              if (isMenuOpen) {
                                setOpenMenuId(null);
                                return;
                              }
                              const r = e.currentTarget.getBoundingClientRect();
                              const right = window.innerWidth - r.right;
                              // Open upwards when there isn't room below.
                              setMenuPos(
                                r.bottom + 200 > window.innerHeight
                                  ? { right, bottom: window.innerHeight - r.top + 4 }
                                  : { right, top: r.bottom + 4 }
                              );
                              setOpenMenuId(form.id);
                            }}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                          >
                            <MoreHorizontal size={16} />
                          </button>
                        </div>

                        {isMenuOpen && menuPos && createPortal(
                          <div
                            ref={menuRef}
                            role="menu"
                            style={menuPos}
                            className="fixed z-50 w-44 bg-white border border-[#E4E4E7] rounded-[8px] shadow-[0_10px_30px_-10px_rgba(12,20,34,0.35)] py-1 text-left"
                          >
                            <Link
                              role="menuitem"
                              to={`/builder/${form.id}`}
                              onClick={() => setOpenMenuId(null)}
                              className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#18181B] hover:bg-[#FAFAF9]"
                            >
                              <FolderOpen size={14} className="text-[#52525B]" />
                              <span>Open</span>
                            </Link>

                            <Link
                              role="menuitem"
                              to={`/f/${form.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setOpenMenuId(null)}
                              className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#18181B] hover:bg-[#FAFAF9]"
                            >
                              <ExternalLink size={14} className="text-[#52525B]" />
                              <span>Public link</span>
                            </Link>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleCopyLink(form.id)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#18181B] hover:bg-[#FAFAF9] cursor-pointer text-left"
                            >
                              {isCopied ? (
                                <Check size={14} className="text-[#CC4A33]" />
                              ) : (
                                <Copy size={14} className="text-[#52525B]" />
                              )}
                              <span>{isCopied ? 'Copied link' : 'Copy link'}</span>
                            </button>

                            {form.status === 'DRAFT' && (
                              <button
                                type="button"
                                role="menuitem"
                                disabled={publishMutation.isPending}
                                onClick={() => publishMutation.mutate(form.id)}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#CC4A33] hover:bg-[#FAFAF9] border-t border-[#E4E4E7] mt-1 pt-1.5 cursor-pointer text-left disabled:opacity-50"
                              >
                                <FileCheck2 size={14} />
                                <span>Publish</span>
                              </button>
                            )}

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(form);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#991B1B] hover:bg-[#FEF2F2] border-t border-[#E4E4E7] mt-1 pt-1.5 cursor-pointer text-left"
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>
                          </div>,
                          document.body
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {deleteTarget && (
        <DeleteFormDialog
          form={{ id: deleteTarget.id, title: deleteTarget.title }}
          responseCount={deleteTarget.responseCount}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => setDeleteTarget(null)}
        />
      )}

      {/* Create Form Dialog */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#18181B]/30 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-form-title"
            className="w-full max-w-md bg-white rounded-[8px] border border-[#E4E4E7] shadow-lg p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-3.5">
              <div>
                <h2 id="create-form-title" className="text-[17px] font-semibold text-[#18181B]">
                  New form
                </h2>
                <p className="text-[13px] text-[#52525B] mt-0.5">
                  Give your form a title and optional description.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-[6px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {createError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] text-[#991B1B] text-[13px] flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <Input
                label="Form title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Patient intake questionnaire"
                required
                autoFocus
              />

              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short note shown to people filling out the form"
                rows={3}
              />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                  <span>{createMutation.isPending ? 'Creating...' : 'Create form'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
