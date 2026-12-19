import type { AppLanguage, DrivePhoto, LinkedAccount } from '../types/gallery';
import { COPY } from '../utils/i18n';
import {
  computeStorageSummary,
  formatStorageGB,
  getUsagePercent,
} from '../utils/photoLogic';
import { GoogleGLogo } from './GalleryMark';

interface StorageViewProps {
  accounts: LinkedAccount[];
  photos: DrivePhoto[];
  onOpenAccountPhotos: (email: string) => void;
  language: AppLanguage;
}

export function StorageView({
  accounts,
  photos,
  onOpenAccountPhotos,
  language,
}: StorageViewProps) {
  const t = COPY[language];
  const activeMedia = photos.filter((p) => !p.trashed);
  const summary = computeStorageSummary(accounts, activeMedia);

  const totalForChart = Math.max(1, summary.totalUsedBytes);
  const photosPct = (summary.photosBytes / totalForChart) * 100;
  const videosPct = (summary.videosBytes / totalForChart) * 100;
  const othersPct = Math.max(0, 100 - photosPct - videosPct);

  // SVG Donut ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const photosDash = (photosPct / 100) * circumference;
  const videosDash = (videosPct / 100) * circumference;
  const othersDash = (othersPct / 100) * circumference;

  return (
    <div className="px-4 sm:px-6 py-4 pb-28 lg:pb-10 max-w-3xl mx-auto space-y-5">
      {/* Donut Chart + Legend Card matching Screen 8 */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs p-5 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              className="text-slate-100 dark:text-slate-800"
            />
            {photosDash > 0 && (
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#8EA3EE"
                strokeWidth="12"
                strokeDasharray={`${photosDash} ${circumference}`}
                strokeDashoffset={0}
                strokeLinecap="butt"
              />
            )}
            {videosDash > 0 && (
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#CBB2F9"
                strokeWidth="12"
                strokeDasharray={`${videosDash} ${circumference}`}
                strokeDashoffset={-photosDash}
                strokeLinecap="butt"
              />
            )}
            {othersDash > 0 && (
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#A5E2C3"
                strokeWidth="12"
                strokeDasharray={`${othersDash} ${circumference}`}
                strokeDashoffset={-(photosDash + videosDash)}
                strokeLinecap="butt"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {formatStorageGB(summary.totalUsedBytes)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.used}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8EA3EE]" aria-hidden="true" />
              <span>{t.photos}</span>
            </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatStorageGB(summary.photosBytes)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#CBB2F9]" aria-hidden="true" />
              <span>{t.videos}</span>
            </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatStorageGB(summary.videosBytes)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A5E2C3]" aria-hidden="true" />
              <span>{t.others}</span>
            </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatStorageGB(summary.othersBytes)}
            </span>
          </div>
        </div>
      </div>

      {/* Total Combined Pool Header matching Screen 8 */}
      <div className="flex items-center justify-between px-1 pt-1">
        <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
          {t.totalAccountsPool} ({accounts.length} {t.accounts})
        </h3>
        <span className="font-display text-sm font-bold text-slate-900 dark:text-white tabular-nums">
          {summary.totalLimitBytes > 0
            ? formatStorageGB(summary.totalLimitBytes)
            : `${accounts.length * 15} GB`}
        </span>
      </div>

      {/* Per-Account Storage Rows */}
      <div className="space-y-3">
        {accounts.map((acc) => {
          const used = acc.storageQuota?.usageBytes ?? 0;
          const limit = acc.storageQuota?.limitBytes ?? 15 * 1024 * 1024 * 1024;
          const pct = getUsagePercent(used, limit);

          return (
            <button
              key={acc.email}
              type="button"
              onClick={() => onOpenAccountPhotos(acc.email)}
              className="w-full text-left rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <GoogleGLogo className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {acc.email}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {acc.storageQuota
                      ? `${formatStorageGB(used)} / ${formatStorageGB(limit)}`
                      : `${acc.photoCount} ${t.photos} · ${acc.videoCount} ${t.videos}`}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {pct}%
                </span>
              </div>

              <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8BA1F2] to-[#748BE8] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
