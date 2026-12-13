import { useCallback, useEffect, useRef, useState } from 'react';
import { TypingEngine } from '../features/typing-test/typingEngine';
import type { Passage, TypingEngineState, TypingTestMetrics } from '../types';

export interface UseTypingEngineResult {
  state: TypingEngineState;
  metrics: TypingTestMetrics;
  isFocused: boolean;
  setIsFocused: (focused: boolean) => void;
  handleInputChange: (nextValue: string) => void;
  handlePasteAttempt: () => void;
  restartWithPassage: (newPassage: Passage) => void;
}

export function useTypingEngine(
  initialPassage: Passage,
  onComplete?: (metrics: TypingTestMetrics) => void
): UseTypingEngineResult {
  const engineRef = useRef<TypingEngine>(new TypingEngine(initialPassage));
  const [state, setState] = useState<TypingEngineState>(() =>
    engineRef.current.getState()
  );
  const [isFocused, setIsFocused] = useState<boolean>(true);
  const completedNotifiedRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Reset if initialPassage ID changes externally
  useEffect(() => {
    if (engineRef.current.getState().passage.id !== initialPassage.id) {
      completedNotifiedRef.current = false;
      setState(engineRef.current.reset(initialPassage));
    }
  }, [initialPassage]);

  // Reliable timestamp-based timer loop while running
  useEffect(() => {
    if (state.status !== 'running') {
      return;
    }

    const intervalId = window.setInterval(() => {
      const next = engineRef.current.syncTime();
      setState(next);
      if (next.status === 'completed' && !completedNotifiedRef.current) {
        completedNotifiedRef.current = true;
        onCompleteRef.current?.(engineRef.current.getMetrics());
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [state.status]);

  const handleInputChange = useCallback((nextValue: string) => {
    const next = engineRef.current.applyInputDiff(nextValue);
    setState(next);
    if (next.status === 'completed' && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      onCompleteRef.current?.(engineRef.current.getMetrics());
    }
  }, []);

  const handlePasteAttempt = useCallback(() => {
    setState(engineRef.current.recordPasteBlocked());
  }, []);

  const restartWithPassage = useCallback((newPassage: Passage) => {
    completedNotifiedRef.current = false;
    setState(engineRef.current.reset(newPassage));
  }, []);

  const metrics = engineRef.current.getMetrics();

  return {
    state,
    metrics,
    isFocused,
    setIsFocused,
    handleInputChange,
    handlePasteAttempt,
    restartWithPassage,
  };
}
