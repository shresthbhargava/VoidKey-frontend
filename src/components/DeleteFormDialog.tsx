import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { api } from '../api/client';
import { Button } from './ui/Button';

interface DeleteFormDialogProps {
  form: { id: number; title: string };
  /** Responses that will be lost; undefined when not known (e.g. hidden on an anonymous form). */
  responseCount?: number;
  onClose: () => void;
  onDeleted: () => void;
}

const CONFIRM_WORD = 'delete';

/**
 * Deleting a form can't be undone and takes every response with it, so the dialog says
 * exactly what will go, and a form that already has responses needs "delete" typed first.
 */
export const DeleteFormDialog: React.FC<DeleteFormDialogProps> = ({ form, responseCount, onClose, onDeleted }) => {
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState('');
  const needsTyping = responseCount === undefined || responseCount > 0;
  const confirmed = !needsTyping || typed.trim().toLowerCase() === CONFIRM_WORD;

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteForm(form.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['form', form.id] });
      queryClient.removeQueries({ queryKey: ['responses', form.id] });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      onDeleted();
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteMutation.isPending) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, deleteMutation.isPending]);

  const lost =
    responseCount === undefined
      ? 'all of its questions and responses'
      : responseCount === 0
        ? 'all of its questions (it has no responses yet)'
        : `all of its questions and ${responseCount} ${responseCount === 1 ? 'response' : 'responses'}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#18181B]/30 flex items-center justify-center p-4" onClick={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-form-title"
        aria-describedby="delete-form-desc"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-[8px] border border-[#E4E4E7] shadow-lg p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-full bg-[#FEF2F2] text-[#B42318] flex items-center justify-center shrink-0">
              <AlertTriangle size={17} />
            </span>
            <div>
              <h2 id="delete-form-title" className="text-[17px] font-semibold text-[#18181B]">
                Delete this form?
              </h2>
              <p className="text-[13px] text-[#52525B] mt-0.5 break-words">"{form.title}"</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-1.5 rounded-[6px] text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <p id="delete-form-desc" className="text-[14px] text-[#3F3F46] leading-relaxed">
          This permanently removes the form, {lost}, and its duplicate and spam flags. The public
          link will stop working. This can't be undone.
        </p>

        {needsTyping && (
          <label className="block space-y-1.5">
            <span className="text-[13px] text-[#3F3F46]">
              Type <span className="font-semibold text-[#18181B]">{CONFIRM_WORD}</span> to confirm
            </span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
              autoComplete="off"
              className="h-9 w-full px-3 bg-white border border-[#E4E4E7] rounded-[6px] text-[14px] text-[#18181B] focus:border-[#B42318]"
            />
          </label>
        )}

        {deleteMutation.isError && (
          <p className="text-[13px] text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] px-3 py-2">
            {deleteMutation.error instanceof Error ? deleteMutation.error.message : 'Could not delete the form.'}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
          <Button type="button" variant="secondary" onClick={onClose} disabled={deleteMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => deleteMutation.mutate()}
            disabled={!confirmed || deleteMutation.isPending}
            autoFocus={!needsTyping}
          >
            {deleteMutation.isPending && <Loader2 size={14} className="animate-spin" />}
            <span>{deleteMutation.isPending ? 'Deleting…' : 'Delete form'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
