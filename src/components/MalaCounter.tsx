import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { useEffect, useRef, useState } from 'react';
import { BHAKTI_QUOTES } from '../data/quotes';
import { getSandhyaLabel, TRANSLATIONS } from '../data/translations';
import {
  ChantMode,
  Language,
  Mantra,
  Preferences,
  SadhakaProfile,
  ThemeMode,
} from '../types/mala';
import { sacredAudio } from '../utils/sacredAudio';
import { DeityAvatar } from './DeityAvatar';

interface MalaCounterProps {
  language: Language;
  onToggleLanguage: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: SadhakaProfile;
  selectedMantra: Mantra;
  mode: ChantMode;
  onChangeMode: (mode: ChantMode) => void;
  currentCount: number;
  todayMalaCount: number;
  todayNirantarCount: number;
  isSessionActive: boolean;
  isSavingSession: boolean;
  preferences: Preferences;
  onUpdatePreferences: (patch: Partial<Preferences>) => void;
  onChantTap: () => void;
  onSaveResetSession: () => void;
  onOpenMantraModal: () => void;
  onNavigateToPassbook: () => void;
  onNavigateToProfile: () => void;
  celebrationMessage: string | null;
}

const RING_RADIUS = 96;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function MalaCounter({
  language,
  onToggleLanguage,
  theme,
  onToggleTheme,
  profile,
  selectedMantra,
  mode,
  onChangeMode,
  currentCount,
  todayMalaCount,
  todayNirantarCount,
  isSessionActive,
  isSavingSession,
  preferences,
  onUpdatePreferences,
  onChantTap,
  onSaveResetSession,
  onOpenMantraModal,
  onNavigateToPassbook,
  onNavigateToProfile,
  celebrationMessage,
}: MalaCounterProps) {
  const t = TRANSLATIONS[language];
  const sandhya = getSandhyaLabel(language);

  const [pulseActive, setPulseActive] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  // Quote Carousel & Speech Synthesis state
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [quoteAudioMessage, setQuoteAudioMessage] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const speechStartTimeout = useRef<number | null>(null);

  const clearSpeechStartTimeout = () => {
    if (speechStartTimeout.current !== null) {
      window.clearTimeout(speechStartTimeout.current);
      speechStartTimeout.current = null;
    }
  };

  const currentQuote = BHAKTI_QUOTES[quoteIdx % BHAKTI_QUOTES.length];
  const isUnlimited = mode === 'unlimited';
  const progress = isUnlimited ? 1 : currentCount / 108;
  const strokeDashoffset = isUnlimited
    ? 0
    : Number((RING_CIRCUMFERENCE * (1 - progress)).toFixed(2));

  // Auto-rotate Bhakti quotes every 15 seconds
  useEffect(() => {
    if (!preferences.quotesVisible || !preferences.quoteAutoRotate || isSpeaking) return;
    const timer = setInterval(() => {
      setQuoteIdx((idx) => (idx + 1) % BHAKTI_QUOTES.length);
    }, 15000);
    return () => clearInterval(timer);
  }, [preferences.quotesVisible, preferences.quoteAutoRotate, isSpeaking]);

  // Cancel speech synthesis when switching language or unmounting
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      clearSpeechStartTimeout();
    };
  }, [language]);

  useEffect(() => {
    if (!pulseActive) return;
    const id = setTimeout(() => setPulseActive(false), 180);
    return () => clearTimeout(id);
  }, [pulseActive]);

  // Reset inline confirm if count returns to 0
  useEffect(() => {
    if (currentCount === 0) setConfirmReset(false);
  }, [currentCount]);

  // Spacebar chanting on desktop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerChant();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const triggerHapticFeedback = async (isMalaComplete: boolean) => {
    if (!preferences.vibrationEnabled) return;
    if (Capacitor.isNativePlatform()) {
      try {
        if (isMalaComplete) {
          await Haptics.notification({ type: NotificationType.Success });
        } else {
          await Haptics.impact({ style: ImpactStyle.Light });
        }
        return;
      } catch {
        // Fallback to Web Vibration API if native haptics fail
      }
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(isMalaComplete ? [30, 40, 30] : 20);
    }
  };

  const triggerChant = () => {
    if (!isSessionActive) {
      onOpenMantraModal();
      return;
    }
    if (isSavingSession || (!isUnlimited && currentCount >= 108)) return;
    const isMalaComplete = !isUnlimited && currentCount + 1 >= 108;
    void triggerHapticFeedback(isMalaComplete);
    setPulseActive(true);
    setRippleKey((k) => k + 1);
    setConfirmReset(false);
    onChantTap();
  };

  const handleToggleSpeakQuote = () => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      sacredAudio.playMalaBell();
      setQuoteAudioMessage(t.quoteAudioFallback);
      return;
    }
    const synth = window.speechSynthesis;

    if (isSpeaking) {
      synth.cancel();
      clearSpeechStartTimeout();
      setIsSpeaking(false);
      setQuoteAudioMessage(null);
      return;
    }

    synth.cancel();
    setQuoteAudioMessage(null);
    const utterance = new SpeechSynthesisUtterance(
      `${currentQuote.text[language]} — ${currentQuote.author[language]}`
    );
    const targetLang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.lang = targetLang;
    utterance.rate = 0.82;
    utterance.pitch = 0.9;

    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = synth.getVoices();
    } catch (error) {
      console.error('Quote voice lookup failed:', error);
    }
    const languageVoices = voices.filter((voice) =>
      voice.lang.toLowerCase().startsWith(language)
    );
    const matchingVoice =
      languageVoices.find((voice) =>
        /natural|neural|premium|enhanced/i.test(voice.name)
      ) ||
      languageVoices.find((voice) =>
        voice.lang.toLowerCase() === targetLang.toLowerCase()
      ) ||
      languageVoices[0];
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onstart = clearSpeechStartTimeout;
    utterance.onend = () => {
      clearSpeechStartTimeout();
      setIsSpeaking(false);
    };
    utterance.onerror = (event) => {
      clearSpeechStartTimeout();
      setIsSpeaking(false);
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        sacredAudio.playMalaBell();
        setQuoteAudioMessage(t.quoteAudioFallback);
      }
    };

    setIsSpeaking(true);
    try {
      speechStartTimeout.current = window.setTimeout(() => {
        speechStartTimeout.current = null;
        synth.cancel();
        setIsSpeaking(false);
        setQuoteAudioMessage(t.quoteAudioFallback);
      }, 10000);
      synth.speak(utterance);
    } catch (error) {
      clearSpeechStartTimeout();
      console.error('Quote speech playback failed:', error);
      setIsSpeaking(false);
      sacredAudio.playMalaBell();
      setQuoteAudioMessage(t.quoteAudioFallback);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-6 space-y-4">
      {/* Top Header: Mantra Selector, Streak, Clickable Punya Points, Theme Toggle, Deity Avatar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          id="mantra-selector"
          type="button"
          onClick={onOpenMantraModal}
          className="flex items-center gap-2 bg-[#EFE8DC] dark:bg-[#1f1b17] hover:bg-[#E5DCCD] dark:hover:bg-[#28231d] border border-[#E2D6C3] dark:border-[#382f27]/70 px-3.5 py-2 rounded-full shadow-sm active:scale-95 transition-all min-w-0 max-w-[54%] sm:max-w-xs min-h-[44px]"
        >
          <span className="text-xs sm:text-sm font-medium text-[#2A211B] dark:text-[#f5ece3] truncate">
            {selectedMantra.name[language]}
          </span>
          <span className="material-symbols-outlined text-[#B8530F] dark:text-[#ff9b57] text-[18px] shrink-0">
            expand_more
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Live Streak Badge */}
          <div className="flex items-center gap-1 bg-white dark:bg-[#181512] border border-[#E4D9C8] dark:border-[#28231d] px-2.5 py-2 rounded-full min-h-[40px]">
            <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] text-[16px]">
              local_fire_department
            </span>
            <span className="text-xs font-medium text-[#2A211B] dark:text-[#f5ece3] tabular-nums whitespace-nowrap">
              {profile.streakDays} {t.days}
            </span>
          </div>
          {/* Clickable Punya Points Pill -> Passbook */}
          <button
            type="button"
            onClick={onNavigateToPassbook}
            title={t.navPassbook}
            className="flex items-center gap-1 bg-white dark:bg-[#181512] hover:bg-[#F5EDE0] dark:hover:bg-[#1f1b17] border border-[#E4D9C8] dark:border-[#28231d] px-2.5 py-2 rounded-full transition-colors min-h-[40px]"
          >
            <span className="material-symbols-outlined material-symbols-filled text-[#9E6B13] dark:text-[#f4be64] text-[16px]">
              auto_awesome
            </span>
            <span className="text-xs font-semibold text-[#9E6B13] dark:text-[#f4be64] tabular-nums whitespace-nowrap">
              {profile.punyaPoints.toLocaleString()} {t.punya}
            </span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark theme"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#181512] hover:bg-[#F5EDE0] dark:hover:bg-[#1f1b17] border border-[#E4D9C8] dark:border-[#28231d] flex items-center justify-center text-[#5A4A3E] dark:text-[#f4be64] transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[19px]">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {/* Deity Avatar -> Sadhana Profile */}
          <button
            type="button"
            onClick={onNavigateToProfile}
            aria-label={t.sadhakaProfileTitle}
            className="rounded-full focus-visible:outline-2 focus-visible:outline-[#ff9b57] transition-transform active:scale-95 shrink-0"
          >
            <DeityAvatar deityId={profile.deityId} sizeClass="w-10 h-10" />
          </button>
        </div>
      </div>

      {/* Sub-header: Language Switcher & Sandhya */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="flex items-center gap-1.5 bg-[#EFE8DC] dark:bg-[#181512] hover:bg-[#E5DCCD] dark:hover:bg-[#1f1b17] border border-[#E2D6C3] dark:border-[#28231d] px-3 py-1.5 rounded-full text-xs font-medium text-[#5A4A3E] dark:text-[#d8c2ad] transition-colors min-h-[38px]"
        >
          <span className="material-symbols-outlined text-[15px]">translate</span>
          <span>{language === 'en' ? t.english : t.hindi}</span>
        </button>

        <span className="text-xs sm:text-sm text-[#5A4A3E] dark:text-[#baa899]">{sandhya}</span>
      </div>

      {/* Celebration / Session Saved Banner */}
      {celebrationMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#F5EDE0] dark:bg-[#1f1b17] border border-[#B8530F]/40 dark:border-[#f4be64]/40 text-xs sm:text-sm font-medium text-[#2A211B] dark:text-[#f5ece3] flex items-center justify-center gap-2 shadow-sm"
        >
          <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#f4be64] text-[18px]">
            spa
          </span>
          <span>{celebrationMessage}</span>
        </div>
      )}

      {/* Responsive Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0 max-w-full">
        {/* Centerpiece Mala Counter Column */}
        <div className="lg:col-span-7 flex flex-col items-center min-w-0 max-w-full">
          {/* Segmented Mode Toggle */}
          <div className="w-full max-w-md grid grid-cols-2 gap-1 bg-[#EFE8DC] dark:bg-[#181512] p-1 rounded-xl border border-[#E2D6C3] dark:border-[#28231d]">
            <button
              id="mode-108"
              type="button"
              disabled={isSavingSession}
              onClick={() => onChangeMode('108')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all min-h-[44px] whitespace-nowrap ${
                !isUnlimited
                  ? 'bg-[#B8530F] text-[#FFF8F0] shadow-md'
                  : 'bg-transparent text-[#5A4A3E] dark:text-[#baa899] hover:text-[#2A211B] dark:hover:text-[#f5ece3]'
              }`}
            >
              {t.mode108}
            </button>
            <button
              id="mode-unlimited"
              type="button"
              disabled={isSavingSession}
              onClick={() => onChangeMode('unlimited')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all min-h-[44px] whitespace-nowrap ${
                isUnlimited
                  ? 'bg-[#B8530F] text-[#FFF8F0] shadow-md'
                  : 'bg-transparent text-[#5A4A3E] dark:text-[#baa899] hover:text-[#2A211B] dark:hover:text-[#f5ece3]'
              }`}
            >
              {t.modeNirantar}
            </button>
          </div>

          {/* Mode Legend */}
          <div className="w-full max-w-md mt-2.5 space-y-3">
            <p className="text-center text-xs font-medium text-[#7D6B5D] dark:text-[#baa899]">
              {isUnlimited ? t.legendNirantar : t.legend108}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#E4D9C8] dark:border-[#28231d] bg-white dark:bg-[#181512] px-3 py-2.5 text-center">
                <p className="text-[11px] text-[#7D6B5D] dark:text-[#baa899]">{t.todayMalaCount}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#B8530F] dark:text-[#ff9b57]">
                  {todayMalaCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-[#E4D9C8] dark:border-[#28231d] bg-white dark:bg-[#181512] px-3 py-2.5 text-center">
                <p className="text-[11px] text-[#7D6B5D] dark:text-[#baa899]">{t.todayNirantarCount}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#9E6B13] dark:text-[#f4be64]">
                  {todayNirantarCount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Glowing 108-Bead Circular Progress Ring */}
          <div className="relative w-full flex flex-col items-center justify-center py-5 sm:py-7">
            {/* Ambient Diya Glow */}
            <div
              id="diya-glow"
              className={`absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-br from-[#b8530f]/25 via-[#f4be64]/15 to-transparent blur-2xl pointer-events-none transition-all duration-200 ${
                pulseActive ? 'opacity-100 scale-105' : 'opacity-75 scale-100'
              }`}
            />

            {/* Forward-Only Tap Circle */}
            <button
              id="chant-tap-area"
              type="button"
              onClick={triggerChant}
              aria-label={`${t.tapToChant} (${currentCount})`}
              className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full flex items-center justify-center select-none cursor-pointer active:scale-[0.98] transition-transform focus-visible:outline-2 focus-visible:outline-[#ff9b57]"
            >
              {rippleKey > 0 && (
                <span
                  key={rippleKey}
                  className="absolute inset-2 rounded-full border border-[#B8530F]/50 dark:border-[#ff9b57]/55 pointer-events-none animate-mala-ripple"
                />
              )}

              <svg className="w-full h-full -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
                <defs>
                  <linearGradient id="saffronGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#e87a35" />
                    <stop offset="100%" stopColor="#f4be64" />
                  </linearGradient>
                </defs>
                {/* Track Circle */}
                <circle
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={theme === 'dark' ? '#221f1c' : '#E6DCCB'}
                  strokeWidth="8"
                />
                {/* Subtle Rudraksha 108-bead dots */}
                {!isUnlimited && (
                  <circle
                    cx="110"
                    cy="110"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={theme === 'dark' ? '#46392e' : '#C9B79C'}
                    strokeWidth="2.5"
                    strokeDasharray="1.2 4.38"
                    opacity="0.7"
                  />
                )}
                {/* Active Progress Circle */}
                <circle
                  id="progress-ring"
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="url(#saffronGoldGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-200 ease-out"
                />
              </svg>

              {/* Inner Bead Surface */}
              <div className="absolute inset-5 rounded-full bg-white dark:bg-[#181512] shadow-xl border border-[#E4D9C8] dark:border-[#28231d] flex flex-col items-center justify-center">
                <span className="text-[11px] font-semibold text-[#9E6B13] dark:text-[#f4be64] tracking-[0.14em] uppercase mb-1">
                  {isUnlimited ? t.unlimitedCount : t.currentBead}
                </span>

                <div className="flex items-baseline gap-1.5">
                  <span
                    id="bead-count"
                    className="text-6xl sm:text-7xl font-light text-[#2A211B] dark:text-[#f5ece3] tabular-nums tracking-tight"
                  >
                    {currentCount}
                  </span>
                  {!isUnlimited && (
                    <span className="text-xl sm:text-2xl font-normal text-[#7D6B5D] dark:text-[#baa899] tabular-nums">
                      / 108
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5 bg-[#F5EDE0] dark:bg-[#1f1b17] px-3.5 py-1.5 rounded-full">
                  <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#f4be64] text-[14px]">
                    spa
                  </span>
                  <span className="text-xs font-medium text-[#9E6B13] dark:text-[#f4be64] tabular-nums">
                    {t.malasCompleted}: {Math.floor(todayMalaCount / 108)}
                  </span>
                </div>
              </div>
            </button>

            <p className="mt-3 text-xs sm:text-sm text-[#5A4A3E] dark:text-[#baa899]">
              {t.tapToChant}
            </p>

            <p className="mt-1 text-[11px] text-center text-[#7D6B5D] dark:text-[#baa899]">
              {t.autosaveNote}
            </p>

            <div className="mt-3 flex items-center justify-center gap-2">
              {confirmReset ? (
                <div className="flex items-center gap-2 bg-[#EFE8DC] dark:bg-[#181512] p-1.5 rounded-xl border border-[#E2D6C3] dark:border-[#382f27]">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] min-h-[40px]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveResetSession();
                      setConfirmReset(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#B8530F] hover:bg-[#9E450A] text-[#FFF8F0] text-xs font-semibold min-h-[40px] shadow-sm"
                  >
                    {t.confirmSaveReset}
                  </button>
                </div>
              ) : (
                <button
                  id="finish-session-btn"
                  type="button"
                  disabled={currentCount === 0 || isSavingSession}
                  onClick={() => setConfirmReset(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#EFE8DC] dark:bg-[#1f1b17] hover:bg-[#E5DCCD] dark:hover:bg-[#28231d] border border-[#E2D6C3] dark:border-[#382f27] text-[#9E6B13] dark:text-[#f4be64] disabled:opacity-40 text-sm font-medium shadow-sm active:scale-95 transition-all min-h-[44px]"
                >
                  {t.saveResetSession}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Mantra Card & Bhakti Quote Carousel */}
        <div className="lg:col-span-5 flex flex-col gap-4 min-w-0 max-w-full">
          {/* Active Mantra Card */}
          <div className="bg-white dark:bg-[#181512] rounded-xl p-5 border border-[#E4D9C8] dark:border-[#28231d] shadow-sm">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0 max-w-full">
                <p className="text-xs text-[#7D6B5D] dark:text-[#baa899]">
                  {selectedMantra.deity[language]}
                </p>
                <p className="text-lg font-devanagari font-semibold text-[#B8530F] dark:text-[#f4be64] mt-1">
                  {selectedMantra.devanagari}
                </p>
                <p className="text-sm text-[#5A4A3E] dark:text-[#baa899] mt-1.5 leading-relaxed">
                  {selectedMantra.meaning[language]}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenMantraModal}
                aria-label={t.mantraSheetTitle}
                className="w-10 h-10 rounded-xl bg-[#F5EDE0] dark:bg-[#1f1b17] text-[#B8530F] dark:text-[#ff9b57] flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </button>
            </div>
          </div>

          {/* Bottom Bhakti Quote Carousel (Audio + Focus Mode) */}
          {preferences.quotesVisible ? (
            <div
              id="wisdom-card"
              onTouchStart={(e) => {
                touchStartX.current = e.changedTouches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                if (Math.abs(delta) > 40) {
                  setQuoteIdx((idx) =>
                    delta < 0
                      ? (idx + 1) % BHAKTI_QUOTES.length
                      : (idx - 1 + BHAKTI_QUOTES.length) % BHAKTI_QUOTES.length
                  );
                }
                touchStartX.current = null;
              }}
              className="relative min-w-0 max-w-full bg-white dark:bg-[#181512] rounded-xl p-5 shadow-md border border-[#E4D9C8] dark:border-[#28231d] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined material-symbols-filled text-[#9E6B13] dark:text-[#f4be64] text-[18px]">
                    temple_hindu
                  </span>
                  <span className="text-xs font-semibold text-[#9E6B13] dark:text-[#f4be64] tracking-wider uppercase">
                    {t.devotionalWisdom}
                  </span>
                </div>

                <button
                  id="dismiss-wisdom"
                  type="button"
                  aria-label="Hide quote card"
                  onClick={() => {
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                      clearSpeechStartTimeout();
                      setIsSpeaking(false);
                    }
                    onUpdatePreferences({ quotesVisible: false });
                  }}
                  className="w-8 h-8 rounded-full bg-[#F5EDE0] dark:bg-[#1f1b17] flex items-center justify-center text-[#5A4A3E] dark:text-[#baa899] hover:text-[#2A211B] dark:hover:text-[#f5ece3] transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>

              {/* Clickable Quote to Read Aloud */}
              <button
                type="button"
                onClick={handleToggleSpeakQuote}
                className="min-w-0 max-w-full text-left group focus-visible:outline-2 focus-visible:outline-[#ff9b57] rounded-lg"
              >
                <p className="max-w-full [overflow-wrap:anywhere] text-sm sm:text-base font-serif-sacred text-[#2A211B] dark:text-[#f5ece3] italic leading-relaxed">
                  {currentQuote.text[language]}
                </p>
                <p className="max-w-full [overflow-wrap:anywhere] text-xs text-[#7D6B5D] dark:text-[#baa899] mt-2">
                  — {currentQuote.author[language]} · {currentQuote.source[language]}
                </p>
              </button>
              {quoteAudioMessage && (
                <p
                  role="status"
                  className="min-w-0 max-w-full [overflow-wrap:anywhere] text-[11px] text-[#7D6B5D] dark:text-[#baa899]"
                >
                  {quoteAudioMessage}
                </p>
              )}

              {/* Audio Listen Button + Carousel Dots */}
              <div className="pt-1 flex min-w-0 items-center justify-between gap-3">
                <button
                  id="listen-chant-btn"
                  type="button"
                  onClick={handleToggleSpeakQuote}
                  className="flex items-center gap-2 bg-[#B8530F] hover:bg-[#9E450A] text-[#FFF8F0] px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium shadow-sm active:scale-95 transition-all min-h-[42px]"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                    {isSpeaking ? 'stop_circle' : 'volume_up'}
                  </span>
                  <span>{isSpeaking ? t.stopListening : t.listenQuote}</span>
                  {isSpeaking && (
                    <span className="flex items-end gap-0.5 h-3 ml-1" aria-hidden="true">
                      <span className="w-0.5 h-2 bg-[#FFF8F0] rounded-full animate-pulse" />
                      <span className="w-0.5 h-3 bg-[#FFF8F0] rounded-full animate-pulse" />
                      <span className="w-0.5 h-1.5 bg-[#FFF8F0] rounded-full animate-pulse" />
                    </span>
                  )}
                </button>

                {/* Carousel Dots + Arrows */}
                <div className="flex items-center gap-1.5">
                  {BHAKTI_QUOTES.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      aria-label={`Quote ${idx + 1}`}
                      onClick={() => setQuoteIdx(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === quoteIdx
                          ? 'w-5 bg-[#B8530F] dark:bg-[#ff9b57]'
                          : 'w-2 bg-[#D8CBB8] dark:bg-[#382f27]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center lg:justify-start">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ quotesVisible: true })}
                className="px-4 py-2 rounded-full bg-[#EFE8DC] dark:bg-[#181512] border border-[#E2D6C3] dark:border-[#28231d] text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] hover:text-[#2A211B] dark:hover:text-[#f5ece3] flex items-center gap-1.5 min-h-[38px]"
              >
                <span className="material-symbols-outlined text-[15px]">format_quote</span>
                <span>{t.showQuote}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
