import {
  Check,
  ChevronRight,
  Cloud,
  Folder,
  Image as ImageIcon,
  Upload,
  Wifi,
} from 'lucide-react';
import type { AppLanguage, BackupSettings, LinkedAccount } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { GoogleDriveLogo } from './GalleryMark';

interface BackupViewProps {
  settings: BackupSettings;
  onUpdateSettings: (patch: Partial<BackupSettings>) => void;
  accounts: LinkedAccount[];
  availableFolders: string[];
  onOpenUpload: () => void;
  onOpenAccounts: () => void;
  language: AppLanguage;
}

export function BackupView({
  settings,
  onUpdateSettings,
  accounts,
  availableFolders,
  onOpenUpload,
  onOpenAccounts,
  language,
}: BackupViewProps) {
  const t = COPY[language];

  const cycleNetworkMode = () => {
    onUpdateSettings({
      networkMode:
        settings.networkMode === 'wifi_only' ? 'wifi_and_cellular' : 'wifi_only',
    });
  };

  const cycleMediaScope = () => {
    const order: BackupSettings['mediaScope'][] = [
      'photos_and_videos',
      'photos_only',
      'videos_only',
    ];
    const next = order[(order.indexOf(settings.mediaScope) + 1) % order.length];
    onUpdateSettings({ mediaScope: next });
  };

  const toggleFolder = (folder: string) => {
    const exists = settings.selectedFolders.includes(folder);
    const next = exists
      ? settings.selectedFolders.filter((f) => f !== folder)
      : [...settings.selectedFolders, folder];
    onUpdateSettings({ selectedFolders: next });
  };

  const folderSummary =
    settings.selectedFolders.length > 0
      ? settings.selectedFolders.slice(0, 3).join(', ')
      : availableFolders.slice(0, 2).join(', ') || 'Camera, My Drive';

  return (
    <div className="px-4 sm:px-6 py-4 pb-28 lg:pb-10 max-w-2xl mx-auto space-y-6">
      {/* Hero Cloud Check Status matching Screen 6 */}
      <div className="pt-3 pb-1 flex flex-col items-center text-center space-y-2">
        <div
          className={`w-20 h-16 rounded-3xl flex items-center justify-center relative ${
            settings.autoBackup
              ? 'bg-[#DDF5E5] dark:bg-emerald-950/50 text-[#2E9E68] dark:text-emerald-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
          }`}
        >
          <Cloud className="w-11 h-11 fill-current opacity-85" />
          <Check className="w-5 h-5 text-white absolute stroke-[3]" />
        </div>

        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {settings.autoBackup ? t.backupIsOn : t.backupIsPaused}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs">
          {t.backupHeroDesc}
        </p>
      </div>

      {/* Settings List Card matching Screen 6 */}
      <div className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
        {/* Auto Backup Toggle */}
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
              <Cloud className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-slate-900 dark:text-white">
              {t.autoBackup}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.autoBackup}
            aria-label={t.autoBackup}
            onClick={() => onUpdateSettings({ autoBackup: !settings.autoBackup })}
            className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.autoBackup
                ? 'bg-[#7A94EA] justify-end'
                : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </button>
        </div>

        {/* Backup Over */}
        <button
          type="button"
          onClick={cycleNetworkMode}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-300">
              <Wifi className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t.backupOver}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.networkMode === 'wifi_only' ? t.wifiOnly : t.wifiAndMobile}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* What to Backup */}
        <button
          type="button"
          onClick={cycleMediaScope}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t.whatToBackup}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.mediaScope === 'photos_and_videos'
                  ? t.photosAndVideos
                  : settings.mediaScope === 'photos_only'
                  ? t.photosOnly
                  : t.videosOnly}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Select Accounts */}
        <button
          type="button"
          onClick={onOpenAccounts}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
              <GoogleDriveLogo className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t.selectAccounts}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {accounts.length} {t.accounts}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Choose Folders */}
        <div className="px-4 py-3.5 space-y-2.5">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-300">
              <Folder className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t.chooseFolders}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {folderSummary}
              </p>
            </div>
          </div>

          {availableFolders.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-12">
              {availableFolders.slice(0, 6).map((folder) => {
                const selected = settings.selectedFolders.includes(folder);
                return (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => toggleFolder(folder)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-[#7A94EA] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {folder}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Direct Upload Now Action */}
      <button
        type="button"
        onClick={onOpenUpload}
        className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#8DA4F2] to-[#6883E8] hover:from-[#7D96EE] hover:to-[#5A76DF] text-white font-semibold text-sm shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
      >
        <Upload className="w-4 h-4" />
        <span>{t.uploadToCloud}</span>
      </button>
    </div>
  );
}
