import { AlertTriangle } from 'lucide-react';
import type { CampusPost } from '../types/campus';

interface ConfirmDeleteModalProps {
  post: CampusPost | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  post,
  deleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!post) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-desc"
    >
      <button
        type="button"
        aria-label="Cancel deletion"
        onClick={onCancel}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
      />

      <div className="ax-card-static relative z-10 w-full max-w-md rounded-3xl p-6 shadow-2xl">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2
          id="confirm-delete-title"
          className="text-lg font-semibold text-[var(--ax-text-primary)]"
        >
          Delete this campus update?
        </h2>
        <p
          id="confirm-delete-desc"
          className="mt-1.5 text-sm leading-relaxed text-[var(--ax-text-secondary)]"
        >
          <span className="font-medium text-[var(--ax-text-primary)]">“{post.title}”</span> and
          its student RSVP entries will be permanently removed from HITS Campus Hub.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="h-10 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-5 text-sm font-medium text-[var(--ax-text-primary)] transition-colors hover:border-[var(--ax-border-strong)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="h-10 rounded-full bg-red-600 px-5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? 'Deleting…' : 'Delete Post'}
          </button>
        </div>
      </div>
    </div>
  );
}
