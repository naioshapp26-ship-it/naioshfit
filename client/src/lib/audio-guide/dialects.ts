import type { AudioGuidePreferences, ArabicDialectCode, EnglishDialectCode, UrduDialectCode } from './types';

export const ARABIC_DIALECT_OPTIONS: { value: ArabicDialectCode; label: string }[] = [
  { value: 'ar', label: 'العربية الفصحى (MSA)' },
  { value: 'ar-EG', label: 'مصر' },
  { value: 'ar-SA', label: 'السعودية' },
  { value: 'ar-AE', label: 'الإمارات' },
  { value: 'ar-KW', label: 'الكويت' },
  { value: 'ar-QA', label: 'قطر' },
  { value: 'ar-BH', label: 'البحرين' },
  { value: 'ar-OM', label: 'عُمان' },
  { value: 'ar-JO', label: 'الأردن' },
  { value: 'ar-LB', label: 'لبنان' },
  { value: 'ar-SY', label: 'سوريا' },
  { value: 'ar-IQ', label: 'العراق' },
  { value: 'ar-MA', label: 'المغرب' },
  { value: 'ar-DZ', label: 'الجزائر' },
  { value: 'ar-TN', label: 'تونس' },
];

export const ENGLISH_DIALECT_OPTIONS: { value: EnglishDialectCode; label: string }[] = [
  { value: 'en-US', label: 'الولايات المتحدة' },
  { value: 'en-GB', label: 'بريطانيا' },
];

export const URDU_DIALECT_OPTIONS: { value: UrduDialectCode; label: string }[] = [
  { value: 'ur-PK', label: 'پاکستان / پاکستان' },
  { value: 'ur-IN', label: 'الهند / بھارت' },
];

export function resolveSpeechLang(prefs: AudioGuidePreferences): string {
  if (prefs.language === 'ar') return prefs.arabicDialect;
  if (prefs.language === 'ur') return prefs.urduDialect;
  return prefs.englishDialect;
}