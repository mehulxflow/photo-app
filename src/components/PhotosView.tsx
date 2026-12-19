import { Cloud, Film, Image as ImageIcon, Play, Plus, RefreshCw, Upload, X } from 'lucide-react';
import type {
  AppLanguage,
  DrivePhoto,
  GridDensity,
  LibraryFilter,
  LinkedAccount,
  MediaTypeFilter,
  TimeBucketKey,
} from '../types/gallery';
import { COPY } from '../utils/i18n';
import {
  computeStorageSummary,
  formatDuration,
  formatStorageGB,
  getShortEmailLabel,
  groupPhotosByDate,
} from '../utils/photoLogic';
import { DriveImage } from './DriveImage';

interface PhotosViewProps {
  allMedia: DrivePhoto[];
  photos: DrivePhoto[];
  accounts: LinkedAccount[];
  selectedAccount: string | 'all';
  onSelectAccount: (email: string | 'all') => void;
  mediaTypeFilter: MediaTypeFilter;
  onSelectMediaTypeFilter: (filter: MediaTypeFilter) => void;
  libraryFilter: LibraryFilter;
  onSelectLibraryFilter: (filter: LibraryFilter) => void;
  folderFilter: string | null;
  timeBucketFilter: Exclude<TimeBucketKey, 'older'> | null;
  onClearSubFilters: () => void;
  onOpenPhoto: (photo: DrivePhoto) => void;
  onOpenStorage: () => void;
  onAddGmail: () => void;
  onOpenUpload: () => void;
  onReconnectAccount: (email: string) => void;
  isLoading: boolean;
  isAddingAccount: boolean;
  favouriteKeys: Set<string>;
  gridDensity: GridDensity;
  highResPreviews: boolean;
  language: AppLanguage;
}

export function PhotosView({
  allMedia,
  photos,
  accounts,
  selectedAccount,
  onSelectAccount,
  mediaTypeFilter,
  onSelectMediaTypeFilter,
  libraryFilter,
  onSelectLibraryFilter,
  folderFilter,
  timeBucketFilter,
  onClearSubFilters,
  onOpenPhoto,
  onOpenStorage,
  onAddGmail,
  onOpenUpload,
  onReconnectAccount,
  isLoading,
  isAddingAccount,
  gridDensity,
  highResPreviews,
  language,
}: PhotosViewProps) {
  const t = COPY[language];
  const groups = groupPhotosByDate(photos, Date.now(), language);
  const expiredAccounts = accounts.filter((a) => a.status === 'expired');

  const activeMedia = allMedia.filter((p) => !p.trashed);
  const totalPhotosCount = activeMedia.filter((p) => p.mediaType === 'image').length;
  const totalVideosCount = activeMedia.filter((p) => p.mediaType === 'video').length;
  const storage = computeStorageSummary(accounts, activeMedia);

  const firstName =
    accounts[0]?.displayName?.split(' ')[0] ||
    accounts[0]?.email?.split('@')[0] ||
    'Friend';

  const gridClass =
    gridDensity === 'compact'
      ? 'grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 sm:gap-2'
      : 'grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 sm:gap-2.5';

  const thumbSize = highResPreviews ? 640 : 400;

  const hasSubFilter =
    Boolean(folderFilter) ||
    Boolean(timeBucketFilter) ||
    libraryFilter === 'hidden' ||
    libraryFilter === 'trash' ||
    libraryFilter === 'downloads';

  const subFilterLabel = [
    libraryFilter === 'hidden'
      ? 'Hidden'
      : libraryFilter === 'trash'
      ? t.trash
      : libraryFilter === 'downloads'
      ? t.downloads
      : null,
    folderFilter,
    timeBucketFilter,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="px-4 sm:px-6 pt-3 pb-28 lg:pb-10 space-y-4">
      {/* Greeting Header matching Screen 2 */}
      <div className="space-y-0.5">
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.hello} {firstName}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {t.memoriesSub}
        </p>
      </div>

      {/* 3 Pastel Summary Tiles matching Screen 2 */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 max-w-3xl">
        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter('all');
            onSelectMediaTypeFilter('image');
          }}
          className="rounded-2xl bg-[#EEF3FF] dark:bg-indigo-950/45 border border-indigo-100/80 dark:border-indigo-900/40 p-3 sm:p-4 text-center flex flex-col items-center justify-center gap-1 hover:brightness-98 transition-all"
        >
          <ImageIcon className="w-5 h-5 text-[#6680E6] dark:text-indigo-300" />
          <span className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {totalPhotosCount.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.photos}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter('all');
            onSelectMediaTypeFilter('video');
          }}
          className="rounded-2xl bg-[#F4EFFC] dark:bg-purple-950/40 border border-purple-100/80 dark:border-purple-900/40 p-3 sm:p-4 text-center flex flex-col items-center justify-center gap-1 hover:brightness-98 transition-all"
        >
          <Film className="w-5 h-5 text-[#8B6EE2] dark:text-purple-300" />
          <span className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {totalVideosCount.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.videos}</span>
        </button>

        <button
          type="button"
          onClick={onOpenStorage}
          className="rounded-2xl bg-[#ECF8F3] dark:bg-emerald-950/40 border border-emerald-100/80 dark:border-emerald-900/40 p-3 sm:p-4 text-center flex flex-col items-center justify-center gap-1 hover:brightness-98 transition-all"
        >
          <Cloud className="w-5 h-5 text-[#3AA87E] dark:text-emerald-300" />
          <span className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatStorageGB(storage.totalUsedBytes)}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.used}</span>
        </button>
      </div>

      {/* Primary Filter Row matching Screen 2: All | Photos | Videos | Favorites */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter('all');
              onSelectMediaTypeFilter('all');
            }}
            className={`min-h-[36px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              libraryFilter === 'all' && mediaTypeFilter === 'all'
                ? 'bg-[#7A94EA] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.all}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter('all');
              onSelectMediaTypeFilter('image');
            }}
            className={`min-h-[36px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              libraryFilter === 'all' && mediaTypeFilter === 'image'
                ? 'bg-[#7A94EA] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.photos}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter('all');
              onSelectMediaTypeFilter('video');
            }}
            className={`min-h-[36px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              libraryFilter === 'all' && mediaTypeFilter === 'video'
                ? 'bg-[#7A94EA] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.videos}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectMediaTypeFilter('all');
              onSelectLibraryFilter(libraryFilter === 'favourites' ? 'all' : 'favourites');
            }}
            className={`min-h-[36px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              libraryFilter === 'favourites'
                ? 'bg-[#7A94EA] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.favorites}
          </button>
        </div>
      </div>

      {/* Linked Gmail Account Switcher Strip */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        role="tablist"
        aria-label={t.googleAccounts}
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedAccount === 'all'}
          onClick={() => onSelectAccount('all')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            selectedAccount === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {t.all} ({accounts.length})
        </button>

        {accounts.map((acc) => {
          const isActive = selectedAccount.toLowerCase() === acc.email.toLowerCase();
          return (
            <button
              key={acc.email}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectAccount(acc.email)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: acc.colorHex }}
                aria-hidden="true"
              />
              <span>{getShortEmailLabel(acc.email)}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onAddGmail}
          disabled={isAddingAccount}
          className="min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border border-dashed border-indigo-300 dark:border-indigo-700 text-[#5B78E5] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 flex items-center gap-1 transition-colors disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAddingAccount ? t.signingIn : t.addAccount}</span>
        </button>
      </div>

      {/* Expired Account Banner */}
      {expiredAccounts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-amber-900 dark:text-amber-200">{t.sessionExpiredBanner}</p>
          <div className="flex flex-wrap gap-2">
            {expiredAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => onReconnectAccount(acc.email)}
                className="min-h-[36px] px-3 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{getShortEmailLabel(acc.email)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Sub-filter Banner */}
      {hasSubFilter && (
        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {subFilterLabel} · <span className="tabular-nums">{photos.length}</span>
          </span>
          <button
            type="button"
            onClick={onClearSubFilters}
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#5B78E5] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t.clearFilters}</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && photos.length === 0 && (
        <div className="space-y-3">
          <div className="h-4 w-28 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
          <div className={`grid ${gridClass}`}>
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-square bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl"
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && photos.length === 0 && (
        <div className="py-12 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center mx-auto text-[#6380E8]">
            <ImageIcon className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {hasSubFilter ? t.noFilterMatches : t.noMediaTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t.noMediaDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasSubFilter ? (
              <button
                type="button"
                onClick={onClearSubFilters}
                className="min-h-[44px] px-5 rounded-xl bg-[#7A94EA] text-white text-sm font-medium"
              >
                {t.clearFilters}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="min-h-[44px] px-5 rounded-xl bg-[#7A94EA] hover:bg-[#6680E6] text-white text-sm font-medium flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.uploadNow}</span>
                </button>
                <button
                  type="button"
                  onClick={onAddGmail}
                  className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.addAccount}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Chronological Media Grid matching Screen 2 */}
      {groups.map((group) => (
        <section key={group.dateKey} className="space-y-2">
          <div className="pt-1 flex items-baseline justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
              {group.label}
            </h3>
            <span className="text-[11px] text-slate-400 tabular-nums">{group.photos.length}</span>
          </div>

          <div className={`grid ${gridClass}`}>
            {group.photos.map((photo) => {
              const isVideo = photo.mediaType === 'video';
              return (
                <button
                  key={photo.key}
                  type="button"
                  onClick={() => onOpenPhoto(photo)}
                  className="group relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800 rounded-xl focus-visible:outline-2 focus-visible:outline-[#6380E8]"
                  aria-label={`${isVideo ? 'Video' : 'Photo'}: ${photo.name} (${photo.accountEmail})`}
                >
                  <DriveImage
                    photo={photo}
                    sizePx={thumbSize}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />

                  {/* Centered translucent Play button + bottom-right duration for Videos matching Screen 2 */}
                  {isVideo && (
                    <>
                      <span
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        aria-hidden="true"
                      >
                        <span className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center text-white">
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </span>
                      </span>
                      {photo.durationMillis ? (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-medium tabular-nums">
                          {formatDuration(photo.durationMillis)}
                        </span>
                      ) : null}
                    </>
                  )}

                  {/* Subtle account color dot when viewing All Accounts */}
                  {selectedAccount === 'all' && accounts.length > 1 && (
                    <span
                      className="absolute bottom-1.5 left-1.5 w-2 h-2 rounded-full ring-1 ring-white/90"
                      style={{ backgroundColor: photo.accountColor }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
