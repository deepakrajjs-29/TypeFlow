import { describe, expect, it } from 'vitest';
import { TypingEngine } from './typingEngine';
import type { Passage } from '../../types';

const samplePassage: Passage = {
  id: 'test-1',
  durationSeconds: 30,
  title: 'Sample',
  category: 'General English',
  difficulty: 'easy',
  text: 'Hello world',
};

describe('TypingEngine', () => {
  it('starts on first character and protects against double initialization', () => {
    let now = 1000;
    const engine = new TypingEngine(samplePassage, () => now);

    expect(engine.getState().status).toBe('idle');
    engine.start(1000);
    expect(engine.getState().status).toBe('running');
    expect(engine.getState().startedAtMs).toBe(1000);

    // Double start call should not overwrite startedAtMs
    now = 5000;
    engine.start(5000);
    expect(engine.getState().startedAtMs).toBe(1000);
  });

  it('handles consecutive mistakes and backspace corrections', () => {
    let now = 1000;
    const engine = new TypingEngine(samplePassage, () => now);

    engine.typeCharacter('H', 1000);
    engine.typeCharacter('x', 1100);
    engine.typeCharacter('y', 1200);
    expect(engine.getState().typedText).toBe('Hxy');

    engine.backspace(1300);
    engine.backspace(1400);
    expect(engine.getState().typedText).toBe('H');
    expect(engine.getState().backspaceCount).toBe(2);

    engine.typeCharacter('e', 1500);
    expect(engine.getState().typedText).toBe('He');
  });

  it('stops accepting input when timer expires', () => {
    let now = 1000;
    const engine = new TypingEngine(samplePassage, () => now);

    engine.typeCharacter('H', 1000);
    now = 31000; // 30s elapsed
    engine.syncTime(now);

    expect(engine.getState().status).toBe('completed');
    expect(engine.getState().remainingMs).toBe(0);

    engine.typeCharacter('e', 31500);
    expect(engine.getState().typedText).toBe('H');
  });

  it('blocks multi-character paste diffs and records paste attempt', () => {
    const engine = new TypingEngine(samplePassage, () => 1000);
    engine.applyInputDiff('Hello world', 1000);
    expect(engine.getState().typedText).toBe('');
    expect(engine.getState().pasteBlockedCount).toBe(1);
  });
});
