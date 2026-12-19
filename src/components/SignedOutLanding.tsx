import { ArrowRight, Globe, Image as ImageIcon, Moon, Smartphone, Sun } from 'lucide-react';
import type { AppLanguage, AppTheme } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { GalleryMark, GoogleDriveLogo, GoogleGLogo } from './GalleryMark';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
  savedEmails: string[];
  language: AppLanguage;
  theme: AppTheme;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
  savedEmails,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
}: SignedOutLandingProps) {
  const t = COPY[language];

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-[#F4F5FF] via-[#FAF9FF] to-[#EEF2FF] dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100 pt-safe pb-safe">
      {/* Subtle Top Controls */}
      <header className="flex items-center justify-between px-4 sm:px-8 h-14">
        <PWAInstallButton language={language} variant="pill" />
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            aria-label="Switch language"
          >
            <Globe className="w-4 h-4" />
            <span>{language === 'en' ? 'EN' : 'हिन्दी'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Centered Welcome Screen matching Reference Screen 1 */}
      <main className="flex-1 flex items-center justify-center px-5 pb-10 pt-2">
        <div className="w-full max-w-md lg:max-w-lg rounded-3xl bg-white/85 dark:bg-slate-900/90 backdrop-blur-md border border-indigo-100/80 dark:border-slate-800 shadow-xl shadow-indigo-950/5 p-7 sm:p-9 space-y-7">
          {/* Cloud Emblem + Brand Title */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="w-20 h-16 flex items-center justify-center">
              <GalleryMark className="w-20 h-16 drop-shadow-xs" />
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.brandName}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.brandTagline}</p>
          </div>

          {/* 3 Feature Rows matching Screen 1 */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-500 dark:text-indigo-300 shrink-0">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.feat1Title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.feat1Sub}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
                <GoogleDriveLogo className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.feat2Title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.feat2Sub}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-500 dark:text-indigo-300 shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.feat3Title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.feat3Sub}</p>
              </div>
            </div>
          </div>

          {/* Ready-to-connect accounts list */}
          {savedEmails.length > 0 && (
            <details className="rounded-2xl border border-indigo-100 dark:border-slate-800 bg-indigo-50/50 dark:bg-slate-800/50 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 group">
              <summary className="font-medium cursor-pointer select-none flex items-center justify-between gap-2">
                <span>
                  {language === 'hi'
                    ? `${savedEmails.length} Gmail अकाउंट कनेक्ट करने के लिए तैयार`
                    : `${savedEmails.length} Gmail accounts ready to connect`}
                </span>
                <span className="text-[11px] text-[#536FE0] dark:text-indigo-300 font-semibold group-open:hidden">
                  {language === 'hi' ? 'देखें' : 'View'}
                </span>
                <span className="text-[11px] text-[#536FE0] dark:text-indigo-300 font-semibold hidden group-open:inline">
                  {language === 'hi' ? 'छुपाएँ' : 'Hide'}
                </span>
              </summary>
              <ul className="mt-2.5 pt-2 border-t border-indigo-100/80 dark:border-slate-700/70 max-h-64 overflow-y-auto space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {savedEmails.map((email) => (
                  <li key={email} className="truncate font-mono">
                    {email}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {notice && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300"
            >
              {notice}
            </div>
          )}

          {/* Primary CTA (Official Google Sign-In + MyCloud Get Started styling) */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#8DA4F2] to-[#6883E8] hover:from-[#7D96EE] hover:to-[#5A76DF] text-white font-semibold text-sm shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                <GoogleGLogo className="w-4 h-4" />
              </span>
              <span>
                {isSigningIn ? t.signingIn : `${t.getStarted} · ${t.signInWithGoogle}`}
              </span>
              {!isSigningIn && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
              {t.permissionNote}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
