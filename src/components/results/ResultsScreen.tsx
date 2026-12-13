import { Award, BarChart3, Clock, Home, RotateCcw } from 'lucide-react';
import { AvatarGuide } from '../common/AvatarGuide';
import type { AttemptComparison } from '../../utils/analytics';
import type { TestDurationSeconds, TypingTestMetrics } from '../../types';

interface ResultsScreenProps {
  metrics: TypingTestMetrics;
  comparison?: AttemptComparison | null;
  onTryAgain: () => void;
  onChooseDuration: () => void;
  onReturnWelcome: () => void;
  onOpenAnalytics: () => void;
}

function formatDurationLabel(seconds: TestDurationSeconds): string {
  if (seconds < 60) return `${seconds} Seconds`;
  const minutes = seconds / 60;
  return minutes === 1 ? '1 Minute' : `${minutes} Minutes`;
}

export function ResultsScreen({
  metrics,
  comparison,
  onTryAgain,
  onChooseDuration,
  onReturnWelcome,
  onOpenAnalytics,
}: ResultsScreenProps) {
  const resultCards = [
    {
      label: 'Net WPM',
      value: String(metrics.netWpm),
      highlight: true,
    },
    {
      label: 'Raw WPM',
      value: String(metrics.rawWpm),
      highlight: false,
    },
    {
      label: 'Accuracy',
      value: `${metrics.accuracy}%`,
      highlight: true,
    },
    {
      label: 'Total Characters',
      value: String(metrics.totalTypedCharacters),
      highlight: false,
    },
    {
      label: 'Correct Characters',
      value: String(metrics.correctCharacters),
      highlight: false,
    },
    {
      label: 'Incorrect Characters',
      value: String(metrics.incorrectCharacters),
      highlight: false,
    },
    {
      label: 'Test Duration',
      value: formatDurationLabel(metrics.durationSeconds),
      highlight: false,
    },
  ];

  const total = Math.max(1, metrics.totalTypedCharacters);
  const correctPct = Math.round((metrics.correctCharacters / total) * 100);
  const incorrectPct = 100 - correctPct;

  return (
    <section
      aria-labelledby="results-heading"
      className="mx-auto flex w-full max-w-3xl flex-col py-6 sm:py-10"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="mb-8">
          <AvatarGuide message="Great effort! Let's see how you performed. Ready for another round?" />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h1
              id="results-heading"
              className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            >
              Test Results
            </h1>
            <p className="text-base text-slate-600">
              Here is your complete typing performance summary.
            </p>
          </div>

          {comparison && (
            <div className="flex flex-wrap gap-2">
              {comparison.isNewBestWpm && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  New Personal Best WPM
                </span>
              )}
              {comparison.wpmDeltaFromPrevious !== null && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                  {comparison.wpmDeltaFromPrevious >= 0
                    ? `+${comparison.wpmDeltaFromPrevious}`
                    : comparison.wpmDeltaFromPrevious}{' '}
                  WPM vs previous
                </span>
              )}
            </div>
          )}
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {resultCards.map((card) => (
            <div
              key={card.label}
              className={`rounded-xl border p-4 ${
                card.highlight
                  ? 'border-blue-200 bg-blue-50/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {card.label}
              </dt>
              <dd
                className={`mt-1.5 text-2xl font-bold tabular-nums ${
                  card.highlight ? 'text-blue-700' : 'text-slate-900'
                }`}
              >
                {card.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Character Accuracy Breakdown */}
        {metrics.totalTypedCharacters > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-600">
              <span>Character Accuracy Breakdown</span>
              <span>
                {metrics.correctCharacters} correct · {metrics.incorrectCharacters}{' '}
                incorrect
              </span>
            </div>
            <div
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
              role="img"
              aria-label={`${correctPct}% correct characters and ${incorrectPct}% incorrect characters`}
            >
              <div
                style={{ width: `${correctPct}%` }}
                className="bg-emerald-600"
              />
              <div
                style={{ width: `${incorrectPct}%` }}
                className="bg-red-500"
              />
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={onTryAgain}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-700 active:bg-blue-800"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={onChooseDuration}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Clock className="h-5 w-5" aria-hidden="true" />
            <span>Choose Another Duration</span>
          </button>

          <button
            type="button"
            onClick={onOpenAnalytics}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>History &amp; Analytics</span>
          </button>

          <button
            type="button"
            onClick={onReturnWelcome}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Back to Start</span>
          </button>
        </div>
      </div>
    </section>
  );
}
