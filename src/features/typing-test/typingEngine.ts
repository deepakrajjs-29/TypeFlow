import type {
  Passage,
  TestDurationSeconds,
  TypingEngineState,
  TypingTestMetrics,
} from '../../types';
import { computeTypingTestMetrics } from '../../utils/typingCalculations';

export type NowProvider = () => number;

/**
 * Independent, reusable TypeScript typing engine.
 * Handles timer state, character input, backspace corrections,
 * consecutive mistakes, paste blocking, double-init protection,
 * and automatic completion on timer expiration.
 */
export class TypingEngine {
  private state: TypingEngineState;
  private readonly now: NowProvider;

  constructor(passage: Passage, now: NowProvider = () => Date.now()) {
    this.now = now;
    this.state = this.createInitialState(passage);
  }

  private createInitialState(passage: Passage): TypingEngineState {
    const durationMs = passage.durationSeconds * 1000;
    return {
      passage,
      typedText: '',
      status: 'idle',
      startedAtMs: null,
      remainingMs: durationMs,
      elapsedMs: 0,
      totalKeystrokes: 0,
      backspaceCount: 0,
      pasteBlockedCount: 0,
    };
  }

  public getState(): TypingEngineState {
    return { ...this.state };
  }

  /**
   * Starts the timer if idle. Protected against accidental double initialization.
   */
  public start(nowMs: number = this.now()): TypingEngineState {
    if (this.state.status !== 'idle') {
      return this.getState();
    }
    this.state.status = 'running';
    this.state.startedAtMs = nowMs;
    this.state.elapsedMs = 0;
    this.state.remainingMs = this.state.passage.durationSeconds * 1000;
    return this.getState();
  }

  /**
   * Updates elapsed/remaining time from timestamp and completes if expired.
   */
  public syncTime(nowMs: number = this.now()): TypingEngineState {
    if (this.state.status !== 'running' || this.state.startedAtMs === null) {
      return this.getState();
    }

    const durationMs = this.state.passage.durationSeconds * 1000;
    const elapsedMs = Math.max(0, nowMs - this.state.startedAtMs);
    const remainingMs = Math.max(0, durationMs - elapsedMs);

    this.state.elapsedMs = Math.min(elapsedMs, durationMs);
    this.state.remainingMs = remainingMs;

    if (remainingMs <= 0) {
      this.state.status = 'completed';
    }

    return this.getState();
  }

  /**
   * Processes a single typed character.
   */
  public typeCharacter(
    char: string,
    nowMs: number = this.now()
  ): TypingEngineState {
    if (this.state.status === 'completed') {
      return this.getState();
    }

    if (this.state.status === 'idle') {
      this.start(nowMs);
    } else {
      const synced = this.syncTime(nowMs);
      if (synced.status === 'completed') {
        return synced;
      }
    }

    if (char.length !== 1) {
      return this.getState();
    }

    if (this.state.typedText.length < this.state.passage.text.length) {
      this.state.typedText += char;
      this.state.totalKeystrokes += 1;
    }

    if (this.state.typedText.length >= this.state.passage.text.length) {
      this.syncTime(nowMs);
      this.state.status = 'completed';
    }

    return this.getState();
  }

  /**
   * Processes a backspace key press.
   */
  public backspace(nowMs: number = this.now()): TypingEngineState {
    if (this.state.status !== 'running') {
      return this.getState();
    }

    const synced = this.syncTime(nowMs);
    if (synced.status === 'completed') {
      return synced;
    }

    if (this.state.typedText.length > 0) {
      this.state.typedText = this.state.typedText.slice(0, -1);
      this.state.backspaceCount += 1;
      this.state.totalKeystrokes += 1;
    }

    return this.getState();
  }

  /**
   * Synchronizes from an input value change (supports mobile/IME input),
   * rejecting multi-character bulk insertions (paste-like jumps) when flagged.
   */
  public applyInputDiff(
    nextValue: string,
    nowMs: number = this.now()
  ): TypingEngineState {
    if (this.state.status === 'completed') {
      return this.getState();
    }

    const prev = this.state.typedText;
    if (nextValue === prev) {
      return this.getState();
    }

    // Handle single-character addition
    if (nextValue.length === prev.length + 1 && nextValue.startsWith(prev)) {
      return this.typeCharacter(nextValue[nextValue.length - 1], nowMs);
    }

    // Handle single-character deletion
    if (nextValue.length === prev.length - 1 && prev.startsWith(nextValue)) {
      return this.backspace(nowMs);
    }

    // Ignore unexpected bulk paste/replacement while recording policy trigger
    if (nextValue.length - prev.length > 1) {
      this.recordPasteBlocked();
      return this.getState();
    }

    // Fallback for multi-char deletion (e.g. Ctrl+Backspace)
    if (nextValue.length < prev.length && prev.startsWith(nextValue)) {
      if (this.state.status === 'running') {
        const synced = this.syncTime(nowMs);
        if (synced.status !== 'completed') {
          const removed = prev.length - nextValue.length;
          this.state.typedText = nextValue;
          this.state.backspaceCount += removed;
          this.state.totalKeystrokes += 1;
        }
      }
    }

    return this.getState();
  }

  public recordPasteBlocked(): TypingEngineState {
    this.state.pasteBlockedCount += 1;
    return this.getState();
  }

  public reset(newPassage: Passage): TypingEngineState {
    this.state = this.createInitialState(newPassage);
    return this.getState();
  }

  public getMetrics(): TypingTestMetrics {
    const elapsedSeconds =
      this.state.status === 'idle'
        ? 0
        : Math.max(0.001, this.state.elapsedMs / 1000);

    return computeTypingTestMetrics({
      passageText: this.state.passage.text,
      typedText: this.state.typedText,
      elapsedSeconds:
        this.state.status === 'completed'
          ? Math.min(
              this.state.passage.durationSeconds,
              Math.max(1, Math.round(elapsedSeconds))
            )
          : elapsedSeconds,
      durationSeconds: this.state.passage.durationSeconds as TestDurationSeconds,
      backspaceCount: this.state.backspaceCount,
    });
  }
}
