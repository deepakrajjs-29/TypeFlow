export type AppScreen =
  | 'auth'
  | 'reset-password'
  | 'intro'
  | 'intro-summary'
  | 'duration'
  | 'test'
  | 'results'
  | 'analytics';

export type AuthMode = 'login' | 'signup' | 'forgot-password';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string | null;
  created_at?: string;
  updated_at?: string;
}

export type TestDurationSeconds = 30 | 60 | 120 | 300;

export type TextScale = 'normal' | 'large' | 'xlarge';

export type PassageCategory =
  | 'General English'
  | 'Technology'
  | 'Science'
  | 'Education'
  | 'Business'
  | 'Literature'
  | 'Everyday English';

export type PassageDifficulty = 'easy' | 'medium' | 'hard';

export type CursorStyle = 'underline' | 'block' | 'bar';

export interface TypingPreferences {
  soundEnabled: boolean;
  cursorStyle: CursorStyle;
  highlightErrors: boolean;
  showLiveWpm: boolean;
  textScale: TextScale;
}

export const DEFAULT_PREFERENCES: TypingPreferences = {
  soundEnabled: false,
  cursorStyle: 'underline',
  highlightErrors: true,
  showLiveWpm: true,
  textScale: 'normal',
};

export interface Passage {
  id: string;
  durationSeconds: TestDurationSeconds;
  title: string;
  category: PassageCategory;
  difficulty: PassageDifficulty;
  text: string;
}

export interface IntroMetrics {
  durationSeconds: number;
  characterCount: number;
  correctCharacters: number;
  incorrectCharacters: number;
  backspaceCount: number;
  pauseCount: number;
  initialWpm: number;
  initialAccuracy: number | null;
}

export interface IntroPersistenceResult {
  status: 'saved' | 'skipped' | 'unavailable' | 'error';
  message?: string;
}

export interface TypingTestMetrics {
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  totalTypedCharacters: number;
  correctCharacters: number;
  incorrectCharacters: number;
  backspaceCount: number;
  elapsedSeconds: number;
  durationSeconds: TestDurationSeconds;
}

export interface TypingSessionRecord {
  id: string;
  passageId: string;
  passageTitle: string;
  category: PassageCategory;
  difficulty: PassageDifficulty;
  durationSeconds: TestDurationSeconds;
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  totalCharacters: number;
  correctCharacters: number;
  incorrectCharacters: number;
  backspaceCount: number;
  createdAt: string;
}

export interface PersonalBestStats {
  bestNetWpm: number;
  bestAccuracy: number;
  bestByDuration: Partial<Record<TestDurationSeconds, number>>;
  totalTests: number;
  averageNetWpm: number;
  averageAccuracy: number;
}

export type CharacterStatus = 'pending' | 'correct' | 'incorrect';

export interface TypingEngineState {
  passage: Passage;
  typedText: string;
  status: 'idle' | 'running' | 'completed';
  startedAtMs: number | null;
  remainingMs: number;
  elapsedMs: number;
  totalKeystrokes: number;
  backspaceCount: number;
  pasteBlockedCount: number;
}
