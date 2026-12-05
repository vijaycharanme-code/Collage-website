import { useState } from 'react';
import {
  Award,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Pin,
  PinOff,
  Share2,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatRelativeTime,
  getDeadlineMeta,
  isSafeExternalUrl,
  type CampusPost,
  type PostRegistration,
  type UserProfile,
} from '../types/campus';
import { CoverBanner } from './CoverBanner';

interface PostDetailModalProps {
  post: CampusPost | null;
  profile: UserProfile;
  isBookmarked: boolean;
  registrations: PostRegistration[];
  onClose: () => void;
  onToggleBookmark: (postId: string) => void;
  onToggleRsvp: (post: CampusPost) => void;
  onShare: (post: CampusPost) => void;
  onExportCsv: (post: CampusPost) => void;
  onTogglePin: (post: CampusPost) => void;
  onEdit: (post: CampusPost) => void;
  onRequestDelete: (post: CampusPost) => void;
}

export function PostDetailModal({
  post,
  profile,
  isBookmarked,
  registrations,
  onClose,
  onToggleBookmark,
  onToggleRsvp,
  onShare,
  onExportCsv,
  onTogglePin,
  onEdit,
  onRequestDelete,
}: PostDetailModalProps) {
  const [showRoster, setShowRoster] = useState(false);

  if (!post) return null;

  const isStaff = profile.role === 'staff';
  const postRegs = registrations.filter((r) => r.post_id === post.id);
  const isRegistered = postRegs.some((r) => r.user_id === profile.id);
  const deadline = getDeadlineMeta(post.deadline);
  const hasSafePortal = isSafeExternalUrl(post.registration_url);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close detail modal"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
      />

      {/* Modal Container */}
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-2xl sm:rounded-3xl">
        {/* Mobile grab indicator */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-[var(--ax-border-strong)]" />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Banner */}
          <div className="relative bg-[var(--ax-bg-subtle)]">
            <CoverBanner src={post.cover_image} alt={post.title} category={post.category} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent"
            />

            <div className="absolute left-4 top-4 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-zinc-900/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {CATEGORY_LABELS[post.category]}
              </span>
              <span className="rounded-full bg-zinc-900/75 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {post.mode}
              </span>
              {post.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/90 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  <Pin className="h-3 w-3" />
                  Pinned
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900/75 text-white backdrop-blur-sm transition-colors hover:bg-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* Headline & Deadline */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tabular-nums ${
                    deadline.isClosed
                      ? 'bg-[var(--ax-bg-subtle)] text-[var(--ax-text-secondary)]'
                      : deadline.isUrgent
                        ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                        : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {deadline.label} · {deadline.formattedDate}
                </span>

                <span className="inline-flex items-center gap-1 text-xs text-[var(--ax-text-secondary)] tabular-nums">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {postRegs.length} registered
                </span>
              </div>

              <h2 className="text-balance text-xl font-semibold leading-snug tracking-tight text-[var(--ax-text-primary)] sm:text-2xl">
                {post.title}
              </h2>
            </div>

            {/* Highlight / Perk Callout */}
            {post.highlight && (
              <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 px-4 py-3 text-emerald-700 dark:text-emerald-400">
                <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-medium opacity-80">Highlight / Perk</p>
                  <p className="text-sm font-semibold">{post.highlight}</p>
                </div>
              </div>
            )}

            {/* Structured Logistics */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] p-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ax-text-secondary)]" />
                <div>
                  <p className="text-[11px] font-medium text-[var(--ax-text-secondary)]">
                    Venue / Platform
                  </p>
                  <p className="text-sm font-medium text-[var(--ax-text-primary)]">{post.venue}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ax-text-secondary)]" />
                <div>
                  <p className="text-[11px] font-medium text-[var(--ax-text-secondary)]">
                    Department &amp; Coordinator
                  </p>
                  <p className="text-sm font-medium text-[var(--ax-text-primary)]">
                    {post.department} · {post.author_name}
                  </p>
                  <p className="text-xs text-[var(--ax-text-secondary)]">
                    Posted {formatRelativeTime(post.created_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Full Description */}
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-[var(--ax-text-secondary)]">
                Details &amp; Instructions
              </h3>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-[var(--ax-text-primary)]">
                {post.description}
              </p>
            </div>

            {/* Campus Chips & Tags */}
            {(post.campus_chips.length > 0 || post.tags.length > 0) && (
              <div className="space-y-2.5 border-t border-[var(--ax-border)] pt-4">
                {post.campus_chips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.campus_chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--ax-text-primary)]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}
                {post.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ax-text-secondary)]">
                    {post.tags.map((tag, idx) => (
                      <span key={`${tag}-${idx}`} className="inline-flex items-center gap-2">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>#{tag.replace(/^#/, '')}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Staff-Only RSVP Summary & CSV Export */}
            {isStaff && (
              <div className="rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ax-text-primary)] tabular-nums">
                      {postRegs.length} Student RSVP{postRegs.length === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-[var(--ax-text-secondary)]">
                      Download verified attendance roster as CSV
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {postRegs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowRoster((prev) => !prev)}
                        className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-3.5 text-xs font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                      >
                        <span>{showRoster ? 'Hide List' : 'View List'}</span>
                        {showRoster ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onExportCsv(post)}
                      className="ax-accent-btn inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export RSVPs (CSV)</span>
                    </button>
                  </div>
                </div>

                {showRoster && postRegs.length > 0 && (
                  <div className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] divide-y divide-[var(--ax-border)]">
                    {postRegs.map((reg) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--ax-text-primary)]">
                            {reg.student_name}
                          </p>
                          <p className="truncate text-[var(--ax-text-secondary)]">
                            {reg.student_email} · {reg.department}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-[var(--ax-text-secondary)] tabular-nums">
                          {formatRelativeTime(reg.registered_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-5 py-3.5 pb-safe sm:px-6">
          {!isStaff ? (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(post.id)}
                  className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${
                    isBookmarked
                      ? 'border-blue-600/35 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                      : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                  <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShare(post)}
                  aria-label="Share link"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                {hasSafePortal && (
                  <a
                    href={post.registration_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-4 text-sm font-medium text-[var(--ax-text-primary)] transition-colors hover:border-[var(--ax-border-strong)] whitespace-nowrap"
                  >
                    <span>External Portal</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  disabled={deadline.isClosed && !isRegistered}
                  onClick={() => onToggleRsvp(post)}
                  className={`inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-medium transition-all whitespace-nowrap disabled:opacity-50 ${
                    isRegistered
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'ax-accent-btn'
                  }`}
                >
                  {isRegistered ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Registered ({postRegs.length})</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" />
                      <span>Register / RSVP</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onTogglePin(post)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-3.5 text-xs font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                >
                  {post.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                  <span>{post.pinned ? 'Unpin' : 'Pin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-3.5 text-xs font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(post)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-500/10 px-3.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {hasSafePortal && (
                  <a
                    href={post.registration_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-3.5 text-xs font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                  >
                    <span>Open Portal</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onShare(post)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                  aria-label="Copy link"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
