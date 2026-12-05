import { DEFAULT_AUDIO_GUIDE_PREFERENCES, type AudioGuidePreferences } from './types';

const STORAGE_KEY = 'naioshfit-audio-guide-prefs-v1';

export function loadAudioGuidePreferences(): AudioGuidePreferences {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_GUIDE_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_GUIDE_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AudioGuidePreferences>;
    return {
      ...DEFAULT_AUDIO_GUIDE_PREFERENCES,
      ...parsed,
      rate: clamp(parsed.rate ?? DEFAULT_AUDIO_GUIDE_PREFERENCES.rate, 0.5, 1.8),
      pitch: clamp(parsed.pitch ?? DEFAULT_AUDIO_GUIDE_PREFERENCES.pitch, 0.5, 1.8),
      volume: clamp(parsed.volume ?? DEFAULT_AUDIO_GUIDE_PREFERENCES.volume, 0, 1),
    };
  } catch {
    return DEFAULT_AUDIO_GUIDE_PREFERENCES;
  }
}

export function saveAudioGuidePreferences(prefs: AudioGuidePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}