import type { PageGuide } from '@/lib/guide-content';
import { buildGuideNarrationText } from '@/lib/guide-content';
import { resolveSpeechLang } from '@/lib/audio-guide/dialects';
import type { AudioGuidePreferences } from '@/lib/audio-guide/types';

export type GuideNarrationStatus = 'idle' | 'playing' | 'paused' | 'unsupported';

export function isGuideSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export async function loadSpeechVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isGuideSpeechSupported()) return [];
  const synth = window.speechSynthesis;
  const initial = synth.getVoices();
  if (initial.length > 0) return initial;
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener('voiceschanged', done, { once: true });
    window.setTimeout(done, 1500);
  });
}

function voiceMatchesDialect(voice: SpeechSynthesisVoice, dialect: string): boolean {
  const lang = voice.lang.toLowerCase();
  const target = dialect.toLowerCase();
  if (target === 'ar') return lang.startsWith('ar');
  if (target.startsWith('ar-')) return lang === target || lang.startsWith(`${target}-`) || lang.startsWith(target);
  if (target.startsWith('en-')) return lang === target || lang.startsWith(`${target}-`) || lang.startsWith('en');
  if (target.startsWith('ur')) return lang.startsWith('ur');
  return lang.startsWith(target);
}

export function filterVoicesForDialect(voices: SpeechSynthesisVoice[], dialect: string): SpeechSynthesisVoice[] {
  const matched = voices.filter((v) => voiceMatchesDialect(v, dialect));
  if (matched.length > 0) return matched;
  if (dialect.startsWith('ar')) return voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  if (dialect.startsWith('en')) return voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (dialect.startsWith('ur')) return voices.filter((v) => v.lang.toLowerCase().startsWith('ur'));
  return voices;
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  dialect: string,
  preferredURI: string | null,
): SpeechSynthesisVoice | undefined {
  const pool = filterVoicesForDialect(voices, dialect);
  if (preferredURI) {
    const exact = pool.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  return pool.find((v) => !v.localService) || pool[0];
}

export async function speakGuideNarration(
  guide: PageGuide,
  prefs: AudioGuidePreferences,
  pathname: string,
  handlers?: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
): Promise<void> {
  if (!isGuideSpeechSupported()) {
    handlers?.onError?.();
    return;
  }

  stopGuideNarration();

  const text = buildGuideNarrationText(guide, prefs.language, pathname);
  const dialect = resolveSpeechLang(prefs);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = dialect;
  utterance.rate = prefs.rate;
  utterance.pitch = prefs.pitch;
  utterance.volume = prefs.volume;

  const voices = await loadSpeechVoices();
  const voice = pickVoice(voices, dialect, prefs.voiceURI);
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
  if (window.speechSynthesis.paused) window.speechSynthesis.resume();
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