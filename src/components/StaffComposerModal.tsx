import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Pin,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_BANNER_BY_CATEGORY, PRESET_BANNERS } from '../lib/campusPresets';
import { uploadPosterImage } from '../lib/campusStore';
import {
  CAMPUS_CHIPS_OPTIONS,
  CATEGORY_LABELS,
  DEPARTMENTS,
  EVENT_MODES,
  makeExcerpt,
  type CampusPost,
  type Department,
  type EventMode,
  type ParsedLinkResponse,
  type PostCategory,
  type PostInput,
  type UserProfile,
} from '../types/campus';
import { CoverBanner } from './CoverBanner';
import { DiscoverCard } from './DiscoverCard';

interface StaffComposerModalProps {
  open: boolean;
  profile: UserProfile;
  editingPost: CampusPost | null;
  onClose: () => void;
  onSave: (input: PostInput, editingId?: string) => Promise<void>;
}

const CATEGORIES: PostCategory[] = ['hackathon', 'in-college', 'external', 'opening'];

function defaultDeadlineIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
}

export function StaffComposerModal({
  open,
  profile,
  editingPost,
  onClose,
  onSave,
}: StaffComposerModalProps) {
  const [activeTab, setActiveTab] = useState<'link' | 'manual'>('link');
  const [previewMode, setPreviewMode] = useState(false);

  // Smart Auto-Fill state
  const [portalUrlInput, setPortalUrlInput] = useState('');
  const [parsingLink, setParsingLink] = useState(false);
  const [parseStatus, setParseStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // Form fields
  const [category, setCategory] = useState<PostCategory>('hackathon');
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(defaultDeadlineIso());
  const [mode, setMode] = useState<EventMode>('On-Campus');
  const [venue, setVenue] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState<string>(DEFAULT_BANNER_BY_CATEGORY.hackathon);
  const [campusChips, setCampusChips] = useState<string[]>(['OD Approved', 'Free Entry']);
  const [highlight, setHighlight] = useState('');
  const [department, setDepartment] = useState<Department>(profile.department);
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [pinned, setPinned] = useState(false);

  const [moreOpen, setMoreOpen] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    setPreviewMode(false);
    setParseStatus(null);
    setFormError(null);

    if (editingPost) {
      setActiveTab('manual');
      setPortalUrlInput(editingPost.registration_url || '');
      setCategory(editingPost.category);
      setTitle(editingPost.title);
      setDeadline(editingPost.deadline);
      setMode(editingPost.mode);
      setVenue(editingPost.venue);
      setDescription(editingPost.description);
      setCoverImage(editingPost.cover_image || DEFAULT_BANNER_BY_CATEGORY[editingPost.category]);
      setCampusChips(editingPost.campus_chips);
      setHighlight(editingPost.highlight);
      setDepartment(editingPost.department);
      setRegistrationUrl(editingPost.registration_url);
      setTagsInput(editingPost.tags.join(', '));
      setPinned(editingPost.pinned);
      setMoreOpen(Boolean(editingPost.highlight || editingPost.registration_url || editingPost.tags.length));
    } else {
      setActiveTab('link');
      setPortalUrlInput('');
      setCategory('hackathon');
      setTitle('');
      setDeadline(defaultDeadlineIso());
      setMode('On-Campus');
      setVenue('');
      setDescription('');
      setCoverImage(DEFAULT_BANNER_BY_CATEGORY.hackathon);
      setCampusChips(['OD Approved', 'Free Entry']);
      setHighlight('');
      setDepartment(profile.department);
      setRegistrationUrl('');
      setTagsInput('');
      setPinned(false);
      setMoreOpen(false);
    }
  }, [open, editingPost, profile.department]);

  if (!open || profile.role !== 'staff') return null;

  async function handleParseLink() {
    const trimmed = portalUrlInput.trim();
    if (!trimmed) {
      setParseStatus({
        type: 'error',
        message: 'Paste an event or hackathon portal URL (e.g., https://unstop.com/hackathons/...).',
      });
      return;
    }

    setParsingLink(true);
    setParseStatus(null);
    setFormError(null);

    try {
      const response = await fetch('/api/parse-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await response.json()) as ParsedLinkResponse;

      if (!response.ok || data.error) {
        setParseStatus({
          type: 'error',
          message: data.error || 'Could not inspect that URL. Please check the link and try again.',
        });
        return;
      }

      setCategory(data.category);
      setTitle(data.title);
      setDeadline(data.deadline);
      setMode(data.mode);
      setVenue(data.venue);
      setDescription(data.description);
      setHighlight(data.highlight || '');
      setRegistrationUrl(data.registration_url || trimmed);
      setCoverImage(data.cover_image || DEFAULT_BANNER_BY_CATEGORY[data.category]);
      if (data.campus_chips.length > 0) {
        setCampusChips(data.campus_chips);
      }
      if (data.tags.length > 0) {
        setTagsInput(data.tags.join(', '));
      }
      setMoreOpen(true);

      if (data.liveExtracted) {
        setParseStatus({
          type: 'success',
          message:
            data.source === 'microlink'
              ? 'Live metadata imported via portal fallback. Review the pre-filled fields below before publishing.'
              : 'Live metadata extracted from portal! Review the pre-filled fields below before publishing.',
        });
      } else {
        setParseStatus({
          type: 'warning',
          message:
            data.warning ||
            'Target portal blocked automated scraping — filled smart defaults from the URL. Please verify details and pick a banner.',
        });
      }
    } catch {
      setParseStatus({
        type: 'error',
        message: 'Network error while checking link. You can still enter details manually below.',
      });
    } finally {
      setParsingLink(false);
    }
  }

  function handleUrlKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleParseLink();
    }
  }

  async function handleFileSelected(file: File | null) {
    if (!file) return;
    setUploadingPoster(true);
    setFormError(null);
    try {
      const url = await uploadPosterImage(file, profile.id);
      setCoverImage(url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Poster upload failed.');
    } finally {
      setUploadingPoster(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] || null;
    void handleFileSelected(file);
  }

  function toggleChip(chip: string) {
    setCampusChips((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]
    );
  }

  function handleCategorySelect(nextCategory: PostCategory) {
    setCategory(nextCategory);
    const isUsingPreset = PRESET_BANNERS.some((b) => b.url === coverImage);
    if (!coverImage || isUsingPreset) {
      setCoverImage(DEFAULT_BANNER_BY_CATEGORY[nextCategory]);
    }
  }

  const parsedTags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const previewPost: CampusPost = {
    id: editingPost?.id || 'preview-draft',
    title: title.trim() || 'Your Campus Headline Appears Here',
    excerpt: makeExcerpt(
      description.trim() ||
        'Write clear instructions, eligibility, and team guidelines so HITS students can decide and RSVP immediately.'
    ),
    description: description.trim(),
    category,
    mode,
    deadline: deadline || defaultDeadlineIso(),
    venue: venue.trim() || 'Dr. M.G.R. Auditorium, HITS Padur',
    department,
    highlight: highlight.trim(),
    registration_url: registrationUrl.trim(),
    cover_image: coverImage || DEFAULT_BANNER_BY_CATEGORY[category],
    campus_chips: campusChips,
    tags: parsedTags,
    pinned,
    author_id: profile.id,
    author_name: profile.full_name,
    author_email: profile.email,
    created_at: editingPost?.created_at || new Date().toISOString(),
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!title.trim() || !deadline || !venue.trim() || !description.trim()) {
      setFormError('Please fill in Headline, Deadline, Venue / Platform, and Details.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          mode,
          deadline,
          venue: venue.trim(),
          department,
          highlight: highlight.trim(),
          registration_url: registrationUrl.trim(),
          cover_image: coverImage || DEFAULT_BANNER_BY_CATEGORY[category],
          campus_chips: campusChips,
          tags: parsedTags,
          pinned,
        },
        editingPost?.id
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save campus update.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingPost ? 'Edit Campus Update' : 'Publish Campus Update'}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close composer"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
      />

      {/* Modal Container */}
      <div className="relative z-10 flex max-h-[93dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ax-border)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-[var(--ax-text-primary)] sm:text-lg">
              {editingPost ? 'Edit Campus Update' : 'Publish Campus Update'}
            </h2>
            <p className="truncate text-xs text-[var(--ax-text-secondary)]">
              Posting as {profile.full_name} ({profile.department})
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                previewMode
                  ? 'border-blue-600/35 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                  : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
              }`}
            >
              {previewMode ? (
                <>
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ax-bg-subtle)] text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {previewMode ? (
          <div className="flex-1 overflow-y-auto bg-[var(--ax-bg-body)] p-5 sm:p-6">
            <p className="mb-3 text-center text-xs font-medium text-[var(--ax-text-secondary)]">
              Live Discover Card Preview — How students will see this update
            </p>
            <div className="mx-auto max-w-xl">
              <DiscoverCard post={previewPost} previewOnly />
            </div>
          </div>
        ) : (
          <form id="staff-composer-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6">
            {/* Two-Tab Switcher */}
            <div
              className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-[var(--ax-bg-subtle)] p-1"
              role="tablist"
              aria-label="Composer input method"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'link'}
                onClick={() => setActiveTab('link')}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all whitespace-nowrap sm:text-sm ${
                  activeTab === 'link'
                    ? 'bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-xs'
                    : 'text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Paste Portal Link</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'manual'}
                onClick={() => setActiveTab('manual')}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all whitespace-nowrap sm:text-sm ${
                  activeTab === 'manual'
                    ? 'bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-xs'
                    : 'text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Manual / Poster Upload</span>
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-2xl bg-red-500/10 px-3.5 py-3 text-xs font-medium text-red-600 dark:text-red-400"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Tab 1: Smart Auto-Fill Portal Link Panel */}
            {activeTab === 'link' && (
              <div className="mb-5 rounded-2xl border border-blue-600/20 bg-blue-500/5 p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Smart Auto-Fill from External Portal</span>
                </div>
                <p className="mb-3 text-xs text-[var(--ax-text-secondary)]">
                  Paste an Unstop, Devfolio, LinkedIn, Lu.ma, or college event link to auto-fill
                  headline, deadline, mode, banner, and tags.
                </p>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    value={portalUrlInput}
                    onChange={(e) => setPortalUrlInput(e.target.value)}
                    onKeyDown={handleUrlKeyDown}
                    placeholder="https://unstop.com/hackathons/..."
                    aria-label="Portal URL to auto-fill"
                    className="ax-input h-11 flex-1 rounded-full px-4 text-sm"
                  />
                  <button
                    type="button"
                    disabled={parsingLink}
                    onClick={() => void handleParseLink()}
                    className="ax-accent-btn inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium whitespace-nowrap disabled:opacity-60"
                  >
                    {parsingLink ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Checking…</span>
                      </>
                    ) : (
                      <span>Check &amp; Fill</span>
                    )}
                  </button>
                </div>

                {parseStatus && (
                  <div
                    role="status"
                    className={`mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                      parseStatus.type === 'success'
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : parseStatus.type === 'warning'
                          ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                          : 'bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {parseStatus.type === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{parseStatus.message}</span>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Poster Upload Zone + 4 Campus Preset Banners */}
            {activeTab === 'manual' && (
              <div className="mb-5 space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`relative overflow-hidden rounded-2xl border border-dashed transition-colors ${
                    dragActive
                      ? 'border-blue-600 bg-blue-500/10'
                      : 'border-[var(--ax-border-strong)] bg-[var(--ax-bg-subtle)]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => void handleFileSelected(e.target.files?.[0] || null)}
                  />

                  <div className="grid grid-cols-1 items-center gap-3 p-3.5 sm:grid-cols-[160px_1fr]">
                    <div className="overflow-hidden rounded-xl border border-[var(--ax-border)]">
                      <CoverBanner
                        src={coverImage}
                        alt="Selected cover preview"
                        category={category}
                      />
                    </div>
                    <div className="flex flex-col items-start gap-1.5">
                      <p className="text-sm font-semibold text-[var(--ax-text-primary)]">
                        Cover Banner / Event Poster
                      </p>
                      <p className="text-xs text-[var(--ax-text-secondary)]">
                        Drag &amp; drop a PNG, JPG, or WebP banner (up to 5 MB), or pick a campus
                        preset below.
                      </p>
                      <button
                        type="button"
                        disabled={uploadingPoster}
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-3.5 text-xs font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
                      >
                        {uploadingPoster ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Uploading…</span>
                          </>
                        ) : (
                          <>
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload Poster</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Horizontal Strip of 4 Campus Preset Banners */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]">
                    Campus Preset Banners
                  </span>
                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                    {PRESET_BANNERS.map((preset) => {
                      const selected = coverImage === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setCoverImage(preset.url)}
                          className={`group relative w-36 shrink-0 overflow-hidden rounded-2xl border-2 text-left transition-all ${
                            selected
                              ? 'border-blue-600 ring-2 ring-blue-500/25'
                              : 'border-transparent hover:border-[var(--ax-border-strong)]'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="aspect-[16/9] w-full object-cover"
                          />
                          <div className="bg-[var(--ax-bg-subtle)] px-2.5 py-1.5">
                            <span className="block truncate text-[11px] font-medium text-[var(--ax-text-primary)]">
                              {preset.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Core Form Fields */}
            <div className="space-y-4">
              {/* 4-Button Category Selector */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]">
                  Category
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategorySelect(cat)}
                        className={`min-h-[40px] rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                            : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Headline */}
              <div>
                <label
                  htmlFor="composer-title"
                  className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                >
                  Headline *
                </label>
                <input
                  id="composer-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., PROTOTHON 2026 — 24-Hour Campus Hackathon"
                  className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
                />
              </div>

              {/* Deadline + Mode */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="composer-deadline"
                    className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                  >
                    Registration Deadline *
                  </label>
                  <input
                    id="composer-deadline"
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]">
                    Mode *
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {EVENT_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`h-11 rounded-2xl border text-xs font-medium transition-colors whitespace-nowrap ${
                          mode === m
                            ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                            : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Venue / Platform */}
              <div>
                <label
                  htmlFor="composer-venue"
                  className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                >
                  Venue / Platform *
                </label>
                <input
                  id="composer-venue"
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g., Dr. M.G.R. Auditorium, HITS Padur or Unstop Portal"
                  className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
                />
              </div>

              {/* Details & Instructions */}
              <div>
                <label
                  htmlFor="composer-description"
                  className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                >
                  Details &amp; Instructions *
                </label>
                <textarea
                  id="composer-description"
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share tracks, eligibility criteria, team size, reporting time, and OD instructions..."
                  className="ax-input w-full rounded-2xl p-3.5 text-sm leading-relaxed"
                />
              </div>

              {/* 1-Tap Campus Chips */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]">
                  1-Tap Campus Chips
                </span>
                <div className="flex flex-wrap gap-2">
                  {CAMPUS_CHIPS_OPTIONS.map((chip) => {
                    const selected = campusChips.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleChip(chip)}
                        className={`min-h-[36px] rounded-full border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'border-blue-600/35 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                        }`}
                      >
                        {selected ? `✓ ${chip}` : `+ ${chip}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible More Details Accordion */}
              <div className="overflow-hidden rounded-2xl border border-[var(--ax-border)]">
                <button
                  type="button"
                  onClick={() => setMoreOpen((prev) => !prev)}
                  aria-expanded={moreOpen}
                  className="flex min-h-[46px] w-full items-center justify-between bg-[var(--ax-bg-subtle)] px-4 text-left text-xs font-semibold text-[var(--ax-text-primary)]"
                >
                  <span>More Details (Prize / Stipend, Department, Portal Link &amp; Tags)</span>
                  {moreOpen ? (
                    <ChevronUp className="h-4 w-4 text-[var(--ax-text-secondary)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--ax-text-secondary)]" />
                  )}
                </button>

                {moreOpen && (
                  <div className="space-y-3.5 bg-[var(--ax-bg-surface)] p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="composer-highlight"
                          className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                        >
                          Prize / Stipend / Perk Highlight
                        </label>
                        <input
                          id="composer-highlight"
                          type="text"
                          value={highlight}
                          onChange={(e) => setHighlight(e.target.value)}
                          placeholder="e.g., ₹1,00,000 Prize Pool or ₹30,000/mo"
                          className="ax-input h-10 w-full rounded-2xl px-3.5 text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="composer-department"
                          className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                        >
                          Department
                        </label>
                        <select
                          id="composer-department"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value as Department)}
                          className="ax-input h-10 w-full rounded-2xl px-3.5 text-sm"
                        >
                          {DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="composer-reg-url"
                        className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                      >
                        Registration / External Portal URL (optional)
                      </label>
                      <input
                        id="composer-reg-url"
                        type="url"
                        value={registrationUrl}
                        onChange={(e) => setRegistrationUrl(e.target.value)}
                        placeholder="https://unstop.com/..."
                        className="ax-input h-10 w-full rounded-2xl px-3.5 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="composer-tags"
                        className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                      >
                        Custom Tags (comma-separated)
                      </label>
                      <input
                        id="composer-tags"
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="AI & ML, Robotics, Hardware, 24-Hour Sprint"
                        className="ax-input h-10 w-full rounded-2xl px-3.5 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Pin Checkbox */}
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--ax-accent)]"
                />
                <Pin className="h-4 w-4 text-[var(--ax-text-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--ax-text-primary)]">
                  Pin to top of Discover feed
                </span>
              </label>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--ax-border)] bg-[var(--ax-bg-surface)] px-5 py-3.5 pb-safe sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] px-5 text-sm font-medium text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]"
          >
            Cancel
          </button>

          {previewMode ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                const form = document.getElementById('staff-composer-form') as HTMLFormElement | null;
                if (form) {
                  form.requestSubmit();
                } else {
                  setPreviewMode(false);
                }
              }}
              className="ax-accent-btn h-10 rounded-full px-6 text-sm font-medium"
            >
              Back to Edit &amp; Publish
            </button>
          ) : (
            <button
              type="submit"
              form="staff-composer-form"
              disabled={submitting}
              className="ax-accent-btn inline-flex h-10 items-center gap-2 rounded-full px-6 text-sm font-medium disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editingPost ? 'Save Changes' : 'Publish Update'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
