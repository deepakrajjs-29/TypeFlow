import { useState } from 'react';
import { Clock, Play, SlidersHorizontal } from 'lucide-react';
import { AvatarGuide } from '../common/AvatarGuide';
import { PASSAGE_CATEGORIES } from '../../data/passages/passages';
import type {
  CursorStyle,
  PassageCategory,
  PassageDifficulty,
  TestDurationSeconds,
  TypingPreferences,
} from '../../types';

interface DurationOption {
  seconds: TestDurationSeconds;
  label: string;
  description: string;
}

export const DURATION_OPTIONS: DurationOption[] = [
  { seconds: 30, label: '30 Seconds', description: 'Quick warm-up sprint' },
  { seconds: 60, label: '1 Minute', description: 'Standard typing check' },
  { seconds: 120, label: '2 Minutes', description: 'Steady pace & focus' },
  { seconds: 300, label: '5 Minutes', description: 'Extended endurance' },
];

const DIFFICULTIES: { value: PassageDifficulty | 'All'; label: string }[] = [
  { value: 'All', label: 'All Levels' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

interface DurationScreenProps {
  selectedDuration: TestDurationSeconds;
  selectedCategory: PassageCategory | 'All';
  selectedDifficulty: PassageDifficulty | 'All';
  preferences: TypingPreferences;
  onSelectDuration: (duration: TestDurationSeconds) => void;
  onSelectCategory: (category: PassageCategory | 'All') => void;
  onSelectDifficulty: (difficulty: PassageDifficulty | 'All') => void;
  onUpdatePreferences: (prefs: TypingPreferences) => void;
  onStartTest: () => void;
}

export function DurationScreen({
  selectedDuration,
  selectedCategory,
  selectedDifficulty,
  preferences,
  onSelectDuration,
  onSelectCategory,
  onSelectDifficulty,
  onUpdatePreferences,
  onStartTest,
}: DurationScreenProps) {
  const [showPrefs, setShowPrefs] = useState(false);

  const activeOption =
    DURATION_OPTIONS.find((opt) => opt.seconds === selectedDuration) ??
    DURATION_OPTIONS[1];

  return (
    <section
      aria-labelledby="duration-heading"
      className="mx-auto flex w-full max-w-3xl flex-col py-6 sm:py-10"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="mb-8">
          <AvatarGuide message="Choose your time. Let's see how fast you can type!" />
        </div>

        <div className="space-y-2">
          <h1
            id="duration-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Choose your test duration
          </h1>
          <p className="text-base text-slate-600">
            Selected:{' '}
            <span
              className="font-semibold text-blue-600"
              data-testid="selected-duration-label"
            >
              {activeOption.label}
            </span>
          </p>
        </div>

        <div
          className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
          role="group"
          aria-label="Test duration options"
        >
          {DURATION_OPTIONS.map((option) => {
            const isSelected = option.seconds === selectedDuration;
            return (
              <button
                key={option.seconds}
                type="button"
                onClick={() => onSelectDuration(option.seconds)}
                aria-pressed={isSelected}
                className={`flex min-h-[76px] items-center gap-4 rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                  aria-hidden="true"
                >
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-base font-semibold text-slate-900">
                    {option.label}
                  </div>
                  <div className="text-sm text-slate-500">
                    {option.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Category & Difficulty */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="passage-category-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Passage Category
            </label>
            <select
              id="passage-category-select"
              value={selectedCategory}
              onChange={(e) =>
                onSelectCategory(e.target.value as PassageCategory | 'All')
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {PASSAGE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Difficulty
            </span>
            <div
              className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-white p-1"
              role="group"
              aria-label="Passage difficulty"
            >
              {DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff.value;
                return (
                  <button
                    key={diff.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectDifficulty(diff.value)}
                    className={`min-h-[34px] rounded-md px-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Keyboard & Display Preferences Toggle */}
        <div className="mt-4">
          <button
            type="button"
            aria-expanded={showPrefs}
            onClick={() => setShowPrefs((prev) => !prev)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Typing &amp; Keyboard Preferences</span>
          </button>

          {showPrefs && (
            <div className="mt-3 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cursor-style-select"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Cursor Style
                </label>
                <select
                  id="cursor-style-select"
                  value={preferences.cursorStyle}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      cursorStyle: e.target.value as CursorStyle,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  <option value="underline">Underline</option>
                  <option value="block">Block Highlight</option>
                  <option value="bar">Vertical Bar</option>
                </select>
              </div>

              <div className="flex flex-col justify-center gap-2.5 text-sm text-slate-700">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={preferences.soundEnabled}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        soundEnabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Subtle keystroke sound</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={preferences.highlightErrors}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        highlightErrors: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Highlight typing errors</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={preferences.showLiveWpm}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        showLiveWpm: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Show live WPM while typing</span>
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={onStartTest}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-700 active:bg-blue-800 sm:w-auto"
          >
            <Play className="h-5 w-5" aria-hidden="true" />
            <span>Start Test</span>
          </button>
        </div>
      </div>
    </section>
  );
}
