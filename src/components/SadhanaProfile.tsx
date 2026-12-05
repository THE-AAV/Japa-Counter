import { useMemo, useState } from 'react';
import { DEITY_OPTIONS, TRANSLATIONS } from '../data/translations';
import { DeityId, Language, PassbookEntry, Preferences, SadhakaProfile, ThemeMode } from '../types/mala';
import { DeityAvatar } from './DeityAvatar';

interface SadhanaProfileProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: SadhakaProfile;
  preferences: Preferences;
  reminderError: string | null;
  onUpdatePreferences: (patch: Partial<Preferences>) => void;
  onChangeDeity: (deityId: DeityId) => void;
  entries: PassbookEntry[];
  activeDayMap: Record<string, number>;
  todayChants: number;
  totalMalas: number;
  lifetimeChants: number;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
  onRestorePassbook: (file: File) => Promise<void>;
  onExportPassbook: () => Promise<void>;
}

export function SadhanaProfile({
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  profile,
  preferences,
  reminderError,
  onUpdatePreferences,
  onChangeDeity,
  activeDayMap,
  todayChants,
  totalMalas,
  lifetimeChants,
  onSignOut,
  onDeleteAccount,
  onRestorePassbook,
  onExportPassbook,
}: SadhanaProfileProps) {
  const t = TRANSLATIONS[language];
  const [copiedId, setCopiedId] = useState(false);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleDeleteClick = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDeleteAccount();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete account.');
      setDeleting(false);
    }
  };

  const handleRestoreReport = async (file?: File) => {
    if (!file) return;
    setReportError(null);
    setReportMessage(null);
    setRestoring(true);
    try {
      await onRestorePassbook(file);
      setReportMessage(t.restorePassbookSuccess);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : t.restorePassbookError);
    } finally {
      setRestoring(false);
    }
  };

  const handleExportReport = async () => {
    setReportError(null);
    setReportMessage(null);
    try {
      await onExportPassbook();
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Could not download the passbook.');
    }
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.sadhakaId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Current week Mon–Sun tracker
  const toLocalDateKey = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const weekDays = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const result: { label: string; key: string; count: number; isToday: boolean }[] = [];
    const todayKey = toLocalDateKey(now);

    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + mondayOffset + i);
      const key = toLocalDateKey(d);
      result.push({
        label: t.dayNames[i],
        key,
        count: activeDayMap[key] ?? 0,
        isToday: key === todayKey,
      });
    }
    return result;
  }, [activeDayMap, t.dayNames]);

  // 30-day saffron/gold activity heatmap
  const heatmapDays = useMemo(() => {
    const now = new Date();
    const days: { key: string; count: number; label: string }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = toLocalDateKey(d);
      days.push({
        key,
        count: activeDayMap[key] ?? 0,
        label: d.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', {
          month: 'short',
          day: 'numeric',
        }),
      });
    }
    return days;
  }, [activeDayMap, language]);

  const getHeatClass = (count: number) => {
    if (count <= 0) return 'bg-[#EFE8DC] dark:bg-[#1f1b17] border-[#E2D6C3] dark:border-[#28231d]';
    if (count < 54) return 'bg-[#F5C59A] dark:bg-[#5E2C0C] border-[#E8A972] dark:border-[#7A390F]';
    if (count < 108) return 'bg-[#E88C43] dark:bg-[#8E410E] border-[#D17630] dark:border-[#B8530F]';
    if (count < 324) return 'bg-[#D66A1F] dark:bg-[#B8530F] border-[#B8530F] dark:border-[#e87a35]';
    return 'bg-[#B8530F] dark:bg-[#f4be64] border-[#9E450A] dark:border-[#ffd285]';
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 space-y-6">
      {/* Identity Card with Click-to-Copy Sadhaka ID */}
      <div className="bg-white dark:bg-[#181512] rounded-2xl p-5 sm:p-6 border border-[#E4D9C8] dark:border-[#28231d] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <DeityAvatar deityId={profile.deityId} sizeClass="w-16 h-16" />
          <div>
            <h2 className="text-xl sm:text-2xl font-serif-sacred font-semibold text-[#2A211B] dark:text-[#f5ece3]">
              {profile.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A4A3E] dark:text-[#baa899] mt-0.5">
              {profile.gender ? `${t.genderDisplay[profile.gender]} · ` : ''}
              {profile.contact}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyId}
          className="flex items-center justify-between sm:justify-center gap-3 px-4 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#E4D9C8] dark:border-[#382f27] hover:border-[#B8530F] dark:hover:border-[#ff9b57] transition-colors min-h-[44px]"
        >
          <div className="text-left">
            <span className="block text-[10px] uppercase tracking-wider text-[#7D6B5D] dark:text-[#baa899]">
              {t.sadhakaIdLabel}
            </span>
            <span className="text-sm font-mono font-semibold text-[#B8530F] dark:text-[#f4be64] tabular-nums">
              {profile.sadhakaId}
            </span>
          </div>
          <span className="material-symbols-outlined text-[18px] text-[#5A4A3E] dark:text-[#baa899]">
            {copiedId ? 'check' : 'content_copy'}
          </span>
          {copiedId && (
            <span className="text-xs font-medium text-[#B8530F] dark:text-[#ff9b57]">{t.copied}</span>
          )}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#181512] rounded-xl p-4 border border-[#E4D9C8] dark:border-[#28231d]">
          <p className="text-xs text-[#5A4A3E] dark:text-[#baa899]">{t.todaysChants}</p>
          <p className="text-2xl sm:text-3xl font-light text-[#2A211B] dark:text-[#f5ece3] tabular-nums mt-1">
            {todayChants.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-[#181512] rounded-xl p-4 border border-[#E4D9C8] dark:border-[#28231d]">
          <p className="text-xs text-[#5A4A3E] dark:text-[#baa899]">{t.totalMalas}</p>
          <p className="text-2xl sm:text-3xl font-light text-[#B8530F] dark:text-[#ff9b57] tabular-nums mt-1">
            {totalMalas.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-[#181512] rounded-xl p-4 border border-[#E4D9C8] dark:border-[#28231d]">
          <p className="text-xs text-[#5A4A3E] dark:text-[#baa899]">{t.lifetimeChants}</p>
          <p className="text-2xl sm:text-3xl font-light text-[#9E6B13] dark:text-[#f4be64] tabular-nums mt-1">
            {lifetimeChants.toLocaleString()}
          </p>
        </div>
      </div>

      {/* 7-Day Streak Tracker & 30-Day Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-[#181512] rounded-2xl p-5 border border-[#E4D9C8] dark:border-[#28231d] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-[#2A211B] dark:text-[#f5ece3]">
              {t.dailyStreakTitle}
            </h3>
            <div className="flex items-center gap-1 text-sm font-semibold text-[#B8530F] dark:text-[#ff9b57] tabular-nums">
              <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                local_fire_department
              </span>
              <span>
                {profile.streakDays} {t.days}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 pt-2">
            {weekDays.map((day) => {
              const active = day.count > 0;
              return (
                <div key={day.key} className="flex flex-col items-center gap-2">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#B8530F] border-[#B8530F] text-[#FFF8F0]'
                        : day.isToday
                        ? 'bg-[#FAF7F2] dark:bg-[#1f1b17] border-[#B8530F] dark:border-[#ff9b57] text-[#2A211B] dark:text-[#f5ece3]'
                        : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#28231d] text-[#7D6B5D] dark:text-[#baa899]'
                    }`}
                  >
                    {active ? (
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    ) : (
                      day.label
                    )}
                  </div>
                  <span className="text-[11px] text-[#5A4A3E] dark:text-[#baa899]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#181512] rounded-2xl p-5 border border-[#E4D9C8] dark:border-[#28231d] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-medium text-[#2A211B] dark:text-[#f5ece3]">
                {t.heatmapTitle}
              </h3>
              <p className="text-xs text-[#5A4A3E] dark:text-[#baa899] mt-0.5">{t.heatmapSubtitle}</p>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#5A4A3E] dark:text-[#baa899]">
              <span>{t.less}</span>
              <span className="w-3 h-3 rounded-sm bg-[#EFE8DC] dark:bg-[#1f1b17] border border-[#E2D6C3] dark:border-[#28231d]" />
              <span className="w-3 h-3 rounded-sm bg-[#F5C59A] dark:bg-[#5E2C0C]" />
              <span className="w-3 h-3 rounded-sm bg-[#D66A1F] dark:bg-[#B8530F]" />
              <span className="w-3 h-3 rounded-sm bg-[#B8530F] dark:bg-[#f4be64]" />
              <span>{t.more}</span>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
            {heatmapDays.map((day) => (
              <div
                key={day.key}
                title={`${day.label}: ${day.count} ${t.chantsUnit}`}
                className={`aspect-square rounded-md border transition-colors ${getHeatClass(day.count)}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Deity Avatar Switcher & Appearance / Language */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#181512] rounded-2xl p-5 border border-[#E4D9C8] dark:border-[#28231d] space-y-3">
          <h3 className="text-base font-medium text-[#2A211B] dark:text-[#f5ece3]">
            {t.changeDeityTitle}
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {DEITY_OPTIONS.map((deity) => {
              const selected = deity.id === profile.deityId;
              return (
                <button
                  key={deity.id}
                  type="button"
                  onClick={() => onChangeDeity(deity.id)}
                  aria-pressed={selected}
                  aria-label={`${deity.name[language]}${selected ? ', selected' : ''}`}
                  className={`relative p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all min-h-[82px] ${
                    selected
                      ? 'bg-[#F5EDE0] dark:bg-[#1f1b17] border-[#B8530F] dark:border-[#ff9b57] ring-2 ring-[#B8530F]/30 dark:ring-[#ff9b57]/30'
                      : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#28231d]'
                  }`}
                >
                  <DeityAvatar
                    deityId={deity.id}
                    sizeClass="w-12 h-12"
                    className="border-2 border-[#ead7b7] dark:border-[#f4be64]/50"
                  />
                  <span className="text-xs font-medium text-[#2A211B] dark:text-[#f5ece3]">
                    {deity.name[language]}
                  </span>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#B8530F] dark:bg-[#f4be64] text-white dark:text-[#211b18] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">check</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#181512] rounded-2xl p-5 border border-[#E4D9C8] dark:border-[#28231d] space-y-4">
          <h3 className="text-base font-medium text-[#2A211B] dark:text-[#f5ece3]">
            {t.appearanceLanguage}
          </h3>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#5A4A3E] dark:text-[#baa899]">{t.themeLabel}</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#E4D9C8] dark:border-[#382f27] text-xs font-medium text-[#2A211B] dark:text-[#f5ece3] flex items-center gap-2 min-h-[40px]"
            >
              <span className="material-symbols-outlined text-[16px]">
                {theme === 'dark' ? 'dark_mode' : 'light_mode'}
              </span>
              <span>{theme === 'dark' ? t.themeDark : t.themeLight}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[#5A4A3E] dark:text-[#baa899]">{t.languageLabel}</span>
            <div className="flex items-center bg-[#EFE8DC] dark:bg-[#12100d] p-1 rounded-xl border border-[#E2D6C3] dark:border-[#382f27]">
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                  language === 'en'
                    ? 'bg-[#B8530F] text-[#FFF8F0]'
                    : 'text-[#5A4A3E] dark:text-[#baa899]'
                }`}
              >
                {t.english}
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('hi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                  language === 'hi'
                    ? 'bg-[#B8530F] text-[#FFF8F0]'
                    : 'text-[#5A4A3E] dark:text-[#baa899]'
                }`}
              >
                {t.hindi}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFE8DC] dark:border-[#28231d] space-y-3">
            <h4 className="text-sm font-medium text-[#2A211B] dark:text-[#f5ece3]">
              {t.morningEveningReminders}
            </h4>
            {([
              {
                key: 'morningReminderEnabled' as const,
                timeKey: 'morningReminderTime' as const,
                label: t.morningReminder,
              },
              {
                key: 'eveningReminderEnabled' as const,
                timeKey: 'eveningReminderTime' as const,
                label: t.eveningReminder,
              },
            ]).map((reminder) => (
              <div key={reminder.key} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-[#2A211B] dark:text-[#f5ece3]">{reminder.label}</p>
                  {preferences[reminder.key] && (
                    <label className="mt-1 flex items-center gap-2 text-xs text-[#5A4A3E] dark:text-[#baa899]">
                      {t.reminderTime}
                      <input
                        type="time"
                        value={preferences[reminder.timeKey]}
                        onChange={(event) =>
                          onUpdatePreferences({ [reminder.timeKey]: event.target.value })
                        }
                        className="rounded-lg border border-[#E4D9C8] dark:border-[#382f27] bg-[#FAF7F2] dark:bg-[#12100d] px-2 py-1 text-[#2A211B] dark:text-[#f5ece3]"
                      />
                    </label>
                  )}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences[reminder.key]}
                  aria-label={reminder.label}
                  onClick={() =>
                    onUpdatePreferences({ [reminder.key]: !preferences[reminder.key] })
                  }
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                    preferences[reminder.key] ? 'bg-[#B8530F]' : 'bg-[#D8CBB8] dark:bg-[#28231d]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#FFF8F0] transition-transform ${
                      preferences[reminder.key] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
            <p className="text-xs text-[#7D6B5D] dark:text-[#baa899]">{t.webReminderNote}</p>
            {reminderError && (
              <p role="alert" className="text-xs text-[#B83B1F] dark:text-[#ff9b57]">
                {reminderError}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#EFE8DC] dark:border-[#28231d] space-y-2.5">
            <h4 className="text-sm font-medium text-[#2A211B] dark:text-[#f5ece3]">{t.naamJapaPassbookTab}</h4>
            <button
              type="button"
              onClick={() => void handleExportReport()}
              className="w-full min-h-[42px] rounded-xl border border-[#E4D9C8] dark:border-[#382f27] bg-[#FAF7F2] dark:bg-[#12100d] px-3 text-xs font-medium text-[#5A4A3E] dark:text-[#baa899]"
            >
              {t.exportPassbook}
            </button>
            <label className="block text-xs text-[#5A4A3E] dark:text-[#baa899]">
              <span className="block mb-1.5 font-medium text-[#2A211B] dark:text-[#f5ece3]">
                {t.restorePassbook}
              </span>
              <input
                type="file"
                accept="application/json,.json"
                disabled={restoring}
                onChange={(event) => {
                  void handleRestoreReport(event.target.files?.[0]);
                  event.target.value = '';
                }}
                className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#EFE8DC] dark:file:bg-[#1f1b17] file:px-3 file:py-2 file:text-xs file:font-medium file:text-[#5A4A3E] dark:file:text-[#f5ece3]"
              />
              <span className="block mt-1.5">{t.restorePassbookHelp}</span>
            </label>
            {reportMessage && <p role="status" className="text-xs text-green-700 dark:text-green-400">{reportMessage}</p>}
            {reportError && <p role="alert" className="text-xs text-[#B83B1F] dark:text-[#ff9b57]">{reportError}</p>}
          </div>

          <div className="pt-2 border-t border-[#EFE8DC] dark:border-[#28231d] space-y-2.5">
            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E4D9C8] dark:border-[#382f27] bg-[#FAF7F2] dark:bg-[#12100d] hover:bg-[#F5EDE0] dark:hover:bg-[#1f1b17] text-xs font-medium text-[#B83B1F] dark:text-[#ff9b57] flex items-center justify-center gap-2 min-h-[44px]"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span>{t.signOut}</span>
            </button>

            {deleteStep === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setDeleteStep(1);
                  setDeleteError(null);
                }}
                className="w-full py-2 px-4 rounded-xl text-xs font-medium text-[#7D6B5D] dark:text-[#baa899] hover:text-[#B83B1F] dark:hover:text-[#ff9b57] flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                <span>{t.deleteAccount}</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#B83B1F]/40 dark:border-[#ff9b57]/40 space-y-2.5">
                {deleteStep === 1 && (
                  <p className="text-sm font-medium text-[#9E6B13] dark:text-[#f4be64]">
                    {t.deleteAccountThanks}
                  </p>
                )}
                <p className="text-xs text-[#2A211B] dark:text-[#f5ece3] leading-relaxed">
                  {deleteStep === 1 ? t.deleteAccountConfirm : t.deleteAccountFinalConfirm}
                </p>
                {deleteError && (
                  <p role="alert" className="text-xs text-[#B83B1F] dark:text-[#ff9b57]">
                    {deleteError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      setDeleteStep(deleteStep === 1 ? 0 : 1);
                      setDeleteError(null);
                    }}
                    className="py-2 px-3 rounded-lg border border-[#E4D9C8] dark:border-[#382f27] text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] min-h-[38px]"
                  >
                    {deleteStep === 1 ? t.cancel : t.back}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      if (deleteStep === 1) setDeleteStep(2);
                      else void handleDeleteClick();
                    }}
                    className="py-2 px-3 rounded-lg bg-[#B83B1F] hover:bg-[#9E2F16] text-[#FFF8F0] text-xs font-semibold min-h-[38px] disabled:opacity-60"
                  >
                    {deleting
                      ? t.deletingAccount
                      : deleteStep === 1
                      ? t.continue
                      : t.confirmDeleteButton}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
