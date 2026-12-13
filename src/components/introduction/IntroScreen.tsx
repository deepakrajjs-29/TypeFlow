import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, ShieldCheck } from 'lucide-react';
import { AvatarGuide } from '../common/AvatarGuide';
import { computeIntroMetrics } from '../../utils/typingCalculations';
import { saveIntroSession } from '../../services/supabase/introService';
import type { IntroMetrics, IntroPersistenceResult } from '../../types';

const INTRO_DURATION_SECONDS = 15;
const PAUSE_THRESHOLD_MS = 1500;

interface IntroScreenProps {
  onComplete: (
    metrics: IntroMetrics,
    persistence: IntroPersistenceResult
  ) => void;
}

export function IntroScreen({ onComplete }: IntroScreenProps) {
  const [text, setText] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [status, setStatus] = useState<'idle' | 'running' | 'saving'>('idle');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    INTRO_DURATION_SECONDS
  );

  const startedAtRef = useRef<number | null>(null);
  const lastKeystrokeAtRef = useRef<number | null>(null);
  const backspaceCountRef = useRef<number>(0);
  const pauseCountRef = useRef<number>(0);
  const textRef = useRef<string>('');
  const consentRef = useRef<boolean>(false);
  const finishedRef = useRef<boolean>(false);

  textRef.current = text;
  consentRef.current = consentGiven;

  const finishIntro = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setStatus('saving');

    const metrics = computeIntroMetrics({
      characterCount: textRef.current.length,
      backspaceCount: backspaceCountRef.current,
      pauseCount: pauseCountRef.current,
      durationSeconds: INTRO_DURATION_SECONDS,
    });

    const persistence = await saveIntroSession({
      metrics,
      consentGiven: consentRef.current,
    });

    onComplete(metrics, persistence);
  }, [onComplete]);

  useEffect(() => {
    if (status !== 'running') return;

    const intervalId = window.setInterval(() => {
      if (startedAtRef.current === null) return;
      const elapsedMs = Date.now() - startedAtRef.current;
      const remainingMs = Math.max(
        0,
        INTRO_DURATION_SECONDS * 1000 - elapsedMs
      );
      setRemainingSeconds(Math.ceil(remainingMs / 1000));

      if (remainingMs <= 0) {
        window.clearInterval(intervalId);
        void finishIntro();
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [status, finishIntro]);

  const recordActivityTimestamp = () => {
    const now = Date.now();
    if (status === 'idle') {
      startedAtRef.current = now;
      lastKeystrokeAtRef.current = now;
      setStatus('running');
      return;
    }

    if (lastKeystrokeAtRef.current !== null) {
      const gap = now - lastKeystrokeAtRef.current;
      if (gap >= PAUSE_THRESHOLD_MS) {
        pauseCountRef.current += 1;
      }
    }
    lastKeystrokeAtRef.current = now;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (finishedRef.current) return;
    if (e.key === 'Backspace') {
      if (textRef.current.length > 0) {
        backspaceCountRef.current += 1;
      }
      recordActivityTimestamp();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finishedRef.current) return;
    const nextValue = e.target.value;
    setText(nextValue);
    recordActivityTimestamp();
  };

  return (
    <section
      aria-labelledby="intro-heading"
      className="mx-auto flex w-full max-w-3xl flex-col py-4 sm:py-8"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6">
          <AvatarGuide message="Come on! Type anything that comes to your mind. I'll be right here!" />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1
              id="intro-heading"
              className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
            >
              Share Your Thoughts
            </h1>
            <p className="mt-2 text-base text-slate-600 sm:text-lg">
              You have 15 seconds! Write anything that comes to your mind. Just
              share your thoughts!
            </p>
          </div>

          <div
            className="flex shrink-0 items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
            aria-live="polite"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Time
                </div>
                <div
                  className="text-xl font-bold tabular-nums text-slate-900"
                  data-testid="intro-timer"
                >
                  {remainingSeconds}s
                </div>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Chars
              </div>
              <div
                className="text-xl font-bold tabular-nums text-slate-900"
                data-testid="intro-char-count"
              >
                {text.length}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <label htmlFor="intro-free-typing" className="sr-only">
            Free typing area for 15 seconds
          </label>
          <textarea
            id="intro-free-typing"
            rows={6}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={status === 'saving'}
            autoFocus
            placeholder={
              status === 'idle'
                ? 'Start typing here... Your 15-second timer begins with your first keystroke.'
                : ''
            }
            className="w-full resize-none rounded-xl border border-slate-300 bg-white p-4 font-mono text-lg leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-base placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
          />
          {status === 'saving' && (
            <p
              className="mt-2 text-sm font-medium text-blue-600"
              role="status"
            >
              Finishing up and preparing your summary...
            </p>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-blue-600"
              aria-hidden="true"
            />
            <div className="space-y-2 text-sm text-slate-600">
              <p>
                <strong className="font-medium text-slate-800">
                  Privacy notice:
                </strong>{' '}
                Your typed words and name are never stored on our servers. With
                your permission, TypeFlow can save only anonymous summary counts
                (speed, character count, and backspace count) from this
                15-second introduction.
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-slate-800">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  disabled={status === 'saving'}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span className="font-medium">
                  I consent to sharing anonymous 15-second summary metrics
                  (optional)
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
