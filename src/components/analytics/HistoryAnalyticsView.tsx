import { useMemo, useState } from 'react';
import { ArrowLeft, Award, BarChart3, Filter, TrendingUp } from 'lucide-react';
import { PASSAGE_CATEGORIES } from '../../data/passages/passages';
import { computePersonalBests } from '../../utils/analytics';
import type {
  PassageCategory,
  PassageDifficulty,
  TestDurationSeconds,
  TypingSessionRecord,
} from '../../types';

interface HistoryAnalyticsViewProps {
  sessions: TypingSessionRecord[];
  loading: boolean;
  onBack: () => void;
}

type SortBy = 'newest' | 'wpm-desc' | 'accuracy-desc';

function formatDurationShort(sec: TestDurationSeconds): string {
  return sec < 60 ? `${sec}s` : `${sec / 60}m`;
}

export function HistoryAnalyticsView({
  sessions,
  loading,
  onBack,
}: HistoryAnalyticsViewProps) {
  const [durationFilter, setDurationFilter] = useState<'all' | TestDurationSeconds>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PassageCategory>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | PassageDifficulty>('all');
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [selectedSession, setSelectedSession] = useState<TypingSessionRecord | null>(
    null
  );

  const personalBests = useMemo(
    () => computePersonalBests(sessions),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const filtered = sessions.filter((s) => {
      if (durationFilter !== 'all' && s.durationSeconds !== durationFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && s.category !== categoryFilter) {
        return false;
      }
      if (difficultyFilter !== 'all' && s.difficulty !== difficultyFilter) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'wpm-desc') return b.netWpm - a.netWpm;
      if (sortBy === 'accuracy-desc') return b.accuracy - a.accuracy;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [sessions, durationFilter, categoryFilter, difficultyFilter, sortBy]);

  // Recent 12 sessions oldest->newest for trend chart
  const chartPoints = useMemo(() => {
    const recent = [...sessions].slice(0, 12).reverse();
    if (recent.length === 0) return null;
    const maxWpm = Math.max(60, ...recent.map((r) => r.rawWpm), ...recent.map((r) => r.netWpm));
    return { items: recent, maxWpm };
  }, [sessions]);

  return (
    <section
      aria-labelledby="analytics-heading"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-4 sm:py-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            id="analytics-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Analytics &amp; Typing History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your personal bests, speed trends, and past test sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Practice</span>
        </button>
      </div>

      {/* Personal Best Summary */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-blue-700">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>Personal Best WPM</span>
          </div>
          <div
            className="mt-1.5 text-2xl font-bold tabular-nums text-blue-700"
            data-testid="pb-net-wpm"
          >
            {personalBests.bestNetWpm}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Best Accuracy
          </div>
          <div
            className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900"
            data-testid="pb-accuracy"
          >
            {personalBests.bestAccuracy}%
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Average Net WPM
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            {personalBests.averageNetWpm}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Completed Tests
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            {personalBests.totalTests}
          </div>
        </div>
      </div>

      {/* Best by Duration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Personal Best by Duration
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([30, 60, 120, 300] as TestDurationSeconds[]).map((dur) => (
            <div
              key={dur}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <div className="text-xs font-medium text-slate-500">
                {dur < 60 ? `${dur} Seconds` : `${dur / 60} Min`}
              </div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                {personalBests.bestByDuration[dur] !== undefined
                  ? `${personalBests.bestByDuration[dur]} WPM`
                  : '—'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WPM & Accuracy Trend Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Recent Speed &amp; Accuracy Trend
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              Net WPM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Accuracy %
            </span>
          </div>
        </div>

        {chartPoints && chartPoints.items.length >= 1 ? (
          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox="0 0 600 180"
              className="h-44 w-full min-w-[360px]"
              role="img"
              aria-label={`WPM and accuracy trend across your last ${chartPoints.items.length} typing tests`}
            >
              <line x1="36" y1="20" x2="584" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1="36" y1="85" x2="584" y2="85" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1="36" y1="150" x2="584" y2="150" stroke="#cbd5e1" />

              {chartPoints.items.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    points={chartPoints.items
                      .map((item, idx) => {
                        const x =
                          44 +
                          (idx / Math.max(1, chartPoints.items.length - 1)) *
                            532;
                        const y =
                          150 - (item.netWpm / chartPoints.maxWpm) * 125;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    points={chartPoints.items
                      .map((item, idx) => {
                        const x =
                          44 +
                          (idx / Math.max(1, chartPoints.items.length - 1)) *
                            532;
                        const y = 150 - (item.accuracy / 100) * 125;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                </>
              )}

              {chartPoints.items.map((item, idx) => {
                const x =
                  chartPoints.items.length === 1
                    ? 300
                    : 44 + (idx / (chartPoints.items.length - 1)) * 532;
                const yWpm = 150 - (item.netWpm / chartPoints.maxWpm) * 125;
                const yAcc = 150 - (item.accuracy / 100) * 125;
                return (
                  <g key={item.id}>
                    <circle cx={x} cy={yWpm} r="4" fill="#2563eb" />
                    <circle cx={x} cy={yAcc} r="3.5" fill="#059669" />
                    <text
                      x={x}
                      y="170"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748b"
                    >
                      #{idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            Complete a typing test to view your speed and accuracy trend chart.
          </p>
        )}
      </div>

      {/* Filters & History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Test History
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <select
              aria-label="Filter by duration"
              value={durationFilter}
              onChange={(e) =>
                setDurationFilter(
                  e.target.value === 'all'
                    ? 'all'
                    : (Number(e.target.value) as TestDurationSeconds)
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Durations</option>
              <option value="30">30 Seconds</option>
              <option value="60">1 Minute</option>
              <option value="120">2 Minutes</option>
              <option value="300">5 Minutes</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | PassageCategory)
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Categories</option>
              {PASSAGE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) =>
                setDifficultyFilter(e.target.value as 'all' | PassageDifficulty)
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <select
              aria-label="Sort history"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="newest">Newest First</option>
              <option value="wpm-desc">Highest WPM</option>
              <option value="accuracy-desc">Highest Accuracy</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading history...</p>
        ) : filteredSessions.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            No matching typing tests found.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Passage</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Duration</th>
                  <th className="py-2.5 pr-4">Net WPM</th>
                  <th className="py-2.5 pr-4">Accuracy</th>
                  <th className="py-2.5">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSessions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {item.passageTitle}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{item.category}</td>
                    <td className="py-3 pr-4 capitalize text-slate-600">
                      {item.difficulty}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-slate-600">
                      {formatDurationShort(item.durationSeconds)}
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums text-blue-700">
                      {item.netWpm}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-slate-900">
                      {item.accuracy}%
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedSession(item)}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedSession && (
          <div
            className="mt-5 rounded-xl border border-blue-200 bg-blue-50/50 p-4"
            role="region"
            aria-label="Selected session details"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {selectedSession.passageTitle} ({selectedSession.category} ·{' '}
                <span className="capitalize">{selectedSession.difficulty}</span>)
              </h3>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3 text-xs text-slate-700 sm:grid-cols-5">
              <div>Net WPM: <strong>{selectedSession.netWpm}</strong></div>
              <div>Raw WPM: <strong>{selectedSession.rawWpm}</strong></div>
              <div>Accuracy: <strong>{selectedSession.accuracy}%</strong></div>
              <div>Correct: <strong>{selectedSession.correctCharacters}</strong></div>
              <div>Incorrect: <strong>{selectedSession.incorrectCharacters}</strong></div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
