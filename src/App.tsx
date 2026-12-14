import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthOnboarding } from './components/AuthOnboarding';
import { MalaCounter } from './components/MalaCounter';
import { MantraModal } from './components/MantraModal';
import { PunyaPassbook } from './components/PunyaPassbook';
import { SadhanaProfile } from './components/SadhanaProfile';
import { PRESET_MANTRAS, TRANSLATIONS } from './data/translations';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  authFetch,
  initAuth,
  onAuthStateChange,
  signOutUser,
  type AuthUser,
} from './lib/auth';
import { createPassbookPdf } from './lib/passbookPdf';
import { configureReminders } from './lib/reminders';
import {
  AppTab,
  ChantMode,
  DbJapaSession,
  DbPunyaTransaction,
  DbProfile,
  DeityId,
  Gender,
  Language,
  Mantra,
  PassbookEntry,
  Preferences,
  PunyaTransaction,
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
  morningReminderEnabled: false,
  morningReminderTime: '07:00',
  eveningReminderEnabled: false,
  eveningReminderTime: '19:00',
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
  const pointsEarned = Number(row.points_earned ?? 0);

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
  const [countsByMode, setCountsByMode] = useState<Record<ChantMode, number>>({
    '108': 0,
    unlimited: 0,
  });
  const [syncedCountsByMode, setSyncedCountsByMode] = useState<Record<ChantMode, number>>({
    '108': 0,
    unlimited: 0,
  });
  const [pendingBatchIds, setPendingBatchIds] = useState<Record<ChantMode, string | null>>({
    '108': null,
    unlimited: null,
  });
  const [sessionStartTimes, setSessionStartTimes] = useState<Record<ChantMode, string | null>>({
    '108': null,
    unlimited: null,
  });
  const [pendingHydratedUserId, setPendingHydratedUserId] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState(() => toLocalDateKey(new Date()));
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [profile, setProfile] = useState<SadhakaProfile>(EMPTY_PROFILE);
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      const saved = localStorage.getItem('sadhana-japa-preferences-v1');
      return saved
        ? { ...DEFAULT_PREFERENCES, ...(JSON.parse(saved) as Partial<Preferences>) }
        : DEFAULT_PREFERENCES;
    } catch (error) {
      console.error('Could not load saved preferences:', error);
      return DEFAULT_PREFERENCES;
    }
  });
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [entries, setEntries] = useState<PassbookEntry[]>([]);
  const [pointTransactions, setPointTransactions] = useState<PunyaTransaction[]>([]);

  const [isMantraModalOpen, setIsMantraModalOpen] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);
  const countsByModeRef = useRef(countsByMode);
  countsByModeRef.current = countsByMode;
  const syncedCountsByModeRef = useRef(syncedCountsByMode);
  syncedCountsByModeRef.current = syncedCountsByMode;
  const pendingBatchIdsRef = useRef(pendingBatchIds);
  pendingBatchIdsRef.current = pendingBatchIds;
  const sessionStartTimesRef = useRef(sessionStartTimes);
  sessionStartTimesRef.current = sessionStartTimes;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const syncPromisesRef = useRef<Partial<Record<ChantMode, Promise<number>>>>({});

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

  useEffect(() => {
    try {
      localStorage.setItem('sadhana-japa-preferences-v1', JSON.stringify(preferences));
    } catch (error) {
      console.error('Could not persist preferences:', error);
    }
  }, [preferences]);

  useEffect(() => {
    void configureReminders(preferences, language).then(
      () => setReminderError(null),
      (error: unknown) => {
        setReminderError(error instanceof Error ? error.message : 'Could not schedule reminders.');
      }
    );
  }, [preferences, language]);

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

    const { sessions, transactions } = (await res.json()) as {
      sessions?: DbJapaSession[];
      transactions?: DbPunyaTransaction[];
    };
    const mapped = (sessions ?? []).map(mapDbSessionToPassbookEntry);
    setEntries(mapped);
    setPointTransactions((transactions ?? []).map((transaction) => ({
      id: transaction.id,
      transactionType: transaction.transaction_type,
      points: transaction.points,
      description: transaction.description,
      sessionId: transaction.session_id,
      createdAt: transaction.created_at,
    })));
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
      setPendingHydratedUserId(null);

      if (nextUser) {
        setProfile(EMPTY_PROFILE);
        setEntries([]);
        setPointTransactions([]);
        try {
          const saved = localStorage.getItem(`sadhana-japa-pending-v1:${nextUser.uid}`);
          if (saved) {
            const pending = JSON.parse(saved) as {
              countsByMode?: Partial<Record<ChantMode, number>>;
              syncedCountsByMode?: Partial<Record<ChantMode, number>>;
              pendingBatchIds?: Partial<Record<ChantMode, string | null>>;
              sessionStartTimes?: Partial<Record<ChantMode, string | null>>;
              selectedMantraId?: string;
              mode?: ChantMode;
              isSessionActive?: boolean;
              customMantras?: Mantra[];
            };
            const counts = {
              '108': Number.isFinite(pending.countsByMode?.['108']) ? Math.max(0, pending.countsByMode?.['108'] ?? 0) : 0,
              unlimited: Number.isFinite(pending.countsByMode?.unlimited) ? Math.max(0, pending.countsByMode?.unlimited ?? 0) : 0,
            };
            const restoredMantras = Array.isArray(pending.customMantras)
              ? pending.customMantras.filter((item) =>
                  item &&
                  typeof item.id === 'string' &&
                  typeof item.name?.en === 'string' &&
                  typeof item.name?.hi === 'string' &&
                  typeof item.devanagari === 'string'
                )
              : [];
            const syncedCounts = {
              '108': Number.isFinite(pending.syncedCountsByMode?.['108'])
                ? Math.min(counts['108'], Math.max(0, pending.syncedCountsByMode?.['108'] ?? 0))
                : 0,
              unlimited: Number.isFinite(pending.syncedCountsByMode?.unlimited)
                ? Math.min(counts.unlimited, Math.max(0, pending.syncedCountsByMode?.unlimited ?? 0))
                : 0,
            };
            setCountsByMode(counts);
            setSyncedCountsByMode(syncedCounts);
            setPendingBatchIds({
              '108': typeof pending.pendingBatchIds?.['108'] === 'string'
                ? pending.pendingBatchIds['108']
                : null,
              unlimited: typeof pending.pendingBatchIds?.unlimited === 'string'
                ? pending.pendingBatchIds.unlimited
                : null,
            });
            setSessionStartTimes({
              '108': pending.sessionStartTimes?.['108'] ?? null,
              unlimited: pending.sessionStartTimes?.unlimited ?? null,
            });
            setSelectedMantraId(
              typeof pending.selectedMantraId === 'string' ? pending.selectedMantraId : PRESET_MANTRAS[0].id
            );
            setMode(pending.mode === 'unlimited' ? 'unlimited' : '108');
            setCurrentCount(counts[pending.mode === 'unlimited' ? 'unlimited' : '108']);
            setCustomMantras(restoredMantras);
            setIsSessionActive(Boolean(pending.isSessionActive));
          } else {
            setSelectedMantraId(PRESET_MANTRAS[0].id);
            setCustomMantras([]);
            setMode('108');
            setCurrentCount(0);
            setCountsByMode({ '108': 0, unlimited: 0 });
            setSyncedCountsByMode({ '108': 0, unlimited: 0 });
            setPendingBatchIds({ '108': null, unlimited: null });
            setSessionStartTimes({ '108': null, unlimited: null });
            setIsSessionActive(false);
          }
        } catch (error) {
          console.error('Could not restore pending Japa counts:', error);
          setSelectedMantraId(PRESET_MANTRAS[0].id);
          setCustomMantras([]);
          setMode('108');
          setCurrentCount(0);
          setCountsByMode({ '108': 0, unlimited: 0 });
          setSyncedCountsByMode({ '108': 0, unlimited: 0 });
          setPendingBatchIds({ '108': null, unlimited: null });
          setSessionStartTimes({ '108': null, unlimited: null });
          setIsSessionActive(false);
        }
        void loadUserWorkspace(nextUser);
        setPendingHydratedUserId(nextUser.uid);
      } else {
        setProfile(EMPTY_PROFILE);
        setEntries([]);
        setPointTransactions([]);
        setCurrentCount(0);
        setCountsByMode({ '108': 0, unlimited: 0 });
        setSyncedCountsByMode({ '108': 0, unlimited: 0 });
        setPendingBatchIds({ '108': null, unlimited: null });
        setSessionStartTimes({ '108': null, unlimited: null });
        setIsSessionActive(false);
        setCustomMantras([]);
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

  useEffect(() => {
    if (!authUser || pendingHydratedUserId !== authUser.uid) return;
    try {
      localStorage.setItem(
        `sadhana-japa-pending-v1:${authUser.uid}`,
        JSON.stringify({
          countsByMode,
          syncedCountsByMode,
          pendingBatchIds,
          sessionStartTimes,
          selectedMantraId,
          mode,
          isSessionActive,
          customMantras,
        })
      );
    } catch (error) {
      console.error('Could not persist pending Japa counts:', error);
    }
  }, [
    authUser,
    pendingHydratedUserId,
    countsByMode,
    syncedCountsByMode,
    pendingBatchIds,
    sessionStartTimes,
    selectedMantraId,
    mode,
    isSessionActive,
    customMantras,
  ]);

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
  const unsyncedCountsByMode = {
    '108': Math.max(0, countsByMode['108'] - syncedCountsByMode['108']),
    unlimited: Math.max(0, countsByMode.unlimited - syncedCountsByMode.unlimited),
  };

  // Compute 30-day & daily activity map directly from public.japa_sessions
  const activeDayMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of entries) {
      const key = toLocalDateKey(entry.endTime);
      map[key] = (map[key] ?? 0) + entry.chants;
    }
    map[todayKey] = (map[todayKey] ?? 0) + unsyncedCountsByMode['108'] + unsyncedCountsByMode.unlimited;
    return map;
  }, [entries, unsyncedCountsByMode['108'], unsyncedCountsByMode.unlimited, todayKey]);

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

  const recordJapaSession = useCallback(async (params: {
    sessionId?: string;
    mantraName: string;
    sessionMode: ChantMode;
    chantsCount: number;
    malasCompleted: number;
    startedAt: string;
    endedAt: string;
  }): Promise<number> => {
    if (!authUser) {
      throw new Error('Sign in before saving a Japa session.');
    }

    const dbMode = params.sessionMode === '108' ? 'mala_108' : 'unlimited';

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
    let res: Response;
    try {
      res = await authFetch('/api/sessions', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          session_id: params.sessionId,
          mantra_name: params.mantraName,
          mode: dbMode,
          chants_count: params.chantsCount,
          malas_completed: params.malasCompleted,
          started_at: params.startedAt,
          ended_at: params.endedAt,
        }),
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error('Japa sync timed out. Your chants are kept on this device and will retry.');
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error ?? 'Failed to save Japa session.');
    }

    const data = (await res.json()) as {
      session?: DbJapaSession;
      profile?: DbProfile;
    };

    if (!data.session) {
      throw new Error('The saved Japa session was not returned by the server.');
    }

    if (data.profile) {
      setProfile(mapDbProfileToSadhakaProfile(data.profile, authUser));
    }
    if (data.session) {
      const session = mapDbSessionToPassbookEntry(data.session);
      setEntries((prev) => prev.some((entry) => entry.id === session.id) ? prev : [session, ...prev]);
      if (session.pointsEarned > 0) {
        setPointTransactions((prev) => prev.some((transaction) => transaction.sessionId === session.id)
          ? prev
          : [{
            id: session.id,
            transactionType: 'credit',
            points: session.pointsEarned,
            description: session.mode === '108' ? 'Mala Japa' : 'Nirantar Japa',
            sessionId: session.id,
            createdAt: session.endTime,
          }, ...prev]);
      }
    }
    return Number(data.session.chants_count);
  }, [authUser]);

  const [isSavingSession, setIsSavingSession] = useState(false);
  const isSavingSessionRef = useRef(isSavingSession);
  isSavingSessionRef.current = isSavingSession;

  const updateModeCount = (pendingMode: ChantMode, value: number) => {
    const updated = { ...countsByModeRef.current, [pendingMode]: value };
    countsByModeRef.current = updated;
    setCountsByMode(updated);
  };

  const updateSyncedCount = (pendingMode: ChantMode, value: number) => {
    const updated = { ...syncedCountsByModeRef.current, [pendingMode]: value };
    syncedCountsByModeRef.current = updated;
    setSyncedCountsByMode(updated);
  };

  const updateBatchId = (pendingMode: ChantMode, value: string | null) => {
    const updated = { ...pendingBatchIdsRef.current, [pendingMode]: value };
    pendingBatchIdsRef.current = updated;
    setPendingBatchIds(updated);
    return updated;
  };

  const updateSessionStartTime = (pendingMode: ChantMode, value: string | null) => {
    const updated = { ...sessionStartTimesRef.current, [pendingMode]: value };
    sessionStartTimesRef.current = updated;
    setSessionStartTimes(updated);
  };

  const persistPendingBatchId = (updatedBatchIds: Record<ChantMode, string | null>) => {
    if (!authUser) return;
    try {
      localStorage.setItem(
        `sadhana-japa-pending-v1:${authUser.uid}`,
        JSON.stringify({
          countsByMode: countsByModeRef.current,
          syncedCountsByMode: syncedCountsByModeRef.current,
          pendingBatchIds: updatedBatchIds,
          sessionStartTimes: sessionStartTimesRef.current,
          selectedMantraId,
          mode,
          isSessionActive,
          customMantras,
        })
      );
    } catch (error) {
      console.error('Could not persist the autosave retry ID:', error);
    }
  };

  const syncPendingMode = async (pendingMode: ChantMode, endedAtOverride?: string): Promise<void> => {
    while (true) {
      const currentRequest = syncPromisesRef.current[pendingMode];
      if (currentRequest) {
        await currentRequest;
        continue;
      }

      const totalCount = countsByModeRef.current[pendingMode];
      const syncedCount = syncedCountsByModeRef.current[pendingMode];
      const delta = Math.min(totalCount - syncedCount, 10_800);
      if (delta <= 0) return;

      let sessionId = pendingBatchIdsRef.current[pendingMode];
      if (!sessionId) {
        if (!globalThis.crypto?.randomUUID) {
          throw new Error('Secure session IDs are unavailable; Japa autosave could not start.');
        }
        sessionId = globalThis.crypto.randomUUID();
        const updatedBatchIds = updateBatchId(pendingMode, sessionId);
        persistPendingBatchId(updatedBatchIds);
      }

      const endedAt = endedAtOverride ?? new Date().toISOString();
      const request = recordJapaSession({
        sessionId,
        mantraName: selectedMantra.name.en,
        sessionMode: pendingMode,
        chantsCount: delta,
        malasCompleted: pendingMode === '108'
          ? Math.floor(totalCount / 108) - Math.floor(syncedCount / 108)
          : 0,
        startedAt: sessionStartTimesRef.current[pendingMode] ?? endedAt,
        endedAt,
      });
      syncPromisesRef.current[pendingMode] = request;

      try {
        const savedCount = await request;
        const nextSyncedCount = syncedCountsByModeRef.current[pendingMode] + savedCount;
        updateSyncedCount(pendingMode, nextSyncedCount);
        updateBatchId(pendingMode, null);
        setCelebrationMessage(null);

        if (pendingMode === '108' && countsByModeRef.current['108'] >= 108 && nextSyncedCount >= 108) {
          const remainingCount = countsByModeRef.current['108'] % 108;
          updateModeCount('108', remainingCount);
          updateSyncedCount('108', remainingCount);
          updateSessionStartTime('108', null);
          setCurrentCount((current) => modeRef.current === '108' ? remainingCount : current);
          setIsSavingSession(false);
          setCelebrationMessage(t.malaCompletedToast);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Japa autosave failed. Your count is kept on this device.';
        setCelebrationMessage(message);
        if (pendingMode === '108' && countsByModeRef.current['108'] >= 108) {
          setIsSavingSession(false);
          setCelebrationMessage(message);
        }
        throw error;
      } finally {
        if (syncPromisesRef.current[pendingMode] === request) {
          syncPromisesRef.current[pendingMode] = undefined;
        }
      }
    }
  };

  const syncPendingModeRef = useRef(syncPendingMode);
  syncPendingModeRef.current = syncPendingMode;

  const flushPendingSessions = async (endedAt: string) => {
    await syncPendingMode('108', endedAt);
    await syncPendingMode('unlimited', endedAt);
  };

  const flushPendingSessionsRef = useRef(flushPendingSessions);
  flushPendingSessionsRef.current = flushPendingSessions;
  const rolloverInProgress = useRef(false);

  useEffect(() => {
    const syncOnResume = () => {
      if (document.visibilityState === 'hidden') return;
      void syncPendingModeRef.current('108').catch((error: unknown) => {
        setCelebrationMessage(
          error instanceof Error ? error.message : 'Japa sync is pending. Your chants remain saved on this device.'
        );
      });
      void syncPendingModeRef.current('unlimited').catch((error: unknown) => {
        setCelebrationMessage(
          error instanceof Error ? error.message : 'Japa sync is pending. Your chants remain saved on this device.'
        );
      });
    };

    document.addEventListener('visibilitychange', syncOnResume);
    const appStateListener = Capacitor.isNativePlatform()
      ? CapacitorApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) syncOnResume();
        })
      : null;

    return () => {
      document.removeEventListener('visibilitychange', syncOnResume);
      if (appStateListener) {
        void appStateListener.then((listener) => listener.remove());
      }
    };
  }, []);

  useEffect(() => {
    if (!authUser || !isSessionActive) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await syncPendingModeRef.current('108');
          await syncPendingModeRef.current('unlimited');
        } catch {
          // Keep the unsynced count and retry on the next timer or app activity.
        }
      })();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [authUser, isSessionActive, countsByMode, syncedCountsByMode]);

  useEffect(() => {
    if (!authUser || !isSessionActive) return;
    const timer = window.setInterval(() => {
      void syncPendingModeRef.current('108').catch(() => undefined);
      void syncPendingModeRef.current('unlimited').catch(() => undefined);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [authUser, isSessionActive]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextDayKey = toLocalDateKey(new Date());
      if (
        nextDayKey === todayKey ||
        !authUser ||
        isSavingSessionRef.current ||
        rolloverInProgress.current
      ) return;

      const previousDayEnd = new Date(`${todayKey}T12:00:00`);
      previousDayEnd.setHours(23, 59, 59, 999);
      const endedAt = previousDayEnd.toISOString();

      rolloverInProgress.current = true;
      void (async () => {
        setIsSavingSession(true);
        try {
          await flushPendingSessionsRef.current(endedAt);
          setTodayKey(nextDayKey);
        } catch (error) {
          setCelebrationMessage(
            error instanceof Error ? error.message : 'Could not save your previous day Japa.'
          );
        } finally {
          rolloverInProgress.current = false;
          setIsSavingSession(false);
        }
      })();
    }, 15_000);

    return () => window.clearInterval(timer);
  }, [authUser, todayKey]);

  const handleStartJapa = async (mantra: Mantra, nextMode: ChantMode) => {
    const changingMantra = mantra.id !== selectedMantra.id;
    const changingMode = nextMode !== mode;
    if (changingMantra || changingMode) {
      const nowIso = new Date().toISOString();
      try {
        await flushPendingSessions(nowIso);
      } catch (error) {
        setCelebrationMessage(
          error instanceof Error ? error.message : 'Could not sync your current Japa before changing mantra.'
        );
        return;
      }
      updateModeCount('108', 0);
      updateModeCount('unlimited', 0);
      updateSyncedCount('108', 0);
      updateSyncedCount('unlimited', 0);
      updateBatchId('108', null);
      updateBatchId('unlimited', null);
      updateSessionStartTime('108', null);
      updateSessionStartTime('unlimited', null);
    }

    setSelectedMantraId(mantra.id);
    setMode(nextMode);
    modeRef.current = nextMode;
    setCurrentCount(changingMantra ? 0 : countsByMode[nextMode]);
    setIsSessionActive(true);
  };

  const handleChantTap = () => {
    if (!isSessionActive) {
      setIsMantraModalOpen(true);
      return;
    }
    if (isSavingSession) return;
    const nowIso = new Date().toISOString();

    const isUnlimited = mode === 'unlimited';
    const nextCountRaw = currentCount + 1;
    const hit108Mala =
      !isUnlimited && Math.floor(nextCountRaw / 108) > Math.floor(currentCount / 108);
    const startTime = sessionStartTimes[mode] ?? nowIso;

    if (hit108Mala) {
      if (preferences.soundEnabled) {
        sacredAudio.playMalaBell();
      }
    }

    if (preferences.soundEnabled) {
      sacredAudio.playBeadClick();
    }

    setCurrentCount(nextCountRaw);
    updateModeCount(mode, nextCountRaw);
    if (!sessionStartTimes[mode]) {
      updateSessionStartTime(mode, startTime);
    }
  };

  const handleSaveResetSession = async () => {
    if (currentCount <= 0 || isSavingSession) return;

    const nowIso = new Date().toISOString();
    const savedChants = currentCount;
    setIsSavingSession(true);
    try {
      await flushPendingSessions(nowIso);
      if (preferences.soundEnabled && savedChants > 0) sacredAudio.playMalaBell();
      setCurrentCount(0);
      updateModeCount(mode, 0);
      updateSyncedCount(mode, 0);
      updateBatchId(mode, null);
      updateSessionStartTime(mode, null);
      setIsSessionActive(false);
      setCelebrationMessage(t.sessionResetToast);
    } catch (error) {
      setCelebrationMessage(
        error instanceof Error ? error.message : 'Could not sync this session. Your count is kept on this device.'
      );
    } finally {
      setIsSavingSession(false);
    }
  };

  const handleAddCustomMantra = (name: string, devanagari: string): Mantra => {
    const newMantra: Mantra = {
      id: `custom-${Date.now()}`,
      name: { en: name, hi: name },
      devanagari,
      deity: { en: 'Personal Sankalpa', hi: 'व्यक्तिगत संकल्प' },
      meaning: { en: 'Personal devotional mantra', hi: 'व्यक्तिगत साधना मंत्र' },
      isCustom: true,
    };

    setCustomMantras((prev) => [...prev, newMantra]);
    return newMantra;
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

  const handleUpdatePreferences = async (patch: Partial<Preferences>) => {
    const updated = { ...preferences, ...patch };
    const reminderChange = [
      'morningReminderEnabled',
      'morningReminderTime',
      'eveningReminderEnabled',
      'eveningReminderTime',
    ].some((key) => key in patch);

    if (reminderChange) {
      try {
        await configureReminders(updated, language, true);
        setReminderError(null);
      } catch (error) {
        setReminderError(error instanceof Error ? error.message : 'Could not schedule reminders.');
        return;
      }
    }
    setPreferences(updated);
  };

  const handleSignOut = async () => {
    sacredAudio.stopDrone();
    await signOutUser();
  };

  const handleDeleteAccount = async () => {
    setIsSavingSession(true);
    try {
      await flushPendingSessions(new Date().toISOString());
      const res = await authFetch('/api/account', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete' }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? 'Failed to delete account.');
      }
      sacredAudio.stopDrone();
      await signOutUser();
    } finally {
      setIsSavingSession(false);
    }
  };

  const handleExportPassbook = async () => {
    setIsSavingSession(true);
    try {
      await flushPendingSessions(new Date().toISOString());
      const res = await authFetch('/api/account');
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? 'Could not download the passbook.');
      }
      const report = (await res.json()) as {
        sessions: Array<{
          mantra_name: string;
          mode: 'mala_108' | 'unlimited';
          chants_count: number;
          malas_completed: number;
          points_earned: number;
          ended_at: string;
        }>;
        user: { sadhaka_id?: string | null };
      };
      const pdf = createPassbookPdf({
        name: profile.name,
        sadhakaId: profile.sadhakaId || report.user.sadhaka_id || '',
        totalChants: report.sessions.reduce((sum, session) => sum + session.chants_count, 0),
        totalMalas: report.sessions.reduce((sum, session) => sum + session.malas_completed, 0),
        punyaBalance: profile.punyaPoints,
        sessions: report.sessions.map((session) => ({
          mantra: session.mantra_name,
          mode: session.mode === 'mala_108' ? '108 Mala' : 'Nirantar',
          chants: session.chants_count,
          malas: session.malas_completed,
          points: session.points_earned,
          endedAt: session.ended_at,
        })),
      });
      const safeId = (profile.sadhakaId || 'sadhaka').replace(/[^\w-]+/g, '-');
      const fileName = `sadhana-japa-passbook-${safeId}.pdf`;

      if (Capacitor.isNativePlatform()) {
        const base64 = pdf.output('datauristring').split(',')[1];
        if (!base64) throw new Error('Could not prepare the passbook PDF.');
        const file = await Filesystem.writeFile({
          path: fileName,
          data: base64,
          directory: Directory.Cache,
        });
        await Share.share({
          title: t.exportPassbook,
          text: `Naam Japa Passbook for ${profile.sadhakaId}`,
          files: [file.uri],
          dialogTitle: t.exportPassbook,
        });
      } else {
        pdf.save(fileName);
      }
    } finally {
      setIsSavingSession(false);
    }
  };

  // Metrics for Sadhana Profile computed from japa_sessions
  const todayMalaChants =
    entries.filter((entry) => entry.mode === '108' && toLocalDateKey(entry.endTime) === todayKey)
      .reduce((sum, entry) => sum + entry.chants, 0) + unsyncedCountsByMode['108'];
  const todayNirantarChants =
    entries.filter((entry) => entry.mode === 'unlimited' && toLocalDateKey(entry.endTime) === todayKey)
      .reduce((sum, entry) => sum + entry.chants, 0) + unsyncedCountsByMode.unlimited;
  const todayChants = todayMalaChants + todayNirantarChants;
  const totalMalas = entries.reduce((sum, e) => sum + e.malas, 0);
  const lifetimeChants = entries.reduce((sum, e) => sum + e.chants, 0);
  const passbookEntries = useMemo(() => {
    const now = new Date().toISOString();
    const pending = (['108', 'unlimited'] as const)
      .filter((pendingMode) => unsyncedCountsByMode[pendingMode] > 0)
      .map((pendingMode) => ({
        id: `pending-${pendingMode}`,
        mantraId: selectedMantra.id,
        mantraName: selectedMantra.name,
        mode: pendingMode,
        chants: unsyncedCountsByMode[pendingMode],
        malas: 0,
        pointsEarned: 0,
        startTime: sessionStartTimes[pendingMode] ?? now,
        endTime: now,
      }));
    return [...pending, ...entries];
  }, [entries, unsyncedCountsByMode['108'], unsyncedCountsByMode.unlimited, selectedMantra, sessionStartTimes]);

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
    <div className="min-h-dvh max-w-full min-w-0 overflow-x-clip bg-[#F9F6F0] dark:bg-[#12100E] text-[#2A211B] dark:text-[#f5ece3] flex flex-col transition-colors duration-200">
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
      <main className="min-w-0 max-w-full flex-1 pb-24 md:pb-10">
        {activeTab === 'counter' && (
          <MalaCounter
            language={language}
            onToggleLanguage={() => handleLanguageChange(language === 'en' ? 'hi' : 'en')}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            profile={profile}
            selectedMantra={selectedMantra}
            mode={mode}
            onChangeMode={() => setIsMantraModalOpen(true)}
            currentCount={currentCount}
            todayMalaCount={todayMalaChants}
            todayNirantarCount={todayNirantarChants}
            isSessionActive={isSessionActive}
            isSavingSession={isSavingSession}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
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
            sessions={passbookEntries}
            transactions={pointTransactions}
            totalPunyaPoints={profile.punyaPoints}
          />
        )}

        {activeTab === 'profile' && (
          <SadhanaProfile
            language={language}
            onChangeLanguage={handleLanguageChange}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            profile={profile}
            preferences={preferences}
            reminderError={reminderError}
            onUpdatePreferences={handleUpdatePreferences}
            onChangeDeity={handleDeityChange}
            entries={entries}
            activeDayMap={activeDayMap}
            todayChants={todayChants}
            totalMalas={totalMalas}
            lifetimeChants={lifetimeChants}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
            onExportPassbook={handleExportPassbook}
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
        selectedMode={mode}
        preferences={preferences}
        onStartSession={handleStartJapa}
        onAddCustomMantra={handleAddCustomMantra}
        onUpdatePreferences={handleUpdatePreferences}
        onClose={() => setIsMantraModalOpen(false)}
      />
    </div>
  );
}
