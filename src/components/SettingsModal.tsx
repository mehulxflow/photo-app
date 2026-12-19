import { LogOut, X } from 'lucide-react';
import type { AppLanguage, AppTheme, GallerySettings, GridDensity } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GallerySettings;
  onUpdateSettings: (patch: Partial<GallerySettings>) => void;
  onResetLocalPrefs: () => void;
  onSignOutAll: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetLocalPrefs,
  onSignOutAll,
}: SettingsModalProps) {
  if (!isOpen) return null;
  const t = COPY[settings.language];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grid Density */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.gridDensity}
          </p>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['compact', 'comfortable'] as GridDensity[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ gridDensity: mode })}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  settings.gridDensity === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {mode === 'compact' ? t.compact : t.comfortable}
              </button>
            ))}
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.theme}</p>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['light', 'dark'] as AppTheme[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ theme: mode })}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  settings.theme === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {mode === 'light' ? t.lightMode : t.darkMode}
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.language}</p>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['en', 'hi'] as AppLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onUpdateSettings({ language: lang })}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  settings.language === lang
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'en' ? 'English' : 'हिन्दी (Hindi)'}
              </button>
            ))}
          </div>
        </div>

        {/* High-res thumbnails toggle */}
        <label className="flex items-center justify-between py-2 cursor-pointer">
          <span className="text-sm font-medium">{t.highResPreviews}</span>
          <input
            type="checkbox"
            checked={settings.highResPreviews}
            onChange={(e) => onUpdateSettings({ highResPreviews: e.target.checked })}
            className="w-5 h-5 accent-[#6581E8] rounded"
          />
        </label>

        {/* Actions */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <PWAInstallButton language={settings.language} variant="card" />

          <button
            type="button"
            onClick={() => {
              onResetLocalPrefs();
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {t.clearLocalPrefs}
          </button>

          <button
            type="button"
            onClick={() => {
              onSignOutAll();
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-950/60"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.signOutAll}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
