import { describe, expect, it } from 'vitest';
import {
  calculateAccuracy,
  calculateNetWpm,
  calculateRawWpm,
  computeIntroMetrics,
  computeTypingTestMetrics,
  evaluateCharacters,
  formatTimeRemaining,
} from './typingCalculations';

describe('typingCalculations', () => {
  describe('calculateNetWpm', () => {
    it('returns 0 when elapsedSeconds or correctCharacters is 0 or negative', () => {
      expect(calculateNetWpm(0, 60)).toBe(0);
      expect(calculateNetWpm(50, 0)).toBe(0);
      expect(calculateNetWpm(-5, 30)).toBe(0);
      expect(calculateNetWpm(50, -10)).toBe(0);
    });

    it('calculates standard WPM = (correctChars / 5) / elapsedMinutes', () => {
      // 250 correct chars in 60s (1 min) => 50 WPM
      expect(calculateNetWpm(250, 60)).toBe(50);
      // 150 correct chars in 30s (0.5 min) => 60 WPM
      expect(calculateNetWpm(150, 30)).toBe(60);
    });

    it('rounds to nearest integer', () => {
      // 52 chars in 60s => 10.4 => 10
      expect(calculateNetWpm(52, 60)).toBe(10);
      // 53 chars in 60s => 10.6 => 11
      expect(calculateNetWpm(53, 60)).toBe(11);
    });
  });

  describe('calculateRawWpm', () => {
    it('calculates raw WPM including incorrect characters', () => {
      expect(calculateRawWpm(300, 60)).toBe(60);
      expect(calculateRawWpm(0, 60)).toBe(0);
      expect(calculateRawWpm(100, 0)).toBe(0);
    });
  });

  describe('calculateAccuracy', () => {
    it('returns 0 when totalEvaluatedCharacters <= 0', () => {
      expect(calculateAccuracy(0, 0)).toBe(0);
      expect(calculateAccuracy(5, 0)).toBe(0);
    });

    it('calculates percentage and rounds cleanly', () => {
      expect(calculateAccuracy(10, 10)).toBe(100);
      expect(calculateAccuracy(9, 10)).toBe(90);
      expect(calculateAccuracy(2, 3)).toBe(67);
    });
  });

  describe('evaluateCharacters', () => {
    it('marks correct, incorrect, and pending characters accurately', () => {
      const result = evaluateCharacters('hello', 'heL');
      expect(result.correctCharacters).toBe(2);
      expect(result.incorrectCharacters).toBe(1);
      expect(result.totalEvaluatedCharacters).toBe(3);
      expect(result.statuses).toEqual([
        'correct',
        'correct',
        'incorrect',
        'pending',
        'pending',
      ]);
    });
  });

  describe('computeTypingTestMetrics', () => {
    it('reflects backspace corrections in Net WPM and Accuracy', () => {
      const beforeFix = computeTypingTestMetrics({
        passageText: 'hello world',
        typedText: 'hillo',
        elapsedSeconds: 30,
        durationSeconds: 30,
        backspaceCount: 0,
      });
      expect(beforeFix.correctCharacters).toBe(4);
      expect(beforeFix.incorrectCharacters).toBe(1);
      expect(beforeFix.accuracy).toBe(80);

      const afterFix = computeTypingTestMetrics({
        passageText: 'hello world',
        typedText: 'hello',
        elapsedSeconds: 30,
        durationSeconds: 30,
        backspaceCount: 4,
      });
      expect(afterFix.correctCharacters).toBe(5);
      expect(afterFix.incorrectCharacters).toBe(0);
      expect(afterFix.accuracy).toBe(100);
    });
  });

  describe('computeIntroMetrics', () => {
    it('returns null accuracy when nothing was typed', () => {
      const m = computeIntroMetrics({
        characterCount: 0,
        backspaceCount: 0,
        pauseCount: 0,
        durationSeconds: 10,
      });
      expect(m.initialWpm).toBe(0);
      expect(m.initialAccuracy).toBeNull();
    });

    it('computes WPM and accuracy when characters and backspaces are present', () => {
      // 50 chars in 10s (1/6 min) => (50/5) / (1/6) = 60 WPM
      // 50 / (50 + 5) = 90.9 => 91%
      const m = computeIntroMetrics({
        characterCount: 50,
        backspaceCount: 5,
        pauseCount: 1,
        durationSeconds: 10,
      });
      expect(m.initialWpm).toBe(60);
      expect(m.initialAccuracy).toBe(91);
      expect(m.pauseCount).toBe(1);
    });
  });

  describe('formatTimeRemaining', () => {
    it('formats seconds as M:SS', () => {
      expect(formatTimeRemaining(30)).toBe('0:30');
      expect(formatTimeRemaining(60)).toBe('1:00');
      expect(formatTimeRemaining(5)).toBe('0:05');
      expect(formatTimeRemaining(0)).toBe('0:00');
      expect(formatTimeRemaining(-2)).toBe('0:00');
    });
  });
});
