import {
  Award,
  Bookmark,
  CheckCircle2,
  MapPin,
  Pencil,
  Pin,
  PinOff,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatRelativeTime,
  getDeadlineMeta,
  type CampusPost,
} from '../types/campus';
import { CoverBanner } from './CoverBanner';

interface DiscoverCardProps {
  post: CampusPost;
  isBookmarked?: boolean;
  isRegistered?: boolean;
  registrationCount?: number;
  canManage?: boolean;
  previewOnly?: boolean;
  onOpenDetail?: (post: CampusPost) => void;
  onToggleBookmark?: (postId: string) => void;
  onShare?: (post: CampusPost) => void;
  onTogglePin?: (post: CampusPost) => void;
  onEdit?: (post: CampusPost) => void;
  onRequestDelete?: (post: CampusPost) => void;
}

export function DiscoverCard({
  post,
  isBookmarked = false,
  isRegistered = false,
  registrationCount = 0,
  canManage = false,
  previewOnly = false,
  onOpenDetail,
  onToggleBookmark,
  onShare,
  onTogglePin,
  onEdit,
  onRequestDelete,
}: DiscoverCardProps) {
  const deadline = getDeadlineMeta(post.deadline);

  return (
    <article className="ax-card overflow-hidden rounded-3xl">
      {/* Clickable Cover & Editorial Content */}
      <div
        role={previewOnly ? undefined : 'button'}
        tabIndex={previewOnly ? undefined : 0}
        onClick={() => !previewOnly && onOpenDetail?.(post)}
        onKeyDown={(e) => {
          if (!previewOnly && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpenDetail?.(post);
          }
        }}
        className={previewOnly ? '' : 'cursor-pointer focus-visible:outline-none'}
      >
        {/* 16:9 Cover Banner */}
        <div className="relative overflow-hidden bg-[var(--ax-bg-subtle)]">
          <CoverBanner
            src={post.cover_image}
            alt={post.title}
            category={post.category}
            className="transition-transform duration-300 ease-out group-hover:scale-[1.015]"
          />

          {/* Subtle top scrim for overlay legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 via-black/20 to-transparent"
          />

          {/* Top-Left Category + Pinned */}
          <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-zinc-900/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {CATEGORY_LABELS[post.category]}
            </span>
            {post.pinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/90 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                <Pin className="h-3 w-3" aria-hidden="true" />
                Pinned
              </span>
            )}
          </div>

          {/* Top-Right Deadline Countdown */}
          <div className="absolute right-3.5 top-3.5">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm tabular-nums ${
                deadline.isClosed
                  ? 'bg-zinc-900/80 text-zinc-200'
                  : deadline.isUrgent
                    ? 'bg-red-600/90 text-white'
                    : 'bg-zinc-900/80 text-white'
              }`}
            >
              {deadline.label}
            </span>
          </div>
        </div>

        {/* Editorial Body */}
        <div className="px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5">
          <h3 className="line-clamp-2 text-balance text-lg font-semibold leading-snug tracking-tight text-[var(--ax-text-primary)]">
            {post.title || 'Untitled Campus Update'}
          </h3>

          <p className="ax-text-secondary mt-2 line-clamp-2 text-sm leading-relaxed">
            {post.excerpt || post.description}
          </p>

          {/* Highlight / Perk + Registered indicator */}
          {(post.highlight || isRegistered) && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {post.highlight && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{post.highlight}</span>
                </span>
              )}
              {isRegistered && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Registered</span>
                </span>
              )}
            </div>
          )}

          {/* Venue, Mode & Quick Tags (quiet editorial metadata) */}
          <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ax-text-secondary)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--ax-text-primary)]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ax-text-secondary)]" aria-hidden="true" />
              <span className="truncate max-w-[240px] sm:max-w-[340px]">{post.venue}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{post.mode}</span>
            {registrationCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {registrationCount} RSVP{registrationCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>

          {(post.campus_chips.length > 0 || post.tags.length > 0) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ax-text-secondary)]">
              {[...post.campus_chips, ...post.tags].slice(0, 5).map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Card Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ax-border)] px-5 py-3 sm:px-6">
        <div className="min-w-0 flex items-center gap-1.5 text-xs text-[var(--ax-text-secondary)]">
          <span className="truncate font-medium text-[var(--ax-text-primary)]">
            {post.department}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{post.author_name}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 tabular-nums">{formatRelativeTime(post.created_at)}</span>
        </div>

        {!previewOnly && (
          <div className="flex shrink-0 items-center gap-1">
            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => onTogglePin?.(post)}
                  title={post.pinned ? 'Unpin post' : 'Pin to top'}
                  aria-label={post.pinned ? 'Unpin post' : 'Pin to top'}
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    post.pinned
                      ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                      : 'text-[var(--ax-text-secondary)] hover:bg-[var(--ax-bg-subtle)] hover:text-[var(--ax-text-primary)]'
                  }`}
                >
                  {post.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(post)}
                  title="Edit post"
                  aria-label="Edit post"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ax-text-secondary)] transition-colors hover:bg-[var(--ax-bg-subtle)] hover:text-[var(--ax-text-primary)]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete?.(post)}
                  title="Delete post"
                  aria-label="Delete post"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ax-text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <span className="mx-0.5 h-4 w-px bg-[var(--ax-border)]" aria-hidden="true" />
              </>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark?.(post.id)}
              title={isBookmarked ? 'Remove bookmark' : 'Save post'}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Save post'}
              aria-pressed={isBookmarked}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isBookmarked
                  ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                  : 'text-[var(--ax-text-secondary)] hover:bg-[var(--ax-bg-subtle)] hover:text-[var(--ax-text-primary)]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              onClick={() => onShare?.(post)}
              title="Copy link"
              aria-label="Copy link"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ax-text-secondary)] transition-colors hover:bg-[var(--ax-bg-subtle)] hover:text-[var(--ax-text-primary)]"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
