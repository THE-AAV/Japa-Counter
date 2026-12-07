import { useState } from 'react';
import { DEITY_OPTIONS, TRANSLATIONS } from '../data/translations';
import {
  getFriendlyAuthError,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/auth';
import { DeityId, Gender, Language, ThemeMode } from '../types/mala';
import { DeityAvatar } from './DeityAvatar';

interface AuthOnboardingProps {
  mode: 'login' | 'onboarding';
  userEmail?: string;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCompleteOnboarding: (payload: {
    gender: Gender;
    deityId: DeityId;
    language: Language;
  }) => Promise<void>;
  onRestorePassbook: (file: File) => Promise<void>;
}

export function AuthOnboarding({
  mode,
  userEmail,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  onCompleteOnboarding,
  onRestorePassbook,
}: AuthOnboardingProps) {
  const t = TRANSLATIONS[language];

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(true);
  const [authLoading, setAuthLoading] = useState<'google' | 'email' | null>(null);

  // Onboarding state
  const [gender, setGender] = useState<Gender | null>(null);
  const [deityId, setDeityId] = useState<DeityId>('shiva');
  const [savingProfile, setSavingProfile] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setAuthLoading('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err, 'Google sign-in failed.'));
      setAuthLoading(null);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg(t.invalidEmailError);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.invalidPasswordError);
      return;
    }
    setErrorMsg(null);
    setAuthLoading('email');
    try {
      if (isSignUp) {
        await signUpWithEmail(trimmedEmail, password);
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err, 'Authentication failed.'));
      setAuthLoading(null);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gender) {
      setErrorMsg(t.validationRequired);
      return;
    }
    setErrorMsg(null);
    setSavingProfile(true);
    try {
      if (restoreFile) {
        await onRestorePassbook(restoreFile);
      }
      await onCompleteOnboarding({
        gender,
        deityId,
        language,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-dvh max-w-full min-w-0 overflow-x-hidden pb-safe bg-[#F9F6F0] dark:bg-[#12100E] text-[#2A211B] dark:text-[#f5ece3] flex flex-col">
      {/* Top Bar: Language Switcher & Theme Toggle */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#ff9b57] text-[22px]">
            spa
          </span>
          <span className="text-base font-serif-sacred font-semibold tracking-wide">{t.appName}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Bilingual Switcher */}
          <div className="flex items-center bg-[#EFE8DC] dark:bg-[#1f1b17] p-1 rounded-xl border border-[#E2D6C3] dark:border-[#382f27]">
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

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-xl bg-[#EFE8DC] dark:bg-[#1f1b17] border border-[#E2D6C3] dark:border-[#382f27] flex items-center justify-center text-[#5A4A3E] dark:text-[#f4be64] transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6">
        <div className="w-full max-w-lg bg-white dark:bg-[#181512] rounded-2xl border border-[#E4D9C8] dark:border-[#28231d] shadow-xl p-6 sm:p-8 space-y-6">
          {/* Sacred Diya Emblem & Heading */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#F5EDE0] dark:bg-[#1f1b17] border border-[#B8530F]/30 dark:border-[#ff9b57]/35 flex items-center justify-center">
              <span className="material-symbols-outlined material-symbols-filled text-[#B8530F] dark:text-[#ff9b57] text-[28px]">
                temple_hindu
              </span>
            </div>
            <h1 className="text-2xl font-serif-sacred font-semibold text-[#2A211B] dark:text-[#f5ece3]">
              {mode === 'login' ? t.welcomeTitle : t.onboardingTitle}
            </h1>
            <p className="text-sm text-[#5A4A3E] dark:text-[#baa899] leading-relaxed">
              {mode === 'login' ? t.welcomeSubtitle : t.onboardingSubtitle}
            </p>
            {mode === 'onboarding' && userEmail && (
              <p className="text-xs font-medium text-[#B8530F] dark:text-[#f4be64]">
                {userEmail}
              </p>
            )}
          </div>

          {mode === 'login' ? (
            <>
              {/* Continue with Google OAuth */}
              <button
                type="button"
                disabled={authLoading !== null}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-xl border bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#382f27] text-[#2A211B] dark:text-[#f5ece3] hover:bg-[#F5EDE0] dark:hover:bg-[#1f1b17] text-sm font-medium flex items-center justify-center gap-3 transition-all min-h-[48px] disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.4 1.8 14.9 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 8.9 0 11.1 0 13.3s.6 4.4 1.6 6.3l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
                  />
                </svg>
                <span>{authLoading === 'google' ? t.sendingLink : t.continueWithGoogle}</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#7D6B5D] dark:text-[#baa899]">
                <div className="flex-1 h-px bg-[#E4D9C8] dark:bg-[#28231d]" />
                <span>{t.orDivider}</span>
                <div className="flex-1 h-px bg-[#E4D9C8] dark:bg-[#28231d]" />
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] mb-1.5">
                    {t.emailLabel}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder={t.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#E4D9C8] dark:border-[#382f27] text-sm text-[#2A211B] dark:text-[#f5ece3] placeholder:text-[#9D8B7C] dark:placeholder:text-[#5a4d42] focus:outline-none focus:border-[#B8530F] dark:focus:border-[#ff9b57] min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] mb-1.5">
                    {t.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder={t.passwordPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#12100d] border border-[#E4D9C8] dark:border-[#382f27] text-sm text-[#2A211B] dark:text-[#f5ece3] placeholder:text-[#9D8B7C] dark:placeholder:text-[#5a4d42] focus:outline-none focus:border-[#B8530F] dark:focus:border-[#ff9b57] min-h-[44px]"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#B83B1F] dark:text-[#ff9b57]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading !== null}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#B8530F] hover:bg-[#9E450A] text-[#FFF8F0] text-sm font-semibold shadow-md active:scale-[0.99] transition-all min-h-[48px] disabled:opacity-60"
                >
                  {authLoading === 'email'
                    ? isSignUp
                      ? t.creatingAccount
                      : t.signingIn
                    : isSignUp
                    ? t.createAccountButton
                    : t.signInButton}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp((prev) => !prev);
                    setErrorMsg(null);
                  }}
                  className="w-full py-2 text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] hover:text-[#B8530F] dark:hover:text-[#ff9b57]"
                >
                  {isSignUp ? t.switchToSignIn : t.switchToSignUp}
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleOnboardingSubmit} className="space-y-5">
              {/* Required Gender Selector */}
              <div>
                <label className="block text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] mb-1.5">
                  {t.genderLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'male', label: t.genderMale },
                      { id: 'female', label: t.genderFemale },
                      { id: 'other', label: t.genderOther },
                    ] as const
                  ).map((item) => {
                    const active = gender === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setGender(item.id);
                          setErrorMsg(null);
                        }}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-medium border transition-all min-h-[44px] ${
                          active
                            ? 'bg-[#B8530F] border-[#B8530F] text-[#FFF8F0] shadow-sm'
                            : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#382f27] text-[#5A4A3E] dark:text-[#baa899] hover:border-[#B8530F]/50'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Language Selector */}
              <div>
                <label className="block text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] mb-1.5">
                  {t.preferredLangLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'en', label: t.english },
                      { id: 'hi', label: t.hindi },
                    ] as const
                  ).map((langOpt) => {
                    const active = language === langOpt.id;
                    return (
                      <button
                        key={langOpt.id}
                        type="button"
                        onClick={() => onChangeLanguage(langOpt.id)}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-medium border transition-all min-h-[44px] ${
                          active
                            ? 'bg-[#B8530F] border-[#B8530F] text-[#FFF8F0] shadow-sm'
                            : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#382f27] text-[#5A4A3E] dark:text-[#baa899] hover:border-[#B8530F]/50'
                        }`}
                      >
                        {langOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sacred Deity Avatar Picker (6 Preset Hindu Deities) */}
              <div>
                <label className="block text-xs font-medium text-[#5A4A3E] dark:text-[#baa899] mb-2">
                  {t.chooseDeityLabel}
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {DEITY_OPTIONS.map((deity) => {
                    const selected = deity.id === deityId;
                    return (
                      <button
                        key={deity.id}
                        type="button"
                        onClick={() => setDeityId(deity.id)}
                        aria-pressed={selected}
                        aria-label={`${deity.name[language]}${selected ? ', selected' : ''}`}
                        className={`relative p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all min-h-[84px] ${
                          selected
                            ? 'bg-[#F5EDE0] dark:bg-[#1f1b17] border-[#B8530F] dark:border-[#ff9b57] ring-2 ring-[#B8530F]/30 dark:ring-[#ff9b57]/30 shadow-sm'
                            : 'bg-[#FAF7F2] dark:bg-[#12100d] border-[#E4D9C8] dark:border-[#28231d] hover:border-[#B8530F]/40'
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

              <div className="rounded-xl border border-[#E4D9C8] dark:border-[#382f27] bg-[#FAF7F2] dark:bg-[#12100d] p-3">
                <label className="block text-xs font-semibold text-[#2A211B] dark:text-[#f5ece3]">
                  {t.restorePassbook}
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(event) => setRestoreFile(event.target.files?.[0] ?? null)}
                    className="mt-2 block w-full text-xs font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-[#EFE8DC] dark:file:bg-[#1f1b17] file:px-3 file:py-2 file:text-xs file:font-medium file:text-[#5A4A3E] dark:file:text-[#f5ece3]"
                  />
                </label>
                <p className="mt-1.5 text-xs text-[#7D6B5D] dark:text-[#baa899]">
                  {t.restorePassbookHelp}
                </p>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-[#B83B1F] dark:text-[#ff9b57]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full py-3.5 px-5 rounded-xl bg-[#B8530F] hover:bg-[#9E450A] text-[#FFF8F0] text-sm font-semibold shadow-md active:scale-[0.99] transition-all min-h-[48px] disabled:opacity-60"
              >
                {savingProfile ? t.savingProfile : t.beginSadhana}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
