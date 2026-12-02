import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthOnboarding } from './components/AuthOnboarding';
import { MalaCounter } from './components/MalaCounter';
import { MantraModal } from './components/MantraModal';
import { PunyaPassbook } from './components/PunyaPassbook';
import { SadhanaProfile } from './components/SadhanaProfile';
import { PRESET_MANTRAS, TRANSLATIONS } from './data/translations';
import {
  authFetch,
  initAuth,
  onAuthStateChange,
  signOutUser,
  type AuthUser,
} from './lib/auth';
import {
  AppTab,
  ChantMode,
  DbJapaSession,
  DbProfile,
  DeityId,
  Gender,
  Language,
  Mantra,
  PassbookEntry,
  Preferences,
  SadhakaProfile,
  ThemeMode,
} from './types/mala';
import { sacredAudio } from './utils/sacredAudio';

const EMPTY_PROFILE: SadhakaProfile = {
  id: '',
  isLoggedIn: false,
  sadhakaId: '',
  name: '',
  contact: '',
  gender: null,
  deityId: 'shiva',
  preferredLanguage: 'en',
  streakDays: 0,
  punyaPoints: 0,
  createdAt: '',
};

const DEFAULT_PREFERENCES: Preferences = {
  soundEnabled: true,
  vibrationEnabled: true,
  ambientDroneEnabled: false,
  quotesVisible: true,
  quoteAutoRotate: true,
};

function toLocalDateKey(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDeityId(raw: unknown): DeityId {
  const valid: DeityId[] = ['shiva', 'krishna', 'rama', 'durga', 'ganesha', 'hanuman'];
  if (typeof raw === 'string') {
    if (valid.includes(raw as DeityId)) return raw as DeityId;
    const match = valid.find((d) => raw.toLowerCase().includes(d));
    if (match) return match;
  }
  return 'shiva';
}

function parseGender(raw: unknown): Gender | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'male' || normalized === 'female' || normalized === 'other') {
    return normalized;
  }
  return null;
}

function toTitleCaseGender(gender: Gender): 'Male' | 'Female' | 'Other' {
  if (gender === 'male') return 'Male';
  if (gender === 'female') return 'Female';
  return 'Other';
}

function mapDbProfileToSadhakaProfile(row: DbProfile | null, user: AuthUser): SadhakaProfile {
  const preferredLang = (row?.preferred_language ?? row?.language ?? row?.lang ?? 'en') as Language;
  const deityAvatar = parseDeityId(
    row?.avatar_id ?? row?.deity_avatar ?? row?.deity_id ?? row?.avatar_url ?? row?.deity ?? row?.avatar
  );
  const displayName =
    row?.full_name ??
    row?.name ??
    user.name ??
    user.email?.split('@')[0] ??
    'Sadhaka';

  return {
    id: row?.firebase_uid ?? row?.id ?? user.uid,
    isLoggedIn: true,
    sadhakaId: row?.sadhaka_id ?? '',
    name: displayName,
    contact: user.email ?? '',
    gender: parseGender(row?.gender),
    deityId: deityAvatar,
    preferredLanguage: preferredLang === 'hi' ? 'hi' : 'en',
    streakDays: Number(row?.current_streak ?? 0),
    punyaPoints: Number(row?.total_punya_points ?? 0),
    createdAt: row?.created_at ?? '',
  };
}

function mapDbSessionToPassbookEntry(row: DbJapaSession): PassbookEntry {
  const matchedPreset = PRESET_MANTRAS.find(
    (m) => m.name.en === row.mantra_name || m.name.hi === row.mantra_name
  );
  const uiMode: ChantMode = row.mode === 'mala_108' ? '108' : 'unlimited';
  const pointsEarned =
    row.points_earned ??
    (uiMode === '108' ? row.malas_completed * 100 : row.chants_count);

  return {
    id: row.id,
    mantraId: matchedPreset?.id ?? row.mantra_name,
    mantraName: matchedPreset
      ? matchedPreset.name
      : { en: row.mantra_name, hi: row.mantra_name },
    mode: uiMode,
    chants: row.chants_count,
    malas: row.malas_completed,
    pointsEarned,
    startTime: row.started_at,
    endTime: row.ended_at,
  };
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeTab, setActiveTab] = useState<AppTab>('counter');
  const [mode, setMode] = useState<ChantMode>('108');
  const [selectedMantraId, setSelectedMantraId] = useState<string>(PRESET_MANTRAS[0].id);
  const [customMantras, setCustomMantras] = useState<Mantra[]>([]);
  const [currentCount, setCurrentCount] = useState(0);
  const [sessionMalas, setSessionMalas] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<string | null>(null);
  const [profile, setProfile] = useState<SadhakaProfile>(EMPTY_PROFILE);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [entries, setEntries] = useState<PassbookEntry[]>([]);

  const [isMantraModalOpen, setIsMantraModalOpen] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);

  const t = TRANSLATIONS[language];

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const fetchProfile = useCallback(async (user: AuthUser): Promise<SadhakaProfile> => {
    const res = await authFetch('/api/profile');
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error ?? 'Failed to fetch profile.');
    }

    const { profile: data } = (await res.json()) as { profile: DbProfile | null };
    const mapped = mapDbProfileToSadhakaProfile(data ?? null, user);
    setProfile(mapped);
    if (data?.preferred_language) {
      setLanguage(mapped.preferredLanguage);
    }
    return mapped;
  }, []);

  const fetchSessions = useCallback(async () => {
    const res = await authFetch('/api/sessions');
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      console.error('Failed to fetch japa_sessions:', errBody.error ?? res.statusText);
      return;
    }

    const { sessions } = (await res.json()) as { sessions?: DbJapaSession[] };
    const mapped = (sessions ?? []).map(mapDbSessionToPassbookEntry);
    setEntries(mapped);
  }, []);

  const loadUserWorkspace = useCallback(
    async (user: AuthUser) => {
      setProfileLoading(true);
      try {
        await Promise.all([fetchProfile(user), fetchSessions()]);
      } catch (err) {
        console.error('Failed to load workspace:', err);
      } finally {
        setProfileLoading(false);
      }
    },
    [fetchProfile, fetchSessions]
  );

  // Initialize Neon Auth & listen for auth changes
  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChange((nextUser) => {
      if (!mounted) return;
      setAuthUser(nextUser);
      setAuthLoading(false);

      if (nextUser) {
        void loadUserWorkspace(nextUser);
      } else {
        setProfile(EMPTY_PROFILE);
        setEntries([]);
        setCurrentCount(0);
        setSessionMalas(0);
        setSessionStartTime(null);
        setActiveTab('counter');
      }
    });

    void initAuth().catch((err) => {
      console.error('Failed to initialize Neon Auth:', err);
      if (mounted) setAuthLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadUserWorkspace]);

  // Ambient 432 Hz drone sync
  useEffect(() => {
    if (authUser && profile.gender !== null && preferences.ambientDroneEnabled) {
      sacredAudio.startDrone(0.4, 432);
    } else {
      sacredAudio.stopDrone();
    }
  }, [authUser, profile.gender, preferences.ambientDroneEnabled]);

  useEffect(() => {
    return () => sacredAudio.stopDrone();
  }, []);

  useEffect(() => {
    if (!celebrationMessage) return;
    const id = setTimeout(() => setCelebrationMessage(null), 4500);
    return () => clearTimeout(id);
  }, [celebrationMessage]);

  // Android hardware back button handling via @capacitor/app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      if (isMantraModalOpen) {
        setIsMantraModalOpen(false);
        return;
      }
      if (activeTab !== 'counter') {
        setActiveTab('counter');
        return;
      }
      void CapacitorApp.exitApp();
    });

    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, [isMantraModalOpen, activeTab]);

  const allMantras = useMemo(
    () => [...PRESET_MANTRAS, ...customMantras],
    [customMantras]
  );

  const selectedMantra = useMemo(
    () => allMantras.find((m) => m.id === selectedMantraId) ?? allMantras[0],
    [allMantras, selectedMantraId]
  );

  // Compute 30-day & daily activity map directly from public.japa_sessions
  const activeDayMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of entries) {
      const key = toLocalDateKey(entry.endTime);
      map[key] = (map[key] ?? 0) + entry.chants;
    }
    return map;
  }, [entries]);

  const persistProfileFields = useCallback(
    async (
      user: AuthUser,
      fields: { gender?: Gender; deityId?: DeityId; language?: Language }
    ) => {
      const payload: Record<string, unknown> = {};
      if (fields.gender !== undefined) {
        payload.gender = toTitleCaseGender(fields.gender);
      }
      if (fields.deityId !== undefined) {
        payload.avatar_id = fields.deityId;
      }
      if (fields.language !== undefined) {
        payload.preferred_language = fields.language;
      }

      if (Object.keys(payload).length === 0) return;

      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? 'Failed to update profile.');
      }

      const { profile: updated } = (await res.json()) as { profile?: DbProfile };
      if (updated) {
        setProfile(mapDbProfileToSadhakaProfile(updated, user));
      }
    },
    []
  );

  const handleCompleteOnboarding = async (payload: {
    gender: Gender;
    deityId: DeityId;
    language: Language;
  }) => {
    if (!authUser) return;

    await persistProfileFields(authUser, payload);

    setLanguage(payload.language);
    setActiveTab('counter');
    await loadUserWorkspace(authUser);
  };

  const recordJapaSession = async (params: {
    mantraName: string;
    sessionMode: ChantMode;
    chantsCount: number;
    malasCompleted: number;
    startedAt: string;
    endedAt: string;
  }) => {
    if (!authUser) return;

    const dbMode = params.sessionMode === '108' ? 'mala_108' : 'unlimited';

    const res = await authFetch('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        mantra_name: params.mantraName,
        mode: dbMode,
        chants_count: params.chantsCount,
        malas_completed: params.malasCompleted,
        started_at: params.startedAt,
        ended_at: params.endedAt,
      }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      console.error('Failed to insert japa_session:', errBody.error ?? res.statusText);
      return;
    }

    const data = (await res.json()) as {
      session?: DbJapaSession;
      profile?: DbProfile;
    };

    if (data.profile) {
      setProfile(mapDbProfileToSadhakaProfile(data.profile, authUser));
    }
    if (data.session) {
      setEntries((prev) => [mapDbSessionToPassbookEntry(data.session!), ...prev]);
    }
  };

  const handleChantTap = () => {
    const nowIso = new Date().toISOString();

    const isUnlimited = mode === 'unlimited';
    const nextCountRaw = currentCount + 1;
    const hit108Mala = !isUnlimited && nextCountRaw >= 108;
    const startTime = sessionStartTime ?? nowIso;

    if (hit108Mala) {
      if (preferences.soundEnabled) {
        sacredAudio.playMalaBell();
      }
      setCurrentCount(0);
      setSessionMalas((m) => m + 1);
      setSessionStartTime(null);
      setCelebrationMessage(t.malaCompletedToast);

      void recordJapaSession({
        mantraName: selectedMantra.name.en,
        sessionMode: '108',
        chantsCount: 108,
        malasCompleted: 1,
        startedAt: startTime,
        endedAt: nowIso,
      });
      return;
    }

    if (preferences.soundEnabled) {
      sacredAudio.playBeadClick();
    }

    setCurrentCount(nextCountRaw);
    if (!sessionStartTime) {
      setSessionStartTime(startTime);
    }
  };

  const handleSaveResetSession = () => {
    if (currentCount <= 0) return;

    const nowIso = new Date().toISOString();
    const startIso = sessionStartTime ?? nowIso;

    if (mode === 'unlimited') {
      const savedChants = currentCount;
      if (preferences.soundEnabled) {
        sacredAudio.playMalaBell();
      }

      setCurrentCount(0);
      setSessionStartTime(null);
      setCelebrationMessage(t.nirantarSavedToast.replace('{pts}', String(savedChants)));

      void recordJapaSession({
        mantraName: selectedMantra.name.en,
        sessionMode: 'unlimited',
        chantsCount: savedChants,
        malasCompleted: Math.floor(savedChants / 108),
        startedAt: startIso,
        endedAt: nowIso,
      });
    } else {
      setCurrentCount(0);
      setSessionStartTime(null);
      setCelebrationMessage(t.sessionResetToast);
    }
  };

  const handleAddCustomMantra = (name: string, devanagari: string) => {
    const newMantra: Mantra = {
      id: `custom-${Date.now()}`,
      name: { en: name, hi: name },
      devanagari,
      deity: { en: 'Personal Sankalpa', hi: 'व्यक्तिगत संकल्प' },
      meaning: { en: 'Personal devotional mantra', hi: 'व्यक्तिगत साधना मंत्र' },
      isCustom: true,
    };

    setCustomMantras((prev) => [...prev, newMantra]);
    setSelectedMantraId(newMantra.id);
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    if (authUser && profile.gender !== null) {
      setProfile((prev) => ({ ...prev, preferredLanguage: nextLang }));
      void persistProfileFields(authUser, { language: nextLang }).catch((err) =>
        console.error('Failed to update language:', err)
      );
    }
  };

  const handleDeityChange = (deityId: DeityId) => {
    setProfile((prev) => ({ ...prev, deityId }));
    if (authUser) {
      void persistProfileFields(authUser, { deityId }).catch((err) =>
        console.error('Failed to update deity:', err)
      );
    }
  };

  const handleSignOut = async () => {
    sacredAudio.stopDrone();
    await signOutUser();
  };

  const handleDeleteAccount = async () => {
    const res = await authFetch('/api/profile', { method: 'DELETE' });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error ?? 'Failed to delete account.');
    }
    sacredAudio.stopDrone();
    await signOutUser();
  };

  // Metrics for Sadhana Profile computed from japa_sessions
  const todayKey = toLocalDateKey(new Date());
  const todayChants = activeDayMap[todayKey] ?? 0;
  const totalMalas = entries.reduce((sum, e) => sum + e.malas, 0);
  const lifetimeChants = entries.reduce((sum, e) => sum + e.chants, 0);

  // Loading state while verifying Neon Auth session or fetching profile
  if (authLoading || (authUser && profileLoading && !profile.id)) {
    return (
      <div className="min-h-dvh bg-[#F9F6F0] dark:bg-[#12100E] text-[#2A211B] dark:text-[#f5ece3] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#ff9b57] text-[36px] animate-pulse">
            spa
          </span>
          <p className="text-sm font-serif-sacred text-[#5A4A3E] dark:text-[#baa899]">
            {t.appName}
          </p>
        </div>
      </div>
    );
  }

  // Mandatory Login Gate
  if (!authUser) {
    return (
      <AuthOnboarding
        mode="login"
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  // Mandatory Onboarding Gate if gender is null in profiles
  if (profile.gender === null) {
    return (
      <AuthOnboarding
        mode="onboarding"
        userEmail={authUser.email ?? undefined}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F9F6F0] dark:bg-[#12100E] text-[#2A211B] dark:text-[#f5ece3] flex flex-col transition-colors duration-200">
      {/* Top Sticky App Bar */}
      <header className="sticky top-0 z-40 pt-safe bg-[#F9F6F0]/90 dark:bg-[#12100E]/90 backdrop-blur-xl border-b border-[#E4D9C8] dark:border-[#241e18]">
        <div className="max-w-6xl mx-auto h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('counter')}
              className="flex items-center gap-2 min-h-[44px] text-left focus-visible:outline-2 focus-visible:outline-[#ff9b57]"
            >
              <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#ff9b57] text-[22px] shrink-0">
                spa
              </span>
              <h1 className="text-lg sm:text-xl font-bold tracking-wide font-devanagari whitespace-nowrap truncate">
                {language === 'hi' ? 'जप माला गणक' : t.appName}
              </h1>
            </button>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Main navigation">
            {(
              [
                { id: 'counter', label: t.navCounter },
                { id: 'passbook', label: t.navPassbook },
                { id: 'profile', label: t.navProfile },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'text-[#B8530F] dark:text-[#ff9b57] border-[#B8530F] dark:border-[#ff9b57]'
                    : 'text-[#5A4A3E] dark:text-[#baa899] border-transparent hover:text-[#2A211B] dark:hover:text-[#f5ece3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Desktop Right Quick Action: Language */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleLanguageChange(language === 'en' ? 'hi' : 'en')}
              className="px-3 py-1.5 rounded-lg bg-[#EFE8DC] dark:bg-[#1f1b17] text-xs font-medium text-[#5A4A3E] dark:text-[#d8c2ad] min-h-[36px]"
            >
              {language === 'en' ? t.hindi : t.english}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-10">
        {activeTab === 'counter' && (
          <MalaCounter
            language={language}
            onToggleLanguage={() => handleLanguageChange(language === 'en' ? 'hi' : 'en')}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            profile={profile}
            selectedMantra={selectedMantra}
            mode={mode}
            onChangeMode={(nextMode) => {
              setMode(nextMode);
              setCurrentCount((prev) =>
                nextMode === '108' && prev >= 108 ? prev % 108 : prev
              );
            }}
            currentCount={currentCount}
            sessionMalas={sessionMalas}
            preferences={preferences}
            onUpdatePreferences={(patch) =>
              setPreferences((prev) => ({ ...prev, ...patch }))
            }
            onChantTap={handleChantTap}
            onSaveResetSession={handleSaveResetSession}
            onOpenMantraModal={() => setIsMantraModalOpen(true)}
            onNavigateToPassbook={() => setActiveTab('passbook')}
            onNavigateToProfile={() => setActiveTab('profile')}
            celebrationMessage={celebrationMessage}
          />
        )}

        {activeTab === 'passbook' && (
          <PunyaPassbook
            language={language}
            profile={profile}
            entries={entries}
          />
        )}

        {activeTab === 'profile' && (
          <SadhanaProfile
            language={language}
            onChangeLanguage={handleLanguageChange}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            profile={profile}
            onChangeDeity={handleDeityChange}
            entries={entries}
            activeDayMap={activeDayMap}
            todayChants={todayChants}
            totalMalas={totalMalas}
            lifetimeChants={lifetimeChants}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#F9F6F0]/95 dark:bg-[#12100E]/95 backdrop-blur-md border-t border-[#E4D9C8] dark:border-[#241e18] px-3 py-1.5"
      >
        <div className="grid grid-cols-3 gap-1.5 max-w-md mx-auto">
          {(
            [
              { id: 'counter', icon: 'all_inclusive', label: t.navCounter },
              { id: 'passbook', icon: 'menu_book', label: t.navPassbook },
              { id: 'profile', icon: 'self_improvement', label: t.navProfile },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors min-h-[48px] ${
                  active
                    ? 'bg-[#EFE8DC] dark:bg-[#1f1b17] text-[#B8530F] dark:text-[#ff9b57]'
                    : 'text-[#5A4A3E] dark:text-[#baa899]'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    active ? 'material-symbols-filled' : ''
                  }`}
                >
                  {tab.icon}
                </span>
                <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mantra & Preferences Bottom Sheet */}
      <MantraModal
        isOpen={isMantraModalOpen}
        language={language}
        mantras={allMantras}
        selectedMantraId={selectedMantra.id}
        preferences={preferences}
        onSelectMantra={(mantra) => setSelectedMantraId(mantra.id)}
        onAddCustomMantra={handleAddCustomMantra}
        onUpdatePreferences={(patch) =>
          setPreferences((prev) => ({ ...prev, ...patch }))
        }
        onClose={() => setIsMantraModalOpen(false)}
      />
    </div>
  );
}
