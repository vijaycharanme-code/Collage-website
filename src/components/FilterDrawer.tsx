import { RotateCcw, X } from 'lucide-react';
import {
  DEPARTMENTS,
  EVENT_MODES,
  type Department,
  type EventMode,
  type FeedFilters,
  type SortOption,
} from '../types/campus';

interface FilterDrawerProps {
  open: boolean;
  filters: FeedFilters;
  onClose: () => void;
  onChangeMode: (mode: 'All' | EventMode) => void;
  onChangeDepartment: (dept: 'All' | Department) => void;
  onChangeSort: (sort: SortOption) => void;
  onResetFilters: () => void;
}

export function FilterDrawer({
  open,
  filters,
  onClose,
  onChangeMode,
  onChangeDepartment,
  onChangeSort,
  onResetFilters,
}: FilterDrawerProps) {
  if (!open) return null;

  const modes: ('All' | EventMode)[] = ['All', ...EVENT_MODES];
  const departments: ('All' | Department)[] = ['All', ...DEPARTMENTS];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Filter campus feed"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close filter drawer"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[var(--ax-border)] bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ax-border)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ax-text-primary)]">
              Filter &amp; Sort
            </h2>
            <p className="text-xs text-[var(--ax-text-secondary)]">
              Refine your HITS Campus Discover stream
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ax-bg-subtle)] text-[var(--ax-text-secondary)] transition-colors hover:text-[var(--ax-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Event Mode */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-[var(--ax-text-secondary)]">
              Participation Mode
            </h3>
            <div className="flex flex-wrap gap-2">
              {modes.map((mode) => {
                const active = filters.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeMode(mode)}
                    className={`min-h-[40px] rounded-full border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                        : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Department */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-[var(--ax-text-secondary)]">
              Department
            </h3>
            <div className="space-y-2">
              {departments.map((dept) => {
                const active = filters.department === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => onChangeDepartment(dept)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl border px-4 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-blue-600/35 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                        : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                    }`}
                  >
                    <span>{dept === 'All' ? 'All Departments (Show Everything)' : dept}</span>
                    {active && <span className="text-xs font-semibold">Active</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort Order */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-[var(--ax-text-secondary)]">
              Sort Order
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  {
                    id: 'pinned-latest',
                    label: 'Pinned & Latest',
                    desc: 'Highlighted campus notices followed by newest posts',
                  },
                  {
                    id: 'closing-soonest',
                    label: 'Closing Soonest',
                    desc: 'Prioritize upcoming registration deadlines first',
                  },
                ] as { id: SortOption; label: string; desc: string }[]
              ).map((option) => {
                const active = filters.sort === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeSort(option.id)}
                    className={`rounded-2xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[var(--ax-accent)] bg-[var(--ax-bg-subtle)]'
                        : 'border-[var(--ax-border)] bg-transparent hover:border-[var(--ax-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--ax-text-primary)]">
                        {option.label}
                      </span>
                      {active && (
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--ax-text-secondary)]">
                      {option.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 border-t border-[var(--ax-border)] px-5 py-4">
          <button
            type="button"
            onClick={onResetFilters}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-sm font-medium text-[var(--ax-text-primary)] transition-colors hover:border-[var(--ax-border-strong)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Filters</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ax-accent-btn h-11 flex-1 rounded-full text-sm font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
