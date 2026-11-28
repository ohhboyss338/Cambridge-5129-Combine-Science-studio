let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function setSoundMuted(value: boolean): void {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

function playTone(freq: number, durationSec: number, type: OscillatorType = 'sine', gainPeak = 0.08, delaySec = 0): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function playFlipSound(): void {
  playTone(420, 0.07, 'triangle', 0.04);
}

export function playCorrectSound(): void {
  playTone(523.25, 0.11, 'sine', 0.07, 0);
  playTone(659.25, 0.14, 'sine', 0.07, 0.08);
}

export function playWrongSound(): void {
  playTone(220, 0.16, 'triangle', 0.06, 0);
  playTone(185, 0.18, 'triangle', 0.05, 0.1);
}

export function playVictorySound(): void {
  playTone(523.25, 0.12, 'sine', 0.07, 0);
  playTone(659.25, 0.12, 'sine', 0.07, 0.09);
  playTone(783.99, 0.14, 'sine', 0.08, 0.18);
  playTone(1046.5, 0.25, 'sine', 0.08, 0.27);
}
