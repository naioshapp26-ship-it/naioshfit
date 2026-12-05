export type AudioGuideLanguage = 'ar' | 'en' | 'ur';

export type ArabicDialectCode =
  | 'ar'
  | 'ar-SA'
  | 'ar-EG'
  | 'ar-AE'
  | 'ar-JO'
  | 'ar-LB'
  | 'ar-SY'
  | 'ar-IQ'
  | 'ar-KW'
  | 'ar-QA'
  | 'ar-BH'
  | 'ar-OM'
  | 'ar-MA'
  | 'ar-DZ'
  | 'ar-TN';

export type EnglishDialectCode = 'en-US' | 'en-GB';
export type UrduDialectCode = 'ur-PK' | 'ur-IN';

export type AudioGuidePreferences = {
  language: AudioGuideLanguage;
  arabicDialect: ArabicDialectCode;
  englishDialect: EnglishDialectCode;
  urduDialect: UrduDialectCode;
  voiceURI: string | null;
  rate: number;
  pitch: number;
  volume: number;
};

export const DEFAULT_AUDIO_GUIDE_PREFERENCES: AudioGuidePreferences = {
  language: 'ar',
  arabicDialect: 'ar',
  englishDialect: 'en-US',
  urduDialect: 'ur-PK',
  voiceURI: null,
  rate: 0.95,
  pitch: 1,
  volume: 1,
};