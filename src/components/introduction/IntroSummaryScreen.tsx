import { ArrowRight } from 'lucide-react';
import type { IntroMetrics, IntroPersistenceResult } from '../../types';

interface IntroSummaryScreenProps {
  metrics: IntroMetrics;
  persistence: IntroPersistenceResult | null;
  onContinue: () => void;
}

export function IntroSummaryScreen({
  metrics,
  persistence,
  onContinue,
}: IntroSummaryScreenProps) {
  const summaryItems = [
    {
      label: 'Initial Speed',
      value: `${metrics.initialWpm} WPM`,
    },
    {
      label: 'Initial Accuracy',
      value:
        metrics.initialAccuracy !== null ? `${metrics.initialAccuracy}%` : 'N/A',
    },
    {
      label: 'Total Characters',
      value: String(metrics.characterCount),
    },
    {
      label: 'Backspaces Used',
      value: String(metrics.backspaceCount),
    },
    {
      label: 'Typing Pauses',
      value: String(metrics.pauseCount),
    },
  ];

  return (
    <section
      aria-labelledby="intro-summary-heading"
      className="mx-auto flex w-full max-w-2xl flex-col py-6 sm:py-10"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="space-y-2">
          <h1
            id="intro-summary-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Warm-up Complete
          </h1>
          <p className="text-base text-slate-600">
            Here is a quick snapshot of your 15-second free typing session.
          </p>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {item.label}
              </dt>
              <dd className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        {persistence?.message && (
          <p className="mt-5 text-xs text-slate-500" role="status">
            {persistence.message}
          </p>
        )}

        <div className="mt-8">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-700 active:bg-blue-800 sm:w-auto"
          >
            <span>Continue to Typing Test</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
