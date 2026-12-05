import { Bookmark, CalendarCheck2, Compass, FileText, PlusCircle, User } from 'lucide-react';
import type { ActiveView, UserProfile } from '../types/campus';

interface MobileBottomNavProps {
  profile: UserProfile;
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onOpenComposer: () => void;
  onOpenProfileSheet: () => void;
}

export function MobileBottomNav({
  profile,
  activeView,
  onSelectView,
  onOpenComposer,
  onOpenProfileSheet,
}: MobileBottomNavProps) {
  const isStaff = profile.role === 'staff';

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--ax-border)] bg-[var(--ax-bg-surface)]/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-[58px] grid-cols-4 items-center">
        <button
          type="button"
          onClick={() => onSelectView('discover')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
            activeView === 'discover'
              ? 'text-[var(--ax-text-primary)]'
              : 'text-[var(--ax-text-secondary)]'
          }`}
        >
          <Compass className="h-5 w-5" strokeWidth={activeView === 'discover' ? 2.25 : 1.75} />
          <span className="text-[10px] font-medium">Discover</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('saved')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
            activeView === 'saved'
              ? 'text-[var(--ax-text-primary)]'
              : 'text-[var(--ax-text-secondary)]'
          }`}
        >
          <Bookmark className="h-5 w-5" strokeWidth={activeView === 'saved' ? 2.25 : 1.75} />
          <span className="text-[10px] font-medium">Saved</span>
        </button>

        {isStaff ? (
          <button
            type="button"
            onClick={() => onSelectView('my-posts')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeView === 'my-posts'
                ? 'text-[var(--ax-text-primary)]'
                : 'text-[var(--ax-text-secondary)]'
            }`}
          >
            <FileText className="h-5 w-5" strokeWidth={activeView === 'my-posts' ? 2.25 : 1.75} />
            <span className="text-[10px] font-medium">My Posts</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectView('rsvps')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeView === 'rsvps'
                ? 'text-[var(--ax-text-primary)]'
                : 'text-[var(--ax-text-secondary)]'
            }`}
          >
            <CalendarCheck2
              className="h-5 w-5"
              strokeWidth={activeView === 'rsvps' ? 2.25 : 1.75}
            />
            <span className="text-[10px] font-medium">My RSVPs</span>
          </button>
        )}

        {isStaff ? (
          <button
            type="button"
            onClick={onOpenComposer}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-blue-600 dark:text-blue-400"
          >
            <PlusCircle className="h-5 w-5" strokeWidth={2} />
            <span className="text-[10px] font-semibold">Publish</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenProfileSheet}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]"
          >
            <User className="h-5 w-5" strokeWidth={1.75} />
            <span className="text-[10px] font-medium">Profile</span>
          </button>
        )}
      </div>
    </nav>
  );
}
