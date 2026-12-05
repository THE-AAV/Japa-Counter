import { useMemo, useState } from 'react';
import type { Language, PassbookEntry, PunyaTransaction } from '../types/mala';
import { TRANSLATIONS } from '../data/translations';

interface PunyaPassbookProps {
  sessions: PassbookEntry[];
  transactions: PunyaTransaction[];
  totalPunyaPoints: number;
  language: Language;
}

type PassbookView = 'punya' | 'naam';

interface DayCount {
  total: number;
  mala: number;
  nirantar: number;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function PunyaPassbook({
  sessions,
  transactions,
  totalPunyaPoints,
  language,
}: PunyaPassbookProps) {
  const t = TRANSLATIONS[language];
  const [view, setView] = useState<PassbookView>('punya');
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => localDateKey(new Date()));
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';

  const dayCounts = useMemo(() => {
    const result = new Map<string, DayCount>();
    for (const session of sessions) {
      const key = localDateKey(new Date(session.endTime));
      const count = result.get(key) ?? { total: 0, mala: 0, nirantar: 0 };
      count.total += session.chants;
      if (session.mode === 'unlimited') count.nirantar += session.chants;
      else count.mala += session.chants;
      result.set(key, count);
    }
    return result;
  }, [sessions]);
  const ledger = useMemo(() => {
    if (transactions.length) return transactions;
    return sessions
      .filter((session) => session.pointsEarned > 0)
      .map((session) => ({
        id: session.id,
        transactionType: 'credit' as const,
        points: session.pointsEarned,
        description: session.mode === 'unlimited' ? 'Nirantar Japa' : 'Mala Japa',
        sessionId: session.id,
        createdAt: session.endTime,
      }));
  }, [sessions, transactions]);

  const calendarDays = useMemo(() => {
    const firstWeekday = (month.getDay() + 6) % 7;
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
  }, [month]);

  const selectedCount = dayCounts.get(selectedDay) ?? { total: 0, mala: 0, nirantar: 0 };
  const monthLabel = month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const weekDays = t.dayNames;

  const changeMonth = (offset: number) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(nextMonth);
    setSelectedDay(localDateKey(nextMonth));
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-[#2A211B] dark:text-[#f5ece3]">{t.passbookTitle}</h2>
        <p className="text-xs text-[#7D6B5D] dark:text-[#baa899] mt-1">{t.passbookSubtitle}</p>
      </div>

      <div role="tablist" aria-label={t.passbookViews} className="grid grid-cols-2 gap-2 rounded-xl bg-[#EFE8DC] dark:bg-[#1f1b17] p-1">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'punya'}
          onClick={() => setView('punya')}
          className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
            view === 'punya'
              ? 'bg-white text-[#9E6B13] shadow-sm dark:bg-[#30271d] dark:text-[#f4be64]'
              : 'text-[#7D6B5D] dark:text-[#baa899]'
          }`}
        >
          {t.punyaPassbookTab}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'naam'}
          onClick={() => setView('naam')}
          className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
            view === 'naam'
              ? 'bg-white text-[#9E6B13] shadow-sm dark:bg-[#30271d] dark:text-[#f4be64]'
              : 'text-[#7D6B5D] dark:text-[#baa899]'
          }`}
        >
          {t.naamJapaPassbookTab}
        </button>
      </div>

      {view === 'punya' ? (
        <>
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#D4A64A] to-[#B8832F] p-5 text-white shadow-lg shadow-[#D4A64A]/20">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full border border-white/15" />
            <div className="absolute -right-2 -top-2 h-20 w-20 rounded-full border border-white/10" />
            <p className="text-xs font-medium text-white/80">{t.punyaBalance}</p>
            <p className="mt-1 text-4xl font-bold tracking-tight">{totalPunyaPoints.toLocaleString(locale)}</p>
            <p className="mt-3 text-[11px] text-white/75">{t.punyaRule}</p>
          </div>

          <section aria-label={t.punyaPassbookTab} className="space-y-3">
            <h3 className="text-sm font-bold text-[#2A211B] dark:text-[#f5ece3]">{t.punyaTransactions}</h3>
            {ledger.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E4D9C8] dark:border-[#382f27] py-8 text-center text-xs text-[#7D6B5D] dark:text-[#baa899]">
                {t.noPunyaTransactions}
              </p>
            ) : (
              <div className="space-y-2">
                {ledger.map((transaction) => (
                    <article
                      key={transaction.id}
                      className="flex items-center justify-between rounded-xl border border-[#EFE8DC] dark:border-[#28231d] bg-white dark:bg-[#15120f] p-3.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#2A211B] dark:text-[#f5ece3]">
                          {transaction.transactionType === 'credit' ? t.creditTransaction : t.debitTransaction}
                        </p>
                        <p className="mt-1 text-[10px] text-[#7D6B5D] dark:text-[#baa899]">
                          {transaction.description} · {new Date(transaction.createdAt).toLocaleDateString(locale, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <span className={`font-bold text-sm ${
                        transaction.transactionType === 'credit'
                          ? 'text-[#9E6B13] dark:text-[#f4be64]'
                          : 'text-[#B83B1F] dark:text-[#ff9b57]'
                      }`}>
                        {transaction.transactionType === 'credit' ? '+' : '-'}{transaction.points.toLocaleString(locale)} {t.ptsUnit}
                      </span>
                    </article>
                  ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section aria-label={t.naamJapaPassbookTab} className="space-y-4">
          <div className="rounded-2xl border border-[#EFE8DC] dark:border-[#28231d] bg-white dark:bg-[#15120f] p-4">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                aria-label={t.previousMonth}
                onClick={() => changeMonth(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#5A4A3E] hover:bg-[#FAF7F2] dark:text-[#baa899] dark:hover:bg-[#1f1b17]"
              >
                <span className="material-symbols-outlined text-xl">chevron_left</span>
              </button>
              <h3 className="text-sm font-bold capitalize text-[#2A211B] dark:text-[#f5ece3]">{monthLabel}</h3>
              <button
                type="button"
                aria-label={t.nextMonth}
                onClick={() => changeMonth(1)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#5A4A3E] hover:bg-[#FAF7F2] dark:text-[#baa899] dark:hover:bg-[#1f1b17]"
              >
                <span className="material-symbols-outlined text-xl">chevron_right</span>
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map((day) => (
                <div key={day} className="pb-1 text-center text-[10px] font-medium text-[#7D6B5D] dark:text-[#baa899]">
                  {day}
                </div>
              ))}
              {calendarDays.map((day, index) => {
                if (day === null) return <div key={`empty-${index}`} />;
                const key = localDateKey(new Date(month.getFullYear(), month.getMonth(), day));
                const count = dayCounts.get(key)?.total ?? 0;
                const selected = key === selectedDay;
                const intensity = count === 0
                  ? 'bg-[#FAF7F2] dark:bg-[#1b1814]'
                  : count < 108
                  ? 'bg-[#E8D8B8] dark:bg-[#514027]'
                  : count < 1008
                  ? 'bg-[#D4A64A] dark:bg-[#9E6B13]'
                  : 'bg-[#9E6B13] dark:bg-[#D4A64A]';
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`${key}: ${count.toLocaleString(locale)} ${t.chantsUnit}`}
                    aria-pressed={selected}
                    onClick={() => setSelectedDay(key)}
                    className={`aspect-square rounded-lg text-xs font-semibold transition-all ${intensity} ${
                      selected
                        ? 'ring-2 ring-[#B8832F] ring-offset-2 ring-offset-white dark:ring-offset-[#15120f]'
                        : count > 0
                        ? 'text-white'
                        : 'text-[#9C8A78] dark:text-[#7D6B5D]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-[#7D6B5D] dark:text-[#baa899]">
              <span>              {t.less}</span>
              <span className="h-3 w-3 rounded-sm bg-[#FAF7F2] dark:bg-[#1b1814]" />
              <span className="h-3 w-3 rounded-sm bg-[#E8D8B8] dark:bg-[#514027]" />
              <span className="h-3 w-3 rounded-sm bg-[#D4A64A] dark:bg-[#9E6B13]" />
              <span className="h-3 w-3 rounded-sm bg-[#9E6B13] dark:bg-[#D4A64A]" />
              <span>{t.more}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#EFE8DC] dark:border-[#28231d] bg-white dark:bg-[#15120f] p-4">
            <p className="text-xs font-medium text-[#7D6B5D] dark:text-[#baa899]">
              {new Date(`${selectedDay}T12:00:00`).toLocaleDateString(locale, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#2A211B] dark:text-[#f5ece3]">
              {selectedCount.total.toLocaleString(locale)} <span className="text-sm font-medium">{t.chantsUnit}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-[#5A4A3E] dark:bg-[#1f1b17] dark:text-[#d4c3b4]">
                {t.mode108}: {selectedCount.mala.toLocaleString(locale)}
              </span>
              <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-[#5A4A3E] dark:bg-[#1f1b17] dark:text-[#d4c3b4]">
                {t.modeNirantar}: {selectedCount.nirantar.toLocaleString(locale)}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
