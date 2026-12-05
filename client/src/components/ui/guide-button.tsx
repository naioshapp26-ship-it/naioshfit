import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useLanguage } from '@/context/LanguageContext';
import { getGuideForPage } from '@/lib/guide-content';
import {
  getGuideNarrationStatus,
  isGuideSpeechSupported,
  pauseGuideNarration,
  resumeGuideNarration,
  speakGuideNarration,
  stopGuideNarration,
  type GuideNarrationStatus,
} from '@/lib/guideAudio';
import { BookOpen, X, Info, Lightbulb, KeyRound, Volume2, Pause, Play, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';

interface GuideButtonProps {
  className?: string;
  variant?: 'ghost' | 'outline' | 'default';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  /** Light styling for dark public headers */
  appearance?: 'default' | 'onDark';
}

export const GuideButton: React.FC<GuideButtonProps> = ({
  className = '',
  variant = 'outline',
  size = 'sm',
  appearance = 'default',
}) => {
  const [location] = useLocation();
  const { language } = useLanguage();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [narrationStatus, setNarrationStatus] = useState<GuideNarrationStatus>('idle');
  const pollRef = useRef<number | null>(null);
  const isRTL = language === 'ar';
  const speechSupported = isGuideSpeechSupported();

  const guideContent = getGuideForPage(location, language);

  const buttonLabel = language === 'ar' ? 'دليل' : 'Guide';
  const audioLabel = language === 'ar' ? 'الدليل الصوتي' : 'Audio guide';

  const syncNarrationStatus = useCallback(() => {
    setNarrationStatus(getGuideNarrationStatus());
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    stopPolling();
    pollRef.current = window.setInterval(syncNarrationStatus, 400);
  }, [stopPolling, syncNarrationStatus]);

  useEffect(() => {
    setIsOpen(false);
    stopGuideNarration();
    setNarrationStatus('idle');
    stopPolling();
  }, [location, stopPolling]);

  useEffect(() => {
    return () => {
      stopGuideNarration();
      stopPolling();
    };
  }, [stopPolling]);

  useEffect(() => {
    if (!isOpen) {
      stopGuideNarration();
      setNarrationStatus('idle');
      stopPolling();
    }
  }, [isOpen, stopPolling]);

  const handlePlayAudio = async () => {
    if (!guideContent) return;

    if (!speechSupported) {
      toast({
        title: language === 'ar' ? 'الدليل الصوتي غير مدعوم' : 'Audio guide unavailable',
        description:
          language === 'ar'
            ? 'المتصفح الحالي لا يدعم القراءة الصوتية. جرّب Chrome أو Edge.'
            : 'Your browser does not support text-to-speech. Try Chrome or Edge.',
        variant: 'destructive',
      });
      return;
    }

    if (narrationStatus === 'paused') {
      resumeGuideNarration();
      setNarrationStatus('playing');
      startPolling();
      return;
    }

    if (narrationStatus === 'playing') {
      pauseGuideNarration();
      setNarrationStatus('paused');
      return;
    }

    await speakGuideNarration(guideContent, language, {
      onStart: () => {
        setNarrationStatus('playing');
        startPolling();
      },
      onEnd: () => {
        setNarrationStatus('idle');
        stopPolling();
      },
      onError: () => {
        setNarrationStatus('idle');
        stopPolling();
        toast({
          title: language === 'ar' ? 'تعذر تشغيل الدليل الصوتي' : 'Could not play audio guide',
          variant: 'destructive',
        });
      },
    });
  };

  const handleStopAudio = () => {
    stopGuideNarration();
    setNarrationStatus('idle');
    stopPolling();
  };

  const onDarkButtonClass =
    appearance === 'onDark'
      ? 'h-9 rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/50 hover:text-white'
      : '';

  return (
    <>
      <Button
        type="button"
        onClick={() => setIsOpen(true)}
        variant={appearance === 'onDark' ? 'ghost' : variant}
        size={size as any}
        className={cn('font-medium transition-all hover:scale-105', onDarkButtonClass, className)}
        title={buttonLabel}
      >
        <BookOpen className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
        {size !== 'icon' && buttonLabel}
      </Button>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side={isRTL ? 'right' : 'left'}
          className={cn(
            'w-[400px] sm:w-[540px] bg-gradient-to-br from-white to-gray-50 border-2',
            isRTL ? 'text-right' : 'text-left',
          )}
        >
          <button
            onClick={() => setIsOpen(false)}
            className={cn(
              'absolute top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 z-10',
              isRTL ? 'left-4' : 'right-4',
            )}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </button>

          <ScrollArea className="h-full pr-4">
            <div className="space-y-6 pb-6">
              <SheetHeader className={cn('space-y-3 pt-2', isRTL && 'text-right')}>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <SheetTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                    {guideContent?.pageTitle || (language === 'ar' ? 'دليل الصفحة' : 'Page Guide')}
                  </SheetTitle>
                </div>
              </SheetHeader>

              {guideContent && speechSupported && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 shadow-sm">
                  <div className={cn('flex items-center gap-2 mb-3', isRTL && 'flex-row-reverse')}>
                    <Volume2 className="h-5 w-5 text-primary shrink-0" />
                    <h3 className="font-semibold text-gray-900">{audioLabel}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {language === 'ar'
                      ? 'استمع لشرح هذه الصفحة بالعربية دون الحاجة لقراءة النص.'
                      : 'Listen to a spoken walkthrough of this page.'}
                  </p>
                  <div className={cn('flex flex-wrap gap-2', isRTL && 'flex-row-reverse')}>
                    <Button type="button" size="sm" onClick={() => void handlePlayAudio()}>
                      {narrationStatus === 'playing' ? (
                        <>
                          <Pause className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                          {language === 'ar' ? 'إيقاف مؤقت' : 'Pause'}
                        </>
                      ) : (
                        <>
                          <Play className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                          {narrationStatus === 'paused'
                            ? language === 'ar'
                              ? 'متابعة'
                              : 'Resume'
                            : language === 'ar'
                              ? 'تشغيل الدليل الصوتي'
                              : 'Play audio guide'}
                        </>
                      )}
                    </Button>
                    {(narrationStatus === 'playing' || narrationStatus === 'paused') && (
                      <Button type="button" size="sm" variant="outline" onClick={handleStopAudio}>
                        <Square className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                        {language === 'ar' ? 'إيقاف' : 'Stop'}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {guideContent ? (
                <>
                  <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <h3 className={cn('font-semibold text-gray-900 mb-2', isRTL && 'text-right')}>
                          {language === 'ar' ? 'ما هذه الصفحة؟' : 'What is this page?'}
                        </h3>
                        <p className="text-gray-700 leading-relaxed">{guideContent.pageExplanation}</p>
                      </div>
                    </div>
                  </div>

                  {guideContent.importantButtons && guideContent.importantButtons.length > 0 && (
                    <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                      <div className="flex items-start gap-3 mb-3">
                        <KeyRound className="h-5 w-5 text-green-500 flex-shrink-0" />
                        <h3 className="font-semibold text-gray-900">
                          {language === 'ar' ? 'الأزرار الهامة' : 'Important Buttons'}
                        </h3>
                      </div>
                      <div className="space-y-3">
                        {guideContent.importantButtons.map((button, index) => (
                          <div key={index} className="pl-8 border-l-2 border-green-200 py-2">
                            <p className="font-medium text-green-700 mb-1">{button.title}</p>
                            <p className="text-sm text-gray-600">{button.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {guideContent.mainFields && guideContent.mainFields.length > 0 && (
                    <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                      <div className="flex items-start gap-3 mb-3">
                        <Info className="h-5 w-5 text-purple-500 flex-shrink-0" />
                        <h3 className="font-semibold text-gray-900">
                          {language === 'ar' ? 'الحقول الرئيسية' : 'Main Fields'}
                        </h3>
                      </div>
                      <div className="space-y-3">
                        {guideContent.mainFields.map((field, index) => (
                          <div key={index} className="pl-8 border-l-2 border-purple-200 py-2">
                            <p className="font-medium text-purple-700 mb-1">{field.title}</p>
                            <p className="text-sm text-gray-600">{field.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {guideContent.notesAndTips && guideContent.notesAndTips.length > 0 && (
                    <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-lg p-4 shadow-sm border border-amber-200">
                      <div className="flex items-start gap-3 mb-3">
                        <Lightbulb className="h-5 w-5 text-amber-600 flex-shrink-0" />
                        <h3 className="font-semibold text-gray-900">
                          {language === 'ar' ? 'نصائح وملاحظات' : 'Notes & Tips'}
                        </h3>
                      </div>
                      <ul className="space-y-2">
                        {guideContent.notesAndTips.map((tip, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                            <span className="text-amber-500 flex-shrink-0 mt-0.5">●</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  {language === 'ar' ? 'لا يوجد دليل متاح لهذه الصفحة' : 'No guide available for this page'}
                </div>
              )}

              <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-200">
                {language === 'ar' ? 'هل تحتاج مساعدة إضافية؟ تواصل مع الدعم' : 'Need more help? Contact support'}
              </div>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default GuideButton;