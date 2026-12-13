import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Header } from './components/common/Header';
import { AuthScreen } from './components/auth/AuthScreen';
import { ResetPasswordScreen } from './components/auth/ResetPasswordScreen';
import { IntroScreen } from './components/introduction/IntroScreen';
import { IntroSummaryScreen } from './components/introduction/IntroSummaryScreen';
import { DurationScreen } from './components/typing/DurationScreen';
import { TypingTestScreen } from './components/typing/TypingTestScreen';
import { ResultsScreen } from './components/results/ResultsScreen';
import { selectNextPassage } from './features/passages/passageSelector';
import {
  getCurrentSession,
  signOut,
  subscribeToAuthChanges,
} from './services/supabase/authService';
import { getOrCreateProfile } from './services/supabase/profileService';
import {
  fetchTypingHistory,
  saveTypingSession,
} from './services/supabase/historyService';
import {
  loadUserPreferences,
  saveUserPreferences,
} from './services/supabase/preferencesService';
import {
  compareWithPreviousAttempts,
  type AttemptComparison,
} from './utils/analytics';
import {
  DEFAULT_PREFERENCES,
  type AppScreen,
  type IntroMetrics,
  type IntroPersistenceResult,
  type Passage,
  type PassageCategory,
  type PassageDifficulty,
  type TestDurationSeconds,
  type TextScale,
  type TypingPreferences,
  type TypingSessionRecord,
  type TypingTestMetrics,
  type UserProfile,
} from './types';

const HistoryAnalyticsView = lazy(() =>
  import('./components/analytics/HistoryAnalyticsView').then((m) => ({
    default: m.HistoryAnalyticsView,
  }))
);

export function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileWarning, setProfileWarning] = useState<string | null>(null);

  const [screen, setScreen] = useState<AppScreen>('auth');
  const [previousScreen, setPreviousScreen] = useState<AppScreen>('duration');

  const [preferences, setPreferences] =
    useState<TypingPreferences>(DEFAULT_PREFERENCES);
  const [history, setHistory] = useState<TypingSessionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [introMetrics, setIntroMetrics] = useState<IntroMetrics | null>(null);
  const [introPersistence, setIntroPersistence] =
    useState<IntroPersistenceResult | null>(null);

  const [selectedDuration, setSelectedDuration] =
    useState<TestDurationSeconds>(60);
  const [selectedCategory, setSelectedCategory] = useState<
    PassageCategory | 'All'
  >('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    PassageDifficulty | 'All'
  >('All');

  const [activePassage, setActivePassage] = useState<Passage | null>(null);
  const [testResults, setTestResults] = useState<TypingTestMetrics | null>(null);
  const [latestComparison, setLatestComparison] =
    useState<AttemptComparison | null>(null);

  const hydrateAuthenticatedUser = useCallback(
    async (nextSession: Session, moveToIntroIfOnAuth: boolean) => {
      setSession(nextSession);
      const userId = nextSession.user.id;

      const [{ profile: loadedProfile, error }, loadedPrefs, loadedHistory] =
        await Promise.all([
          getOrCreateProfile(nextSession.user),
          loadUserPreferences(userId),
          fetchTypingHistory(userId),
        ]);

      setProfile(loadedProfile);
      setProfileWarning(error ?? null);
      setPreferences(loadedPrefs);
      setHistory(loadedHistory);

      if (moveToIntroIfOnAuth) {
        setScreen((prev) => (prev === 'auth' ? 'intro' : prev));
      }
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function initAuth() {
      const existingSession = await getCurrentSession();
      if (!active) return;

      if (existingSession?.user) {
        await hydrateAuthenticatedUser(existingSession, true);
      } else {
        setSession(null);
        setProfile(null);
        setScreen('auth');
      }
      if (active) {
        setAuthLoading(false);
      }
    }

    void initAuth();

    const unsubscribe = subscribeToAuthChanges((event, nextSession) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        setSession(nextSession);
        setScreen('reset-password');
        setAuthLoading(false);
        return;
      }

      if (event === 'SIGNED_OUT' || !nextSession?.user) {
        setSession(null);
        setProfile(null);
        setProfileWarning(null);
        setIntroMetrics(null);
        setIntroPersistence(null);
        setActivePassage(null);
        setTestResults(null);
        setHistory([]);
        setPreferences(DEFAULT_PREFERENCES);
        setScreen('auth');
        setAuthLoading(false);
        return;
      }

      void hydrateAuthenticatedUser(nextSession, true).then(() => {
        if (active) setAuthLoading(false);
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateAuthenticatedUser]);

  const handleLogout = useCallback(async () => {
    await signOut();
    setSession(null);
    setProfile(null);
    setProfileWarning(null);
    setIntroMetrics(null);
    setIntroPersistence(null);
    setActivePassage(null);
    setTestResults(null);
    setHistory([]);
    setPreferences(DEFAULT_PREFERENCES);
    setScreen('auth');
  }, []);

  const handleUpdatePreferences = useCallback(
    (nextPrefs: TypingPreferences) => {
      setPreferences(nextPrefs);
      if (session?.user?.id) {
        void saveUserPreferences(session.user.id, nextPrefs);
      }
    },
    [session?.user?.id]
  );

  const handleTextScaleChange = useCallback(
    (textScale: TextScale) => {
      handleUpdatePreferences({ ...preferences, textScale });
    },
    [preferences, handleUpdatePreferences]
  );

  const handleIntroComplete = useCallback(
    (metrics: IntroMetrics, persistence: IntroPersistenceResult) => {
      setIntroMetrics(metrics);
      setIntroPersistence(persistence);
      setScreen('intro-summary');
    },
    []
  );

  const handleContinueToDuration = useCallback(() => {
    setScreen('duration');
  }, []);

  const startTestWithDuration = useCallback(
    (duration: TestDurationSeconds, excludeId?: string) => {
      const passage = selectNextPassage(duration, excludeId, {
        category: selectedCategory,
        difficulty: selectedDifficulty,
      });
      setActivePassage(passage);
      setTestResults(null);
      setLatestComparison(null);
      setScreen('test');
    },
    [selectedCategory, selectedDifficulty]
  );

  const handleStartTest = useCallback(() => {
    startTestWithDuration(selectedDuration);
  }, [selectedDuration, startTestWithDuration]);

  const handleRestartTest = useCallback(() => {
    startTestWithDuration(selectedDuration, activePassage?.id);
  }, [selectedDuration, activePassage?.id, startTestWithDuration]);

  const handleTestComplete = useCallback(
    (metrics: TypingTestMetrics) => {
      setTestResults(metrics);
      setScreen('results');

      if (session?.user?.id && activePassage) {
        const prior = history;
        void saveTypingSession({
          userId: session.user.id,
          passage: activePassage,
          metrics,
        }).then((savedRecord) => {
          setLatestComparison(compareWithPreviousAttempts(savedRecord, prior));
          setHistory((prev) => [savedRecord, ...prev]);
        });
      }
    },
    [session?.user?.id, activePassage, history]
  );

  const handleTryAgain = useCallback(() => {
    startTestWithDuration(selectedDuration, activePassage?.id);
  }, [selectedDuration, activePassage?.id, startTestWithDuration]);

  const handleChooseAnotherDuration = useCallback(() => {
    setScreen('duration');
  }, []);

  const handleBackToIntro = useCallback(() => {
    setScreen('intro');
  }, []);

  const handleOpenHistory = useCallback(() => {
    if (screen !== 'analytics') {
      setPreviousScreen(screen);
    }
    setScreen('analytics');
    if (session?.user?.id) {
      setHistoryLoading(true);
      void fetchTypingHistory(session.user.id).then((rows) => {
        setHistory(rows);
        setHistoryLoading(false);
      });
    }
  }, [screen, session?.user?.id]);

  const scaleClass =
    preferences.textScale === 'large'
      ? 'text-scale-large'
      : preferences.textScale === 'xlarge'
        ? 'text-scale-xlarge'
        : 'text-scale-normal';

  const isAuthenticated = Boolean(session?.user);
  const displayName =
    profile?.full_name ||
    (typeof session?.user?.user_metadata?.full_name === 'string'
      ? session.user.user_metadata.full_name
      : '') ||
    '';

  return (
    <div className={`min-h-screen bg-white text-slate-900 ${scaleClass}`}>
      <Header
        userName={displayName}
        isAuthenticated={isAuthenticated}
        onLogout={() => void handleLogout()}
        onOpenHistory={handleOpenHistory}
        textScale={preferences.textScale}
        onTextScaleChange={handleTextScaleChange}
      />

      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-4 sm:px-6">
        {profileWarning && isAuthenticated && (
          <p
            className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800"
            role="status"
          >
            {profileWarning}
          </p>
        )}

        {authLoading ? (
          <div
            className="flex min-h-[320px] items-center justify-center"
            role="status"
            aria-label="Checking session"
          >
            <p className="text-base font-medium text-slate-500">
              Loading TypeFlow...
            </p>
          </div>
        ) : screen === 'reset-password' ? (
          <ResetPasswordScreen
            onSuccess={() => {
              setScreen(isAuthenticated ? 'intro' : 'auth');
            }}
          />
        ) : !isAuthenticated ? (
          <AuthScreen />
        ) : (
          <>
            {screen === 'intro' && (
              <IntroScreen onComplete={handleIntroComplete} />
            )}

            {screen === 'intro-summary' && introMetrics && (
              <IntroSummaryScreen
                metrics={introMetrics}
                persistence={introPersistence}
                onContinue={handleContinueToDuration}
              />
            )}

            {screen === 'duration' && (
              <DurationScreen
                selectedDuration={selectedDuration}
                selectedCategory={selectedCategory}
                selectedDifficulty={selectedDifficulty}
                preferences={preferences}
                onSelectDuration={setSelectedDuration}
                onSelectCategory={setSelectedCategory}
                onSelectDifficulty={setSelectedDifficulty}
                onUpdatePreferences={handleUpdatePreferences}
                onStartTest={handleStartTest}
              />
            )}

            {screen === 'test' && activePassage && (
              <TypingTestScreen
                key={activePassage.id}
                passage={activePassage}
                preferences={preferences}
                onComplete={handleTestComplete}
                onRestart={handleRestartTest}
                onChangeDuration={handleChooseAnotherDuration}
              />
            )}

            {screen === 'results' && testResults && (
              <ResultsScreen
                metrics={testResults}
                comparison={latestComparison}
                onTryAgain={handleTryAgain}
                onChooseDuration={handleChooseAnotherDuration}
                onReturnWelcome={handleBackToIntro}
                onOpenAnalytics={handleOpenHistory}
              />
            )}

            {screen === 'analytics' && (
              <Suspense
                fallback={
                  <div className="py-12 text-center text-sm text-slate-500">
                    Loading analytics...
                  </div>
                }
              >
                <HistoryAnalyticsView
                  sessions={history}
                  loading={historyLoading}
                  onBack={() =>
                    setScreen(
                      previousScreen === 'analytics' ? 'duration' : previousScreen
                    )
                  }
                />
              </Suspense>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
