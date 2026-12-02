import { useState } from 'react';
import { TRANSLATIONS } from '../data/translations';
import { Language, Mantra, Preferences } from '../types/mala';

interface MantraModalProps {
  isOpen: boolean;
  language: Language;
  mantras: Mantra[];
  selectedMantraId: string;
  preferences: Preferences;
  onSelectMantra: (mantra: Mantra) => void;
  onAddCustomMantra: (name: string, devanagari: string) => void;
  onUpdatePreferences: (patch: Partial<Preferences>) => void;
  onClose: () => void;
}

export function MantraModal({
  isOpen,
  language,
  mantras,
  selectedMantraId,
  preferences,
  onSelectMantra,
  onAddCustomMantra,
  onUpdatePreferences,
  onClose,
}: MantraModalProps) {
  const t = TRANSLATIONS[language];
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customDevanagari, setCustomDevanagari] = useState('');

  if (!isOpen) return null;

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onAddCustomMantra(trimmed, customDevanagari.trim() || trimmed);
    setCustomName('');
    setCustomDevanagari('');
    setShowCustomForm(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.mantraSheetTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#181512] border border-[#E4D9C8] dark:border-[#382f27] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[#D8CBB8] dark:bg-[#382f27] rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE8DC] dark:border-[#28231d]">
          <div>
            <h2 className="text-lg font-serif-sacred font-semibold text-[#2A211B] dark:text-[#f5ece3]">
              {t.mantraSheetTitle}
            </h2>
            <p className="text-xs text-[#5A4A3E] dark:text-[#baa899] mt-0.5">{t.mantraSheetSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-[#FAF7F2] dark:bg-[#1f1b17] text-[#5A4A3E] dark:text-[#baa899] flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Mantras List */}
          <div className="space-y-2.5">
            {mantras.map((mantra) => {
              const active = mantra.id === selectedMantraId;
              return (
                <button
                  key={mantra.id}
                  type="button"
                  onClick={() => {
                    onSelectMantra(mantra);
                    onClose();
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                    active
                      ? 'bg-[#F5EDE0] dark:bg-[#1f1b17] border-[#B8530F] dark:border-[#ff9b57]'
                      : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#28231d] hover:border-[#B8530F]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2A211B] dark:text-[#f5ece3]">
                      {mantra.name[language]}
                    </p>
                    <p className="text-sm font-devanagari text-[#B8530F] dark:text-[#f4be64] mt-0.5">
                      {mantra.devanagari}
                    </p>
                    <p className="text-xs text-[#5A4A3E] dark:text-[#baa899] mt-1">
                      {mantra.deity[language]} · {mantra.meaning[language]}
                    </p>
                  </div>
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 mt-1 ${
                      active
                        ? 'text-[#B8530F] dark:text-[#ff9b57] material-symbols-filled'
                        : 'text-[#C9B79C] dark:text-[#5a4d42]'
                    }`}
                  >
                    {active ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                </button>
              );
            })}

            {showCustomForm ? (
              <form
                onSubmit={handleSaveCustom}
                className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#B8530F]/50 dark:border-[#5a4d42] space-y-3"
              >
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={t.mantraNamePlaceholder}
                  className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#181512] border border-[#E4D9C8] dark:border-[#382f27] text-sm text-[#2A211B] dark:text-[#f5ece3] focus:outline-none focus:border-[#B8530F] dark:focus:border-[#ff9b57]"
                />
                <input
                  type="text"
                  value={customDevanagari}
                  onChange={(e) => setCustomDevanagari(e.target.value)}
                  placeholder={t.devanagariPlaceholder}
                  className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#181512] border border-[#E4D9C8] dark:border-[#382f27] text-sm text-[#2A211B] dark:text-[#f5ece3] focus:outline-none focus:border-[#B8530F] dark:focus:border-[#ff9b57]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="px-3.5 py-2 rounded-lg text-xs text-[#5A4A3E] dark:text-[#baa899] min-h-[40px]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#B8530F] text-[#FFF8F0] text-xs font-semibold min-h-[40px]"
                  >
                    {t.saveMantra}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowCustomForm(true)}
                className="w-full py-3 px-4 rounded-xl border border-dashed border-[#C9B79C] dark:border-[#5a4d42] text-xs sm:text-sm font-medium text-[#B8530F] dark:text-[#f4be64] hover:bg-[#FAF7F2] dark:hover:bg-[#1f1b17] flex items-center justify-center gap-2 min-h-[46px]"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>{t.addCustomMantra}</span>
              </button>
            )}
          </div>

          {/* Sound, Vibration & Quote Preferences */}
          <div className="pt-2 border-t border-[#EFE8DC] dark:border-[#28231d] space-y-2">
            <h3 className="text-sm font-semibold text-[#2A211B] dark:text-[#f5ece3]">
              {t.preferencesTitle}
            </h3>

            {[
              {
                key: 'soundEnabled' as const,
                title: t.beadSoundLabel,
                desc: t.beadSoundDesc,
                val: preferences.soundEnabled,
              },
              {
                key: 'vibrationEnabled' as const,
                title: t.vibrationLabel,
                desc: t.vibrationDesc,
                val: preferences.vibrationEnabled,
              },
              {
                key: 'ambientDroneEnabled' as const,
                title: t.ambientDroneLabel,
                desc: t.ambientDroneDesc,
                val: preferences.ambientDroneEnabled,
              },
              {
                key: 'quoteAutoRotate' as const,
                title: t.quoteAutoLabel,
                desc: t.quoteAutoDesc,
                val: preferences.quoteAutoRotate,
              },
              {
                key: 'quotesVisible' as const,
                title: t.showQuotesLabel,
                desc: '',
                val: preferences.quotesVisible,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="py-2.5 flex items-center justify-between gap-4 border-b last:border-b-0 border-[#EFE8DC] dark:border-[#28231d]"
              >
                <div>
                  <p className="text-sm text-[#2A211B] dark:text-[#f5ece3]">{item.title}</p>
                  {item.desc && (
                    <p className="text-xs text-[#5A4A3E] dark:text-[#baa899]">{item.desc}</p>
                  )}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.val}
                  onClick={() => onUpdatePreferences({ [item.key]: !item.val })}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                    item.val ? 'bg-[#B8530F]' : 'bg-[#D8CBB8] dark:bg-[#28231d]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-[#FFF8F0] transition-transform ${
                      item.val ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
