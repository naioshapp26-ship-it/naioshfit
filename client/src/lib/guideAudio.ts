import type { PageGuide } from '@/lib/guide-content';
import { buildGuideNarrationText } from '@/lib/guide-content';

export type GuideNarrationStatus = 'idle' | 'playing' | 'paused' | 'unsupported';

export function isGuideSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

async function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isGuideSpeechSupported()) return [];

  const synth = window.speechSynthesis;
  const existing = synth.getVoices();
  if (existing.length > 0) return existing;

  return new Promise((resolve) => {
    const finish = () => resolve(synth.getVoices());
    synth.addEventListener('voiceschanged', finish, { once: true });
    window.setTimeout(finish, 1200);
  });
}

function pickVoice(voices: SpeechSynthesisVoice[], language: 'en' | 'ar'): SpeechSynthesisVoice | undefined {
  const prefer = language === 'ar' ? /^ar/i : /^en/i;
  return (
    voices.find((voice) => prefer.test(voice.lang) && !voice.localService) ||
    voices.find((voice) => prefer.test(voice.lang)) ||
    voices[0]
  );
}

export async function speakGuideNarration(
  guide: PageGuide,
  language: 'en' | 'ar',
  handlers?: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
): Promise<void> {
  if (!isGuideSpeechSupported()) {
    handlers?.onError?.();
    return;
  }

  stopGuideNarration();

  const text = buildGuideNarrationText(guide, language);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'ar' ? 'ar-SA' : 'en-US';
  utterance.rate = language === 'ar' ? 0.92 : 1;
  utterance.pitch = 1;

  const voices = await loadVoices();
  const voice = pickVoice(voices, language);
  if (voice) utterance.voice = voice;

  utterance.onstart = () => handlers?.onStart?.();
  utterance.onend = () => handlers?.onEnd?.();
  utterance.onerror = () => handlers?.onError?.();

  window.speechSynthesis.speak(utterance);
}

export function pauseGuideNarration(): void {
  if (!isGuideSpeechSupported()) return;
  if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    window.speechSynthesis.pause();
  }
}

export function resumeGuideNarration(): void {
  if (!isGuideSpeechSupported()) return;
  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

export function stopGuideNarration(): void {
  if (!isGuideSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function getGuideNarrationStatus(): GuideNarrationStatus {
  if (!isGuideSpeechSupported()) return 'unsupported';
  const synth = window.speechSynthesis;
  if (synth.paused) return 'paused';
  if (synth.speaking) return 'playing';
  return 'idle';
}