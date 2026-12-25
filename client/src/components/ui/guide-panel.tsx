import React, {
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
} from 'react';
import {
  loadAudioGuidePreferences,
  saveAudioGuidePreferences,
} from '@/lib/audio-guide/preferences-storage';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useLanguage } from '@/context/LanguageContext';
import { useGuideAudio } from '@/context/GuideAudioContext';
import { getGuideForPage, buildGuideNarrationText } from '@/lib/guide-content';
import {
  ARABIC_DIALECT_OPTIONS,
  ENGLISH_DIALECT_OPTIONS,
  URDU_DIALECT_OPTIONS,
} from '@/lib/audio-guide/dialects';
import type { AudioGuideLanguage, AudioGuidePreferences } from '@/lib/audio-guide/types';
import {
  filterVoicesForDialect,
  getGuideNarrationStatus,
  isGuideSpeechSupported,
  loadSpeechVoices,
  pauseGuideNarration,
  resumeGuideNarration,
  speakGuideNarration,
  stopGuideNarration,
  type GuideNarrationStatus,
} from '@/lib/guideAudio';
import { BookOpen, X, Info, Lightbulb, KeyRound, Volume2, Play, Pause, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { resolveSpeechLang } from '@/lib/audio-guide/dialects';

type GuideAudioContextValue = {
  isOpen: boolean;
  /** listen: يبدأ الاستماع فور الفتح */
  openGuide: (listen?: boolean) => void;
  listenOnOpen: boolean;
  closeGuide: () => void;
  prefs: AudioGuidePreferences;
  setPrefs: (next: AudioGuidePreferences) => void;
};

const GuideAudioContext = createContext<GuideAudioContextValue | null>(null);

export function GuideAudioProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [listenOnOpen, setListenOnOpen] = useState(false);
  const [prefs, setPrefsState] = useState<AudioGuidePreferences>(() => loadAudioGuidePreferences());

  useEffect(() => {
    setPrefsState(loadAudioGuidePreferences());
  }, []);

  const setPrefs = useCallback((next: AudioGuidePreferences) => {
    setPrefsState(next);
    saveAudioGuidePreferences(next);
  }, []);

  const value = useMemo<GuideAudioContextValue>(
    () => ({
      isOpen,
      listenOnOpen,
      openGuide: (listen = false) => {
        setListenOnOpen(listen);
        setIsOpen(true);
      },
      closeGuide: () => setIsOpen(false),
      prefs,
      setPrefs,
    }),
    [isOpen, listenOnOpen, prefs, setPrefs],
  );

  return <GuideAudioContext.Provider value={value}>{children}</GuideAudioContext.Provider>;
}

export function useGuideAudio(): GuideAudioContextValue {
  const ctx = useContext(GuideAudioContext);
  if (!ctx) {
    throw new Error('useGuideAudio must be used within GuideAudioProvider');
  }
  return ctx;
}

export function GuidePanel() {
  const [location] = useLocation();
  const { language } = useLanguage();
  const { isOpen, listenOnOpen, closeGuide, prefs, setPrefs } = useGuideAudio();
  const { toast } = useToast();
  const [narrationStatus, setNarrationStatus] = useState<GuideNarrationStatus>('idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const pollRef = useRef<number | null>(null);
  const isRTL = language === 'ar';
  const speechSupported = isGuideSpeechSupported();

  const guideContent = getGuideForPage(location, language);
  const audioLabel = language === 'ar' ? 'الدليل الصوتي' : 'Audio guide';
  const dialect = resolveSpeechLang(prefs);
  const dialectVoices = useMemo(() => filterVoicesForDialect(voices, dialect), [voices, dialect]);
  const scriptPreview = guideContent
    ? buildGuideNarrationText(guideContent, prefs.language, location)
    : '';

  const dialectOptions =
    prefs.language === 'ar'
      ? ARABIC_DIALECT_OPTIONS
      : prefs.language === 'ur'
        ? URDU_DIALECT_OPTIONS
        : ENGLISH_DIALECT_OPTIONS;

  const dialectValue =
    prefs.language === 'ar'
      ? prefs.arabicDialect
      : prefs.language === 'ur'
        ? prefs.urduDialect
        : prefs.englishDialect;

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
    if (!isOpen) return;
    void loadSpeechVoices().then(setVoices);
  }, [isOpen]);

  useEffect(() => {
    stopGuideNarration();
    setNarrationStatus('idle');
    stopPolling();
  }, [location, stopPolling]);

  useEffect(() => {
    if (!isOpen) {
      stopGuideNarration();
      setNarrationStatus('idle');
      stopPolling();
    }
  }, [isOpen, stopPolling]);

  useEffect(() => () => {
    stopGuideNarration();
    stopPolling();
  }, [stopPolling]);

  const startPlay = async () => {
    if (!guideContent || !speechSupported) {
      toast({
        title: language === 'ar' ? 'الدليل الصوتي غير مدعوم' : 'Audio guide unavailable',
        variant: 'destructive',
      });
      return;
    }
    await speakGuideNarration(guideContent, prefs, location, {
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

  // استماع بضغطة واحدة عند الفتح من زر الدليل الصوتي
  useEffect(() => {
    if (isOpen && listenOnOpen) void startPlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, listenOnOpen]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? undefined : closeGuide())}>
      <SheetContent
        side={isRTL ? 'right' : 'left'}
        className={cn(
          'w-[400px] sm:w-[540px] bg-gradient-to-br from-white to-gray-50 border-2',
          isRTL ? 'text-right' : 'text-left',
        )}
      >
        <button
          type="button"
          onClick={() => closeGuide()}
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
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 shadow-sm space-y-3">
                <div className={cn('flex items-center gap-2', isRTL && 'flex-row-reverse')}>
                  <Volume2 className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="font-semibold text-gray-900">{audioLabel}</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  <label className="flex flex-col gap-1">
                    {language === 'ar' ? 'اللغة' : 'Language'}
                    <select
                      className="rounded-md border border-input bg-background px-2 py-1.5"
                      value={prefs.language}
                      onChange={(e) =>
                        setPrefs({ ...prefs, language: e.target.value as AudioGuideLanguage })
                      }
                    >
                      <option value="ar">{language === 'ar' ? 'العربية' : 'Arabic'}</option>
                      <option value="en">English</option>
                      <option value="ur">{language === 'ar' ? 'اردو' : 'Urdu'}</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    {prefs.language === 'ar'
                      ? language === 'ar'
                        ? 'الفصحى / اللهجة'
                        : 'Arabic variant'
                      : prefs.language === 'ur'
                        ? 'Urdu region'
                        : 'English variant'}
                    <select
                      className="rounded-md border border-input bg-background px-2 py-1.5"
                      value={dialectValue}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (prefs.language === 'ar') {
                          setPrefs({
                            ...prefs,
                            arabicDialect: value as AudioGuidePreferences['arabicDialect'],
                          });
                        } else if (prefs.language === 'ur') {
                          setPrefs({
                            ...prefs,
                            urduDialect: value as AudioGuidePreferences['urduDialect'],
                          });
                        } else {
                          setPrefs({
                            ...prefs,
                            englishDialect: value as AudioGuidePreferences['englishDialect'],
                          });
                        }
                      }}
                    >
                      {dialectOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    {language === 'ar' ? 'الصوت' : 'Voice'}
                    <select
                      className="rounded-md border border-input bg-background px-2 py-1.5"
                      value={prefs.voiceURI || ''}
                      onChange={(e) => setPrefs({ ...prefs, voiceURI: e.target.value || null })}
                    >
                      <option value="">
                        {language === 'ar' ? 'تلقائي' : 'Auto'}
                      </option>
                      {dialectVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    {language === 'ar' ? `سرعة الكلام (${prefs.rate.toFixed(2)})` : `Speed (${prefs.rate.toFixed(2)})`}
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.05}
                      value={prefs.rate}
                      onChange={(e) => setPrefs({ ...prefs, rate: Number(e.target.value) })}
                    />
                  </label>
                </div>

                <div className={cn('flex flex-wrap gap-2', isRTL && 'flex-row-reverse')}>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void startPlay()}
                    disabled={narrationStatus === 'playing'}
                  >
                    <Play className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                    {language === 'ar' ? 'تشغيل' : 'Play'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={narrationStatus === 'idle'}
                    onClick={() => {
                      if (narrationStatus === 'paused') {
                        resumeGuideNarration();
                        setNarrationStatus('playing');
                        startPolling();
                      } else {
                        pauseGuideNarration();
                        setNarrationStatus('paused');
                      }
                    }}
                  >
                    <Pause className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                    {narrationStatus === 'paused'
                      ? language === 'ar'
                        ? 'متابعة'
                        : 'Resume'
                      : language === 'ar'
                        ? 'إيقاف مؤقت'
                        : 'Pause'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={narrationStatus === 'idle'}
                    onClick={() => {
                      stopGuideNarration();
                      setNarrationStatus('idle');
                      stopPolling();
                    }}
                  >
                    <Square className={cn('h-4 w-4', isRTL ? 'ml-2' : 'mr-2')} />
                    {language === 'ar' ? 'إيقاف' : 'Stop'}
                  </Button>
                </div>

                {scriptPreview ? (
                  <p className="text-xs text-muted-foreground leading-relaxed max-h-28 overflow-y-auto rounded-md bg-white/80 p-2 border">
                    {scriptPreview}
                  </p>
                ) : null}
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
                {guideContent.importantButtons?.length ? (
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
                ) : null}
                {guideContent.notesAndTips?.length ? (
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
                ) : null}
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                {language === 'ar' ? 'لا يوجد دليل متاح لهذه الصفحة' : 'No guide available for this page'}
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}