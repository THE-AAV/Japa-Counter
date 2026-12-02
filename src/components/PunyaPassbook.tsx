import { useMemo } from 'react';
import { TRANSLATIONS } from '../data/translations';
import { Language, PassbookEntry, SadhakaProfile } from '../types/mala';

interface PunyaPassbookProps {
  language: Language;
  profile: SadhakaProfile;
  entries: PassbookEntry[];
}

function toLocalDateKey(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function PunyaPassbook({ language, profile, entries }: PunyaPassbookProps) {
  const t = TRANSLATIONS[language];

  const groupedEntries = useMemo(() => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = toLocalDateKey(yesterday);

    const sortedEntries = [...entries].sort(
      (a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime()
    );

    const groups: { key: string; label: string; items: PassbookEntry[]; totalPoints: number }[] = [];

    sortedEntries.forEach((entry) => {
      const key = toLocalDateKey(entry.endTime);
      let label: string;
      if (key === todayKey) {
        label = t.today;
      } else if (key === yesterdayKey) {
        label = t.yesterday;
      } else {
        label = new Date(entry.endTime).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }

      let group = groups.find((g) => g.key === key);
      if (!group) {
        group = { key, label, items: [], totalPoints: 0 };
        groups.push(group);
      }
      group.items.push(entry);
      group.totalPoints += entry.pointsEarned;
    });

    return groups;
  }, [entries, language, t.today, t.yesterday]);

  const formatTimeRange = (startIso: string, endIso: string) => {
    const locale = language === 'hi' ? 'hi-IN' : 'en-US';
    const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
    const startStr = new Date(startIso).toLocaleTimeString(locale, opts);
    const endStr = new Date(endIso).toLocaleTimeString(locale, opts);
    return startStr === endStr ? endStr : `${startStr} – ${endStr}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 space-y-6">
      {/* Punya Balance Hero Card */}
      <div className="bg-white dark:bg-[#181512] rounded-2xl p-6 border border-[#E4D9C8] dark:border-[#28231d] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7D6B5D] dark:text-[#baa899] uppercase tracking-wider">
            {t.punyaBalance}
          </p>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="text-4xl sm:text-5xl font-light text-[#9E6B13] dark:text-[#f4be64] tabular-nums">
              {profile.punyaPoints.toLocaleString()}
            </span>
            <span className="text-sm font-medium text-[#5A4A3E] dark:text-[#baa899]">{t.ptsUnit}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-[#B8530F] dark:text-[#ff9b57]">
          <span className="material-symbols-outlined material-symbols-filled text-[18px]">redeem</span>
          <span>{t.rewardsComingSoon}</span>
        </div>
      </div>

      {/* Chronological Google Fit-style Activity Ledger */}
      <div className="space-y-5">
        <h2 className="text-xl font-serif-sacred font-semibold text-[#2A211B] dark:text-[#f5ece3]">
          {t.passbookTitle}
        </h2>

        {groupedEntries.length === 0 ? (
          <div className="bg-white dark:bg-[#181512] rounded-2xl p-8 border border-[#E4D9C8] dark:border-[#28231d] text-center">
            <span className="material-symbols-outlined text-4xl text-[#9D8B7C] dark:text-[#5a4d42]">
              menu_book
            </span>
            <p className="text-sm text-[#5A4A3E] dark:text-[#baa899] mt-3 max-w-md mx-auto">
              {t.noSessionsYet}
            </p>
          </div>
        ) : (
          groupedEntries.map((group) => (
            <section key={group.key} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-[#5A4A3E] dark:text-[#d8c2ad]">{group.label}</h3>
                <span className="text-xs font-medium text-[#9E6B13] dark:text-[#f4be64] tabular-nums">
                  +{group.totalPoints.toLocaleString()} {t.ptsUnit}
                </span>
              </div>

              <div className="bg-white dark:bg-[#181512] rounded-2xl border border-[#E4D9C8] dark:border-[#28231d] divide-y divide-[#EFE8DC] dark:divide-[#28231d] overflow-hidden">
                {group.items.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-[#FAF7F2] dark:hover:bg-[#1f1b17]/60 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#F5EDE0] dark:bg-[#1f1b17] flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#ff9b57] text-[20px]">
                          {entry.mode === '108' ? 'spa' : 'all_inclusive'}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#2A211B] dark:text-[#f5ece3] truncate">
                          {entry.mantraName[language]}
                        </p>
                        <p className="text-xs text-[#5A4A3E] dark:text-[#baa899] mt-0.5">
                          {entry.mode === '108' ? t.mode108Badge : t.modeNirantarBadge} ·{' '}
                          {formatTimeRange(entry.startTime, entry.endTime)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-semibold text-[#9E6B13] dark:text-[#f4be64]">
                        +{entry.pointsEarned} {t.ptsUnit}
                      </p>
                      <p className="text-xs text-[#5A4A3E] dark:text-[#baa899] mt-0.5">
                        {entry.mode === '108'
                          ? `${entry.malas} ${entry.malas === 1 ? t.malaUnit : t.malasUnit} (${entry.chants})`
                          : `${entry.chants} ${t.chantsUnit}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
