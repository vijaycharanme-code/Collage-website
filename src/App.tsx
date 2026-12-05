import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { LinkProvider } from '@astryxdesign/core/Link';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import {
  ArrowLeft,
  Bookmark,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  FileText,
  LogOut,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { AtAGlanceScroller } from './components/AtAGlanceScroller';
import { AuthGate } from './components/AuthGate';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { DiscoverCard } from './components/DiscoverCard';
import { FilterDrawer } from './components/FilterDrawer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PostDetailModal } from './components/PostDetailModal';
import { StaffComposerModal } from './components/StaffComposerModal';
import { TopHeader } from './components/TopHeader';
import {
  createCampusPost,
  deleteCampusPost,
  exportRegistrationsCsv,
  fetchCampusPosts,
  fetchRegistrations,
  fetchUserBookmarks,
  getCurrentProfile,
  signOutAccount,
  toggleStudentRegistration,
  toggleUserBookmark,
  updateCampusPost,
} from './lib/campusStore';
import {
  CATEGORY_CHIPS,
  getDeadlineMeta,
  type ActiveView,
  type CampusPost,
  type CategoryFilter,
  type Department,
  type EventMode,
  type FeedFilters,
  type PostInput,
  type PostRegistration,
  type SortOption,
  type UserProfile,
} from './types/campus';

const THEME_STORAGE_KEY = 'hits_campus_theme';

const INITIAL_FILTERS: FeedFilters = {
  category: 'for-you',
  mode: 'All',
  department: 'All',
  sort: 'pinned-latest',
  search: '',
};

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [posts, setPosts] = useState<CampusPost[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [registrations, setRegistrations] = useState<PostRegistration[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('discover');
  const [filters, setFilters] = useState<FeedFilters>(INITIAL_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CampusPost | null>(null);
  const [postToDelete, setPostToDelete] = useState<CampusPost | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  // Sync html.dark class + data-theme attribute + localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  // Initial auth check
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const current = await getCurrentProfile();
        if (active) setProfile(current);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load campus posts, bookmarks & registrations when authenticated
  const loadPortalData = useCallback(async (user: UserProfile) => {
    setDataLoading(true);
    try {
      const [loadedPosts, loadedBookmarks, loadedRegistrations] = await Promise.all([
        fetchCampusPosts(),
        fetchUserBookmarks(user.id),
        fetchRegistrations(),
      ]);
      setPosts(loadedPosts);
      setBookmarks(loadedBookmarks);
      setRegistrations(loadedRegistrations);

      // Deep-link support (?post=<id>)
      const params = new URLSearchParams(window.location.search);
      const sharedId = params.get('post');
      if (sharedId && loadedPosts.some((p) => p.id === sharedId)) {
        setSelectedPostId(sharedId);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      void loadPortalData(profile);
    } else {
      setPosts([]);
      setBookmarks([]);
      setRegistrations([]);
      setSelectedPostId(null);
      setActiveView('discover');
    }
  }, [profile, loadPortalData]);

  // Global keyboard shortcuts: '/' focuses search, 'Esc' closes modals or clears search
  useEffect(() => {
    if (!profile) return;

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTypingField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isTypingField && !composerOpen && !selectedPostId && !filterDrawerOpen) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (postToDelete) {
          setPostToDelete(null);
        } else if (composerOpen) {
          setComposerOpen(false);
          setEditingPost(null);
        } else if (selectedPostId) {
          setSelectedPostId(null);
        } else if (filterDrawerOpen) {
          setFilterDrawerOpen(false);
        } else if (mobileProfileOpen) {
          setMobileProfileOpen(false);
        } else if (filters.search) {
          setFilters((prev) => ({ ...prev, search: '' }));
          searchInputRef.current?.blur();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile, composerOpen, selectedPostId, filterDrawerOpen, postToDelete, mobileProfileOpen, filters.search]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.mode !== 'All') count += 1;
    if (filters.department !== 'All') count += 1;
    if (filters.sort !== 'pinned-latest') count += 1;
    return count;
  }, [filters.mode, filters.department, filters.sort]);

  const registrationCountByPost = useMemo(() => {
    const map = new Map<string, number>();
    for (const reg of registrations) {
      map.set(reg.post_id, (map.get(reg.post_id) || 0) + 1);
    }
    return map;
  }, [registrations]);

  const userRegisteredPostIds = useMemo(() => {
    if (!profile) return new Set<string>();
    return new Set(
      registrations.filter((r) => r.user_id === profile.id).map((r) => r.post_id)
    );
  }, [registrations, profile]);

  const bookmarkedSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const myPostsCount = useMemo(() => {
    if (!profile) return 0;
    return posts.filter(
      (p) => p.author_id === profile.id || p.author_email?.toLowerCase() === profile.email.toLowerCase()
    ).length;
  }, [posts, profile]);

  const visiblePosts = useMemo(() => {
    let list = [...posts];

    if (activeView === 'saved') {
      list = list.filter((p) => bookmarkedSet.has(p.id));
    } else if (activeView === 'rsvps') {
      list = list.filter((p) => userRegisteredPostIds.has(p.id));
    } else if (activeView === 'my-posts' && profile) {
      list = list.filter(
        (p) =>
          p.author_id === profile.id ||
          p.author_email?.toLowerCase() === profile.email.toLowerCase()
      );
    }

    if (activeView === 'discover' && filters.category !== 'for-you') {
      list = list.filter((p) => p.category === filters.category);
    }

    if (filters.mode !== 'All') {
      list = list.filter((p) => p.mode === filters.mode);
    }

    if (filters.department !== 'All') {
      list = list.filter(
        (p) => p.department === filters.department || p.department === 'All Departments'
      );
    }

    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter((p) => {
        const haystack = [
          p.title,
          p.description,
          p.venue,
          p.department,
          p.author_name,
          p.highlight,
          p.mode,
          ...p.campus_chips,
          ...p.tags,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }

    list.sort((a, b) => {
      if (filters.sort === 'closing-soonest') {
        const da = getDeadlineMeta(a.deadline);
        const db = getDeadlineMeta(b.deadline);
        if (da.isClosed !== db.isClosed) return da.isClosed ? 1 : -1;
        return da.daysLeft - db.daysLeft;
      }
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [posts, activeView, bookmarkedSet, userRegisteredPostIds, profile, filters]);

  const selectedPost = useMemo(
    () => (selectedPostId ? posts.find((p) => p.id === selectedPostId) || null : null),
    [posts, selectedPostId]
  );

  // Handlers
  function handleResetHome() {
    setActiveView('discover');
    setFilters(INITIAL_FILTERS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleToggleBookmark(postId: string) {
    if (!profile) return;
    const wasBookmarked = bookmarkedSet.has(postId);
    const updated = await toggleUserBookmark(profile.id, postId);
    setBookmarks(updated);
    showToast(wasBookmarked ? 'Removed from saved' : 'Saved to your bookmarks');
  }

  async function handleToggleRsvp(post: CampusPost) {
    if (!profile) return;
    const result = await toggleStudentRegistration(post.id, profile);
    setRegistrations(result.registrations);
    showToast(
      result.registered
        ? `Registered for ${post.title.slice(0, 42)}${post.title.length > 42 ? '…' : ''}`
        : 'Registration cancelled'
    );
  }

  async function handleSharePost(post: CampusPost) {
    const shareUrl = `${window.location.origin}${window.location.pathname}?post=${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Post link copied to clipboard');
    } catch {
      showToast('Link ready in address bar');
    }
  }

  async function handleSavePost(input: PostInput, editingId?: string) {
    if (!profile || profile.role !== 'staff') return;
    if (editingId) {
      const updated = await updateCampusPost(editingId, input);
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast('Campus update saved');
    } else {
      const created = await createCampusPost(input, profile);
      setPosts((prev) => [created, ...prev]);
      setActiveView('discover');
      setFilters((prev) => ({ ...prev, category: 'for-you' }));
      showToast('Published to HITS Campus Discover feed');
    }
    setEditingPost(null);
  }

  async function handleTogglePin(post: CampusPost) {
    if (!profile || profile.role !== 'staff') return;
    const updated = await updateCampusPost(post.id, { pinned: !post.pinned });
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(updated.pinned ? 'Pinned to top of Discover feed' : 'Unpinned from top');
  }

  async function handleConfirmDelete() {
    if (!postToDelete || !profile || profile.role !== 'staff') return;
    setDeleting(true);
    try {
      await deleteCampusPost(postToDelete.id);
      setPosts((prev) => prev.filter((p) => p.id !== postToDelete.id));
      setRegistrations((prev) => prev.filter((r) => r.post_id !== postToDelete.id));
      if (selectedPostId === postToDelete.id) {
        setSelectedPostId(null);
      }
      setPostToDelete(null);
      showToast('Campus update deleted');
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv(post: CampusPost) {
    exportRegistrationsCsv(post, registrations);
    const count = registrations.filter((r) => r.post_id === post.id).length;
    showToast(`Exported ${count} RSVP${count === 1 ? '' : 's'} to CSV`);
  }

  async function handleSignOut() {
    await signOutAccount();
    setProfile(null);
    setMobileProfileOpen(false);
    setFilters(INITIAL_FILTERS);
  }

  const isStaff = profile?.role === 'staff';

  const viewHeading: Record<ActiveView, { title: string; subtitle: string }> = {
    discover: {
      title: 'Discover',
      subtitle: 'Verified hackathons, workshops, and placements across HITS Padur',
    },
    saved: {
      title: 'Saved / Bookmarks',
      subtitle: 'Opportunities you bookmarked for quick reference',
    },
    rsvps: {
      title: 'My Registrations',
      subtitle: 'Events and openings you have registered for',
    },
    'my-posts': {
      title: 'My Published Posts',
      subtitle: 'Announcements published from your faculty account',
    },
  };

  return (
    <Theme theme={neutralTheme} mode={isDark ? 'dark' : 'light'}>
      <LinkProvider component="a">
        {authLoading ? (
          <div className="flex min-h-dvh items-center justify-center bg-[var(--ax-bg-body)] text-sm text-[var(--ax-text-secondary)]">
            Loading HITS Campus Hub…
          </div>
        ) : !profile ? (
          <AuthGate
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onAuthenticated={(user) => {
              setProfile(user);
              showToast(`Signed in as ${user.full_name}`);
            }}
          />
        ) : (
          <div className="min-h-dvh bg-[var(--ax-bg-body)] pb-24 text-[var(--ax-text-primary)] md:pb-14">
            <TopHeader
              profile={profile}
              isDark={isDark}
              searchQuery={filters.search}
              activeFilterCount={activeFilterCount}
              savedCount={bookmarks.length}
              rsvpCount={userRegisteredPostIds.size}
              myPostsCount={myPostsCount}
              activeView={activeView}
              searchInputRef={searchInputRef}
              onSearchChange={(search) => setFilters((prev) => ({ ...prev, search }))}
              onResetHome={handleResetHome}
              onOpenFilters={() => setFilterDrawerOpen(true)}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              onOpenComposer={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
              onSelectView={(view) => {
                setActiveView(view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSignOut={() => void handleSignOut()}
            />

            {/* Centered Google Discover Feed Container */}
            <main className="mx-auto max-w-3xl px-3 pt-5 sm:px-6 sm:pt-6">
              {/* Sub-view Header when viewing Saved, RSVPs, or My Posts */}
              {activeView !== 'discover' && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-5 py-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveView('discover')}
                      aria-label="Back to Discover"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] transition-colors hover:opacity-80"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div>
                      <h1 className="text-lg font-semibold text-[var(--ax-text-primary)]">
                        {viewHeading[activeView].title}
                      </h1>
                      <p className="text-xs text-[var(--ax-text-secondary)]">
                        {viewHeading[activeView].subtitle}
                      </p>
                    </div>
                  </div>
                  {activeView === 'my-posts' && isStaff && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPost(null);
                        setComposerOpen(true);
                      }}
                      className="ax-accent-btn inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>New Update</span>
                    </button>
                  )}
                </div>
              )}

              {/* At a Glance Urgency Scroller (on Discover home) */}
              {activeView === 'discover' && !filters.search.trim() && (
                <AtAGlanceScroller
                  posts={posts}
                  onSelectPost={(post) => setSelectedPostId(post.id)}
                />
              )}

              {/* Swipeable Category Chips Bar (Discover view) */}
              {activeView === 'discover' && (
                <div
                  className="no-scrollbar -mx-3 mb-5 flex items-center gap-2 overflow-x-auto px-3 py-1 sm:-mx-0 sm:px-0"
                  role="tablist"
                  aria-label="Campus categories"
                >
                  {CATEGORY_CHIPS.map((chip) => {
                    const active = filters.category === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            category: chip.id as CategoryFilter,
                          }))
                        }
                        className={`min-h-[40px] shrink-0 rounded-full border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                            : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Filters Strip */}
              {(activeFilterCount > 0 || filters.search.trim()) && (
                <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[var(--ax-text-secondary)]">Active:</span>
                  {filters.search.trim() && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 font-medium text-blue-600 dark:text-blue-400"
                    >
                      <span>“{filters.search.trim()}”</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {filters.mode !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, mode: 'All' }))}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 font-medium text-blue-600 dark:text-blue-400"
                    >
                      <span>{filters.mode}</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {filters.department !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, department: 'All' }))}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 font-medium text-blue-600 dark:text-blue-400"
                    >
                      <span>{filters.department}</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {filters.sort !== 'pinned-latest' && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, sort: 'pinned-latest' }))
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 font-medium text-blue-600 dark:text-blue-400"
                    >
                      <span>Closing Soonest</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="ml-auto inline-flex items-center gap-1 font-medium text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Clear all</span>
                  </button>
                </div>
              )}

              {/* Editorial Discover Feed */}
              {dataLoading ? (
                <div className="space-y-5">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="ax-card-static overflow-hidden rounded-3xl animate-pulse"
                    >
                      <div className="aspect-[16/9] w-full bg-[var(--ax-bg-subtle)]" />
                      <div className="space-y-3 p-6">
                        <div className="h-5 w-3/4 rounded-full bg-[var(--ax-bg-subtle)]" />
                        <div className="h-4 w-full rounded-full bg-[var(--ax-bg-subtle)]" />
                        <div className="h-4 w-2/3 rounded-full bg-[var(--ax-bg-subtle)]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visiblePosts.length === 0 ? (
                <div className="ax-card-static flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ax-bg-subtle)] text-[var(--ax-text-secondary)]">
                    {activeView === 'saved' ? (
                      <Bookmark className="h-5 w-5" />
                    ) : activeView === 'rsvps' ? (
                      <CalendarCheck2 className="h-5 w-5" />
                    ) : activeView === 'my-posts' ? (
                      <FileText className="h-5 w-5" />
                    ) : (
                      <Compass className="h-5 w-5" />
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-[var(--ax-text-primary)]">
                    {activeView === 'saved'
                      ? 'No saved posts yet'
                      : activeView === 'rsvps'
                        ? 'No event registrations yet'
                        : activeView === 'my-posts'
                          ? 'No posts published yet'
                          : 'No campus updates match your filters'}
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-[var(--ax-text-secondary)]">
                    {activeView === 'saved'
                      ? 'Tap the bookmark icon on any hackathon, workshop, or opening to save it here.'
                      : activeView === 'rsvps'
                        ? 'Open any event in Discover and tap Register / RSVP to reserve your seat.'
                        : activeView === 'my-posts'
                          ? 'Publish an announcement manually or paste a hackathon portal link to auto-fill.'
                          : 'Try broadening your search terms, switching categories, or resetting active filters.'}
                  </p>
                  <div className="mt-5 flex items-center gap-2.5">
                    {activeView !== 'discover' ? (
                      <button
                        type="button"
                        onClick={() => setActiveView('discover')}
                        className="ax-accent-btn h-10 rounded-full px-5 text-sm font-medium"
                      >
                        Browse Discover Feed
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setFilters(INITIAL_FILTERS)}
                        className="ax-accent-btn h-10 rounded-full px-5 text-sm font-medium"
                      >
                        Reset All Filters
                      </button>
                    )}
                    {activeView === 'my-posts' && isStaff && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPost(null);
                          setComposerOpen(true);
                        }}
                        className="h-10 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-5 text-sm font-medium text-[var(--ax-text-primary)]"
                      >
                        + Publish
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <section aria-label="Campus Discover Feed" className="space-y-5">
                  {visiblePosts.map((post) => {
                    const canManage = isStaff;
                    return (
                      <DiscoverCard
                        key={post.id}
                        post={post}
                        isBookmarked={bookmarkedSet.has(post.id)}
                        isRegistered={userRegisteredPostIds.has(post.id)}
                        registrationCount={registrationCountByPost.get(post.id) || 0}
                        canManage={canManage}
                        onOpenDetail={(item) => setSelectedPostId(item.id)}
                        onToggleBookmark={(id) => void handleToggleBookmark(id)}
                        onShare={(item) => void handleSharePost(item)}
                        onTogglePin={(item) => void handleTogglePin(item)}
                        onEdit={(item) => {
                          setEditingPost(item);
                          setComposerOpen(true);
                        }}
                        onRequestDelete={(item) => setPostToDelete(item)}
                      />
                    );
                  })}
                </section>
              )}

              {/* Quiet Editorial Footer */}
              <footer className="mt-10 border-t border-[var(--ax-border)] pt-6 text-center text-xs text-[var(--ax-text-secondary)]">
                HITS Campus Hub · Hindustan Institute of Technology &amp; Science, Padur, Chennai
              </footer>
            </main>

            {/* Mobile Fixed Bottom Navigation */}
            <MobileBottomNav
              profile={profile}
              activeView={activeView}
              onSelectView={(view) => {
                setActiveView(view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenComposer={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
              onOpenProfileSheet={() => setMobileProfileOpen(true)}
            />

            {/* Slide-Over Filter Drawer */}
            <FilterDrawer
              open={filterDrawerOpen}
              filters={filters}
              onClose={() => setFilterDrawerOpen(false)}
              onChangeMode={(mode: 'All' | EventMode) =>
                setFilters((prev) => ({ ...prev, mode }))
              }
              onChangeDepartment={(department: 'All' | Department) =>
                setFilters((prev) => ({ ...prev, department }))
              }
              onChangeSort={(sort: SortOption) =>
                setFilters((prev) => ({ ...prev, sort }))
              }
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
            />

            {/* Event Detail Modal */}
            <PostDetailModal
              post={selectedPost}
              profile={profile}
              isBookmarked={selectedPost ? bookmarkedSet.has(selectedPost.id) : false}
              registrations={registrations}
              onClose={() => setSelectedPostId(null)}
              onToggleBookmark={(id) => void handleToggleBookmark(id)}
              onToggleRsvp={(item) => void handleToggleRsvp(item)}
              onShare={(item) => void handleSharePost(item)}
              onExportCsv={handleExportCsv}
              onTogglePin={(item) => void handleTogglePin(item)}
              onEdit={(item) => {
                setSelectedPostId(null);
                setEditingPost(item);
                setComposerOpen(true);
              }}
              onRequestDelete={(item) => setPostToDelete(item)}
            />

            {/* Two-Tab Staff Composer Modal (Staff only) */}
            {isStaff && (
              <StaffComposerModal
                open={composerOpen}
                profile={profile}
                editingPost={editingPost}
                onClose={() => {
                  setComposerOpen(false);
                  setEditingPost(null);
                }}
                onSave={handleSavePost}
              />
            )}

            {/* Delete Confirmation Dialog */}
            <ConfirmDeleteModal
              post={postToDelete}
              deleting={deleting}
              onCancel={() => setPostToDelete(null)}
              onConfirm={() => void handleConfirmDelete()}
            />

            {/* Mobile Student Profile Sheet */}
            {mobileProfileOpen && (
              <div
                className="fixed inset-0 z-50 flex items-end justify-center md:hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Account profile"
              >
                <button
                  type="button"
                  aria-label="Close profile sheet"
                  onClick={() => setMobileProfileOpen(false)}
                  className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                />
                <div className="relative z-10 w-full rounded-t-3xl border-t border-[var(--ax-border)] bg-[var(--ax-bg-surface)] p-5 pb-safe shadow-2xl">
                  <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--ax-border-strong)]" />
                  <div className="flex items-center gap-3.5 rounded-2xl bg-[var(--ax-bg-subtle)] p-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ax-accent)] text-sm font-semibold text-[var(--ax-accent-fg)]">
                      {profile.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-[var(--ax-text-primary)]">
                        {profile.full_name}
                      </p>
                      <p className="truncate text-xs text-[var(--ax-text-secondary)]">
                        {profile.email}
                      </p>
                      <p className="mt-1 text-xs text-[var(--ax-text-secondary)]">
                        {profile.department} · {isStaff ? 'Faculty / Staff' : 'Student'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('rsvps');
                        setMobileProfileOpen(false);
                      }}
                      className="flex h-12 w-full items-center justify-between rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-4 text-sm font-medium text-[var(--ax-text-primary)]"
                    >
                      <span>My Registrations</span>
                      <span className="tabular-nums text-[var(--ax-text-secondary)]">
                        {userRegisteredPostIds.size}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('saved');
                        setMobileProfileOpen(false);
                      }}
                      className="flex h-12 w-full items-center justify-between rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-4 text-sm font-medium text-[var(--ax-text-primary)]"
                    >
                      <span>Saved / Bookmarks</span>
                      <span className="tabular-nums text-[var(--ax-text-secondary)]">
                        {bookmarks.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-500/10 text-sm font-medium text-red-600 dark:text-red-400"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Toast Notification */}
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className="fixed bottom-20 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--ax-accent)] px-4 py-2.5 text-xs font-medium text-[var(--ax-accent-fg)] shadow-lg md:bottom-6"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="whitespace-nowrap">{toast}</span>
              </div>
            )}
          </div>
        )}
      </LinkProvider>
    </Theme>
  );
}
