import type {
  CharacterStatus,
  IntroMetrics,
  TestDurationSeconds,
  TypingTestMetrics,
} from '../types';

/**
 * Standard word length used in typing speed calculations (5 characters = 1 word).
 */
export const CHARS_PER_WORD = 5;

/**
 * Calculates Net WPM:
 *   WPM = (Correct typed characters / 5) / Elapsed minutes
 *
 * Corrections via Backspace:
 *   Because evaluation is performed against the current typed buffer, fixing a mistake
 *   with Backspace and typing the correct character turns that position into a correct
 *   character, increasing Net WPM.
 *
 * Returns 0 when elapsedSeconds <= 0 or correctCharacters <= 0.
 */
export function calculateNetWpm(
  correctCharacters: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0 || correctCharacters <= 0) {
    return 0;
  }
  const elapsedMinutes = elapsedSeconds / 60;
  const words = correctCharacters / CHARS_PER_WORD;
  return Math.round(words / elapsedMinutes);
}

/**
 * Calculates Raw WPM:
 *   Raw WPM = (Total typed characters / 5) / Elapsed minutes
 *
 * Includes both correct and incorrect characters currently in the typed buffer.
 * Returns 0 when elapsedSeconds <= 0 or totalTypedCharacters <= 0.
 */
export function calculateRawWpm(
  totalTypedCharacters: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0 || totalTypedCharacters <= 0) {
    return 0;
  }
  const elapsedMinutes = elapsedSeconds / 60;
  const words = totalTypedCharacters / CHARS_PER_WORD;
  return Math.round(words / elapsedMinutes);
}

/**
 * Calculates Accuracy percentage:
 *   Accuracy = (Correct characters / Total evaluated characters) * 100
 *
 * Corrections via Backspace:
 *   Once a mistyped character is corrected with Backspace and retyped accurately,
 *   the evaluated position becomes correct and raises the accuracy percentage.
 *
 * Returns 0 when totalEvaluatedCharacters <= 0. Clamped to [0, 100].
 */
export function calculateAccuracy(
  correctCharacters: number,
  totalEvaluatedCharacters: number
): number {
  if (totalEvaluatedCharacters <= 0 || correctCharacters <= 0) {
    return 0;
  }
  const ratio = (correctCharacters / totalEvaluatedCharacters) * 100;
  return Math.max(0, Math.min(100, Math.round(ratio)));
}

export interface CharacterEvaluation {
  correctCharacters: number;
  incorrectCharacters: number;
  totalEvaluatedCharacters: number;
  statuses: CharacterStatus[];
}

/**
 * Evaluates typedText character-by-character against passageText.
 * Characters beyond passageText length are ignored for status array,
 * though typing is normally capped at passageText.length.
 */
export function evaluateCharacters(
  passageText: string,
  typedText: string
): CharacterEvaluation {
  const length = passageText.length;
  const statuses: CharacterStatus[] = new Array(length).fill('pending');
  let correctCharacters = 0;
  let incorrectCharacters = 0;

  const evaluatedLength = Math.min(typedText.length, length);
  for (let i = 0; i < evaluatedLength; i++) {
    if (typedText[i] === passageText[i]) {
      statuses[i] = 'correct';
      correctCharacters++;
    } else {
      statuses[i] = 'incorrect';
      incorrectCharacters++;
    }
  }

  return {
    correctCharacters,
    incorrectCharacters,
    totalEvaluatedCharacters: evaluatedLength,
    statuses,
  };
}

/**
 * Computes complete typing test metrics for live display and final results.
 */
export function computeTypingTestMetrics(params: {
  passageText: string;
  typedText: string;
  elapsedSeconds: number;
  durationSeconds: TestDurationSeconds;
  backspaceCount: number;
}): TypingTestMetrics {
  const { passageText, typedText, elapsedSeconds, durationSeconds, backspaceCount } = params;
  const evaluation = evaluateCharacters(passageText, typedText);

  const safeElapsed = Math.max(0, elapsedSeconds);
  const netWpm = calculateNetWpm(evaluation.correctCharacters, safeElapsed);
  const rawWpm = calculateRawWpm(evaluation.totalEvaluatedCharacters, safeElapsed);
  const accuracy =
    evaluation.totalEvaluatedCharacters === 0
      ? 0
      : calculateAccuracy(
          evaluation.correctCharacters,
          evaluation.totalEvaluatedCharacters
        );

  return {
    netWpm,
    rawWpm,
    accuracy,
    totalTypedCharacters: evaluation.totalEvaluatedCharacters,
    correctCharacters: evaluation.correctCharacters,
    incorrectCharacters: evaluation.incorrectCharacters,
    backspaceCount,
    elapsedSeconds: safeElapsed,
    durationSeconds,
  };
}

/**
 * Computes introductory 15-second free-typing metrics.
 * Because there is no predefined passage, accuracy is estimated from
 * final characters relative to total productive + corrected keystrokes:
 *   initialAccuracy = (characterCount / (characterCount + backspaceCount)) * 100
 * Returns null for initialAccuracy when no characters or backspaces occurred.
 */
export function computeIntroMetrics(params: {
  characterCount: number;
  backspaceCount: number;
  pauseCount: number;
  durationSeconds: number;
}): IntroMetrics {
  const { characterCount, backspaceCount, pauseCount, durationSeconds } = params;
  const safeChars = Math.max(0, characterCount);
  const safeBackspaces = Math.max(0, backspaceCount);
  const safeDuration = Math.max(1, durationSeconds);

  const initialWpm = calculateNetWpm(safeChars, safeDuration);
  const totalAttempts = safeChars + safeBackspaces;
  const initialAccuracy =
    totalAttempts > 0 ? calculateAccuracy(safeChars, totalAttempts) : null;

  return {
    durationSeconds: safeDuration,
    characterCount: safeChars,
    correctCharacters: safeChars,
    incorrectCharacters: safeBackspaces,
    backspaceCount: safeBackspaces,
    pauseCount: Math.max(0, pauseCount),
    initialWpm,
    initialAccuracy,
  };
}

/**
 * Formats seconds as M:SS (e.g. 90 -> "1:30", 8 -> "0:08").
 */
export function formatTimeRemaining(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
