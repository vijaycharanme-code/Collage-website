import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Bookmark,
  CalendarCheck2,
  FileText,
  GraduationCap,
  LogOut,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveView, UserProfile } from '../types/campus';

interface TopHeaderProps {
  profile: UserProfile;
  isDark: boolean;
  searchQuery: string;
  activeFilterCount: number;
  savedCount: number;
  rsvpCount: number;
  myPostsCount: number;
  activeView: ActiveView;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onResetHome: () => void;
  onOpenFilters: () => void;
  onToggleTheme: () => void;
  onOpenComposer: () => void;
  onSelectView: (view: ActiveView) => void;
  onSignOut: () => void;
}

export function TopHeader({
  profile,
  isDark,
  searchQuery,
  activeFilterCount,
  savedCount,
  rsvpCount,
  myPostsCount,
  activeView,
  searchInputRef,
  onSearchChange,
  onResetHome,
  onOpenFilters,
  onToggleTheme,
  onOpenComposer,
  onSelectView,
  onSignOut,
}: TopHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isStaff = profile.role === 'staff';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ax-border)] bg-[var(--ax-bg-surface)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2.5 px-3 sm:h-16 sm:gap-4 sm:px-6">
        {/* Left: Compact HITS Campus Wordmark */}
        <button
          type="button"
          onClick={onResetHome}
          className="flex shrink-0 items-center gap-2 rounded-full py-1 pr-2 text-left transition-opacity hover:opacity-80"
          title="Reset filters to For You"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-[var(--ax-text-primary)] whitespace-nowrap sm:inline">
            HITS Campus
          </span>
        </button>

        {/* Center: Rounded Search Pill + Filter Drawer Trigger */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 max-w-xl">
          <div className="relative flex min-w-0 flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--ax-text-secondary)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search hackathons, events, openings..."
              aria-label="Search hackathons, events, openings"
              className="ax-input h-10 w-full rounded-full pl-10 pr-9 text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--ax-text-secondary)] hover:bg-[var(--ax-bg-surface)] hover:text-[var(--ax-text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              !searchFocused && (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 hidden rounded-md border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ax-text-secondary)] sm:inline-block"
                >
                  /
                </kbd>
              )
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFilters}
            aria-label="Open filters"
            className={`relative flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeFilterCount > 0
                ? 'border-blue-600/30 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-semibold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Right: Theme Toggle, Staff-only +Publish, Profile Avatar Dropdown */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-secondary)] transition-colors hover:border-[var(--ax-border-strong)] hover:text-[var(--ax-text-primary)]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isStaff && (
            <button
              type="button"
              onClick={onOpenComposer}
              className="ax-accent-btn hidden h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium whitespace-nowrap md:inline-flex"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Publish</span>
            </button>
          )}

          {/* Profile Avatar & Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open profile menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ax-border-strong)] bg-[var(--ax-accent)] text-xs font-semibold text-[var(--ax-accent-fg)] transition-transform active:scale-95"
            >
              {profile.initials}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="ax-card-static absolute right-0 mt-2 w-72 origin-top-right rounded-3xl p-2 shadow-[0_14px_36px_rgba(17,18,20,0.14)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.5)]"
              >
                {/* User Identity Header */}
                <div className="rounded-2xl bg-[var(--ax-bg-subtle)] p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--ax-accent)] text-sm font-semibold text-[var(--ax-accent-fg)]">
                      {profile.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--ax-text-primary)]">
                        {profile.full_name}
                      </p>
                      <p className="truncate text-xs text-[var(--ax-text-secondary)]">
                        {profile.email}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-[var(--ax-text-secondary)]">
                      {profile.department}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isStaff
                          ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isStaff ? 'Faculty / Staff' : 'Student'}
                    </span>
                  </div>
                </div>

                {/* Role-Driven Menu Items */}
                <div className="mt-1.5 space-y-0.5">
                  {isStaff ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectView('my-posts');
                        setMenuOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 text-sm font-medium transition-colors ${
                        activeView === 'my-posts'
                          ? 'bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)]'
                          : 'text-[var(--ax-text-primary)] hover:bg-[var(--ax-bg-subtle)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-[var(--ax-text-secondary)]" />
                        <span>My Published Posts</span>
                      </span>
                      <span className="text-xs font-medium text-[var(--ax-text-secondary)] tabular-nums">
                        {myPostsCount}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectView('rsvps');
                        setMenuOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 text-sm font-medium transition-colors ${
                        activeView === 'rsvps'
                          ? 'bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)]'
                          : 'text-[var(--ax-text-primary)] hover:bg-[var(--ax-bg-subtle)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <CalendarCheck2 className="h-4 w-4 text-[var(--ax-text-secondary)]" />
                        <span>My Registrations</span>
                      </span>
                      <span className="text-xs font-medium text-[var(--ax-text-secondary)] tabular-nums">
                        {rsvpCount}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectView('saved');
                      setMenuOpen(false);
                    }}
                    className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 text-sm font-medium transition-colors ${
                      activeView === 'saved'
                        ? 'bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)]'
                        : 'text-[var(--ax-text-primary)] hover:bg-[var(--ax-bg-subtle)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Bookmark className="h-4 w-4 text-[var(--ax-text-secondary)]" />
                      <span>Saved / Bookmarks</span>
                    </span>
                    <span className="text-xs font-medium text-[var(--ax-text-secondary)] tabular-nums">
                      {savedCount}
                    </span>
                  </button>

                  <div className="my-1 border-t border-[var(--ax-border)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
