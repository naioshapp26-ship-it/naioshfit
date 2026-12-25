import { Headphones } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useGuideAudio } from '@/components/ui/guide-panel';
import { cn } from '@/lib/utils';

export function HeroAudioGuidePromo() {
  const { language } = useLanguage();
  const { openGuide } = useGuideAudio();
  const isRTL = language === 'ar';

  const title = language === 'ar' ? 'الدليل الصوتي' : language === 'ur' ? 'آڈیو گائیڈ' : 'Audio guide';
  const subtitle =
    language === 'ar'
      ? 'عربي فصحى · لهجات · English · اردو'
      : 'Arabic MSA · dialects · English · Urdu';

  return (
    <button
      type="button"
      onClick={() => openGuide(true)}
      className={cn(
        'w-full rounded-2xl border-2 border-amber-400/80 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600',
        'p-4 text-left shadow-lg shadow-amber-900/30 animate-pulse hover:animate-none hover:brightness-105',
        'flex items-center gap-4 transition-transform hover:-translate-y-0.5',
        isRTL && 'text-right flex-row-reverse',
      )}
      aria-label={language === 'ar' ? 'فتح الدليل الصوتي' : 'Open audio guide'}
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-950 text-amber-300 shadow-inner">
        <Headphones className="h-7 w-7" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 text-slate-950">
        <strong className="text-lg font-extrabold">{title}</strong>
        <small className="text-sm font-bold opacity-90">{subtitle}</small>
      </span>
    </button>
  );
}