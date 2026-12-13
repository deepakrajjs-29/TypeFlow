let audioCtx: AudioContext | null = null;

/**
 * Plays a subtle, low-volume mechanical click using the Web Audio API.
 * Safe no-op in environments without AudioContext (e.g., SSR/jsdom).
 */
export function playKeyClickSound(isError = false): void {
  try {
    const Ctx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        : undefined;
    if (!Ctx) return;

    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = isError ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(
      isError ? 240 : 520,
      audioCtx.currentTime
    );

    gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.035);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.04);
  } catch {
    // Ignore audio errors
  }
}
