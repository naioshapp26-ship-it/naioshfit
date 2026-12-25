import React from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/LanguageContext';
import { useGuideAudio } from '@/components/ui/guide-panel';
import { BookOpen, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GuideButtonProps {
  className?: string;
  variant?: 'ghost' | 'outline' | 'default';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  appearance?: 'default' | 'onDark';
  /** Icon-only audio trigger on dark headers */
  mode?: 'guide' | 'audioIcon';
}

export const GuideButton: React.FC<GuideButtonProps> = ({
  className = '',
  variant = 'outline',
  size = 'sm',
  appearance = 'default',
  mode = 'guide',
}) => {
  const { language } = useLanguage();
  const { openGuide } = useGuideAudio();
  const isRTL = language === 'ar';

  const buttonLabel = language === 'ar' ? 'دليل' : 'Guide';
  const onDarkButtonClass =
    appearance === 'onDark'
      ? 'h-9 rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/50 hover:text-white'
      : '';

  if (mode === 'audioIcon') {
    return (
      <Button
        type="button"
        onClick={() => openGuide(true)}
        variant={appearance === 'onDark' ? 'ghost' : variant}
        size="icon"
        className={cn(onDarkButtonClass, 'text-amber-300 border-amber-400/50', className)}
        title={language === 'ar' ? 'الدليل الصوتي' : 'Audio guide'}
        aria-label={language === 'ar' ? 'الدليل الصوتي' : 'Audio guide'}
      >
        <Volume2 className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      onClick={() => openGuide()}
      variant={appearance === 'onDark' ? 'ghost' : variant}
      size={size as 'default' | 'sm' | 'lg' | 'icon'}
      className={cn('font-medium transition-all hover:scale-105', onDarkButtonClass, className)}
      title={buttonLabel}
    >
      <BookOpen className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
      {size !== 'icon' && buttonLabel}
    </Button>
  );
};

export default GuideButton;