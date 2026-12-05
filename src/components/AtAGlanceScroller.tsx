import { Award, Clock, Pin } from 'lucide-react';
import { CATEGORY_LABELS, getDeadlineMeta, type CampusPost } from '../types/campus';

interface AtAGlanceScrollerProps {
  posts: CampusPost[];
  onSelectPost: (post: CampusPost) => void;
}

export function AtAGlanceScroller({ posts, onSelectPost }: AtAGlanceScrollerProps) {
  const highlights = [...posts]
    .filter((p) => !getDeadlineMeta(p.deadline).isClosed)
    .sort((a, b) => {
      const da = getDeadlineMeta(a.deadline).daysLeft;
      const db = getDeadlineMeta(b.deadline).daysLeft;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return da - db;
    })
    .slice(0, 6);

  if (highlights.length === 0) return null;

  return (
    <section aria-label="At a glance highlights" className="mb-5">
      <div className="mb-2.5 flex items-center justify-between px-0.5">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--ax-text-secondary)]">
          At a glance
        </h2>
        <span className="text-xs text-[var(--ax-text-secondary)] tabular-nums">
          {highlights.length} upcoming
        </span>
      </div>

      <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 sm:-mx-0 sm:px-0">
        {highlights.map((post) => {
          const deadline = getDeadlineMeta(post.deadline);
          return (
            <button
              key={post.id}
              type="button"
              onClick={() => onSelectPost(post)}
              className="ax-card group flex w-[256px] shrink-0 flex-col justify-between rounded-2xl p-3.5 text-left sm:w-[272px]"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
                      deadline.isUrgent
                        ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                        : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {deadline.label}
                  </span>

                  {post.pinned ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ax-text-secondary)]">
                      <Pin className="h-3 w-3" aria-hidden="true" />
                      Pinned
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-[var(--ax-text-secondary)]">
                      {CATEGORY_LABELS[post.category]}
                    </span>
                  )}
                </div>

                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--ax-text-primary)] group-hover:underline">
                  {post.title}
                </h3>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--ax-border)] pt-2.5 text-xs">
                {post.highlight ? (
                  <span className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-emerald-700 dark:text-emerald-400">
                    <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{post.highlight}</span>
                  </span>
                ) : (
                  <span className="truncate text-[var(--ax-text-secondary)]">{post.venue}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
