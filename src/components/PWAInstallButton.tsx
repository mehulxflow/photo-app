import { Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AppLanguage } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { GalleryMark } from './GalleryMark';

interface PWAInstallButtonProps {
  language: AppLanguage;
  variant?: 'pill' | 'drawer' | 'card' | 'icon';
  onAfterTrigger?: () => void;
}

export function PWAInstallButton({
  language,
  variant = 'pill',
  onAfterTrigger,
}: PWAInstallButtonProps) {
  const { canInstallNative, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const t = COPY[language];

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNative) {
      const ok = await install();
      if (ok) {
        onAfterTrigger?.();
        return;
      }
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'pill' && (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[40px] px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-[#536FE0] dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-xs font-semibold flex items-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
          aria-label={t.installApp}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{t.installApp}</span>
        </button>
      )}

      {variant === 'icon' && (
        <button
          type="button"
          onClick={handleClick}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#536FE0] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label={t.installApp}
          title={t.installApp}
        >
          <Download className="w-5 h-5" />
        </button>
      )}

      {variant === 'drawer' && (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3.5 text-sm font-semibold bg-indigo-50/80 dark:bg-indigo-950/50 text-[#536FE0] dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
        >
          <Smartphone className="w-[18px] h-[18px] shrink-0" />
          <span>{t.installAsApp}</span>
        </button>
      )}

      {variant === 'card' && (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[48px] px-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/40 text-[#4964D8] dark:text-indigo-200 text-xs font-semibold flex items-center justify-between gap-3 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{t.installAsApp}</span>
          </span>
          <Download className="w-4 h-4 shrink-0" />
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.installModalTitle}
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowGuide(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#9CB1F8] to-[#5B78E5] flex items-center justify-center shadow-sm shrink-0">
                  <GalleryMark className="w-8 h-6 brightness-110" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold leading-snug">
                    {t.installModalTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.installModalSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[40px] min-h-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && typeof window !== 'undefined' && (
              <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/50 p-3.5 space-y-2.5">
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {t.openStandaloneHint}
                </p>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-[#8DA4F2] to-[#6883E8] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs"
                >
                  <span>{t.openInBrowser}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 shadow-xs flex items-center justify-center text-[#536FE0] shrink-0">
                      <Share className="w-4 h-4" />
                    </span>
                    <span>{t.installStepIos1}</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 shadow-xs flex items-center justify-center text-[#536FE0] font-bold shrink-0">
                      +
                    </span>
                    <span>{t.installStepIos2}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 shadow-xs flex items-center justify-center text-[#536FE0] shrink-0">
                      <MoreVertical className="w-4 h-4" />
                    </span>
                    <span>{t.installStepAndroid1}</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 shadow-xs flex items-center justify-center text-[#536FE0] shrink-0">
                      <Download className="w-4 h-4" />
                    </span>
                    <span>{t.installStepAndroid2}</span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
