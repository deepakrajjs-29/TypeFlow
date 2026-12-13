import { useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import {
  evaluateCharacters,
  formatTimeRemaining,
} from '../../utils/typingCalculations';
import { playKeyClickSound } from '../../utils/soundFeedback';
import type { Passage, TypingPreferences, TypingTestMetrics } from '../../types';

interface TypingTestScreenProps {
  passage: Passage;
  preferences: TypingPreferences;
  onComplete: (metrics: TypingTestMetrics) => void;
  onRestart: () => void;
  onChangeDuration: () => void;
}

export function TypingTestScreen({
  passage,
  preferences,
  onComplete,
  onRestart,
  onChangeDuration,
}: TypingTestScreenProps) {
  const {
    state,
    metrics,
    isFocused,
    setIsFocused,
    handleInputChange,
    handlePasteAttempt,
    restartWithPassage,
  } = useTypingEngine(passage, onComplete);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const currentCharRef = useRef<HTMLSpanElement>(null);

  const evaluation = useMemo(
    () => evaluateCharacters(state.passage.text, state.typedText),
    [state.passage.text, state.typedText]
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, [passage.id]);

  useEffect(() => {
    if (
      currentCharRef.current &&
      typeof currentCharRef.current.scrollIntoView === 'function'
    ) {
      currentCharRef.current.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [state.typedText.length]);

  const handleRestartClick = () => {
    onRestart();
    inputRef.current?.focus();
  };

  const prevPassageIdRef = useRef(passage.id);
  useEffect(() => {
    if (prevPassageIdRef.current !== passage.id) {
      prevPassageIdRef.current = passage.id;
      restartWithPassage(passage);
    }
  }, [passage, restartWithPassage]);

  const handleTextChange = (nextValue: string) => {
    if (preferences.soundEnabled && nextValue.length > state.typedText.length) {
      const idx = nextValue.length - 1;
      const isErr = nextValue[idx] !== state.passage.text[idx];
      playKeyClickSound(isErr);
    } else if (preferences.soundEnabled && nextValue.length < state.typedText.length) {
      playKeyClickSound(false);
    }
    handleInputChange(nextValue);
  };

  const remainingSeconds = Math.ceil(state.remainingMs / 1000);
  const currentIndex = state.typedText.length;

  const currentCursorClass =
    preferences.cursorStyle === 'block'
      ? 'bg-blue-600 text-white rounded-[2px]'
      : preferences.cursorStyle === 'bar'
        ? 'border-l-2 border-blue-600 bg-blue-50/60 text-slate-900'
        : 'bg-blue-100 text-blue-900 border-b-2 border-blue-600 rounded-[2px]';

  return (
    <section
      aria-labelledby="typing-test-heading"
      className="mx-auto flex w-full max-w-4xl flex-col py-4 sm:py-8"
    >
      {/* Live Performance */}
      <div
        className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5"
        aria-label="Live typing performance"
      >
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            WPM
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums text-slate-900"
            data-testid="live-wpm"
          >
            {preferences.showLiveWpm || state.status === 'completed'
              ? metrics.netWpm
              : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Accuracy
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums text-slate-900"
            data-testid="live-accuracy"
          >
            {state.typedText.length === 0 ? '100%' : `${metrics.accuracy}%`}
          </div>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-blue-700">
            Time Left
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums text-blue-700"
            data-testid="live-timer"
          >
            {formatTimeRemaining(remainingSeconds)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Correct
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums text-emerald-700"
            data-testid="live-correct"
          >
            {evaluation.correctCharacters}
          </div>
        </div>

        <div className="col-span-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:col-span-1">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Incorrect
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums text-red-600"
            data-testid="live-incorrect"
          >
            {evaluation.incorrectCharacters}
          </div>
        </div>
      </div>

      {/* Typing Engine Surface */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1
              id="typing-test-heading"
              className="text-base font-semibold text-slate-900"
            >
              {passage.title}
            </h1>
            <p className="text-xs text-slate-500">
              {state.status === 'idle'
                ? 'Start typing to begin the timer.'
                : state.status === 'running'
                  ? 'Keep typing accurately. Backspace is enabled.'
                  : 'Time is up!'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              {passage.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">
              {passage.difficulty}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              Passage {passage.id}
            </span>
          </div>
        </div>

        <div
          onClick={() => inputRef.current?.focus()}
          className={`relative max-h-[340px] cursor-text overflow-y-auto rounded-xl border p-5 transition-colors sm:p-6 ${
            isFocused
              ? 'border-blue-400 bg-slate-50/40'
              : 'border-slate-300 bg-slate-50'
          }`}
        >
          <label htmlFor="typing-test-input" className="sr-only">
            Type the passage shown on screen
          </label>
          <textarea
            ref={inputRef}
            id="typing-test-input"
            value={state.typedText}
            onChange={(e) => handleTextChange(e.target.value)}
            onPaste={(e) => {
              e.preventDefault();
              handlePasteAttempt();
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            disabled={state.status === 'completed'}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-label="Typing test input"
            className="absolute inset-0 h-full w-full resize-none opacity-0"
          />

          <div
            className="passage-text select-none whitespace-pre-wrap break-words tracking-normal"
            aria-hidden="true"
            data-testid="passage-display"
          >
            {state.passage.text.split('').map((char, index) => {
              const charStatus = evaluation.statuses[index];
              const isCurrent =
                index === currentIndex && state.status !== 'completed';

              let className = 'text-slate-500';
              if (charStatus === 'correct') {
                className = 'text-emerald-700 bg-emerald-50 rounded-[2px]';
              } else if (charStatus === 'incorrect') {
                className = preferences.highlightErrors
                  ? 'text-red-700 bg-red-100 underline decoration-red-500 rounded-[2px]'
                  : 'text-slate-700 rounded-[2px]';
              } else if (isCurrent) {
                className = currentCursorClass;
              }

              return (
                <span
                  key={index}
                  ref={isCurrent ? currentCharRef : undefined}
                  className={className}
                >
                  {char}
                </span>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5 flex min-h-[24px] items-center justify-between text-sm">
          {!isFocused && state.status !== 'completed' ? (
            <span className="font-medium text-blue-700" role="status">
              Typing paused — click the passage above to continue typing.
            </span>
          ) : state.pasteBlockedCount > 0 ? (
            <span className="text-amber-700" role="status">
              Pasting is disabled during typing tests. Please type the passage
              manually.
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Click anywhere on the passage to focus.
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onChangeDuration}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Change Duration</span>
          </button>

          <button
            type="button"
            onClick={handleRestartClick}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restart Test</span>
          </button>
        </div>
      </div>
    </section>
  );
}
