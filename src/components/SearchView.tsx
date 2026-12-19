import { Calendar, Folder, Search as SearchIcon, X } from 'lucide-react';
import type {
  AppLanguage,
  DrivePhoto,
  LinkedAccount,
  TimeBucketKey,
} from '../types/gallery';
import { COPY } from '../utils/i18n';
import {
  buildAccountAlbums,
  buildFolderAlbums,
  buildTimeBuckets,
  filterPhotos,
  formatDuration,
  groupPhotosByDate,
} from '../utils/photoLogic';
import { DriveImage } from './DriveImage';

interface SearchViewProps {
  photos: DrivePhoto[];
  accounts: LinkedAccount[];
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onOpenAccountAlbum: (email: string) => void;
  onOpenFolderAlbum: (folderName: string) => void;
  onSelectTimeBucket: (bucket: Exclude<TimeBucketKey, 'older'>) => void;
  onSeeAllAlbums: () => void;
  onOpenPhoto: (photo: DrivePhoto) => void;
  favouriteKeys: Set<string>;
  hiddenKeys: Set<string>;
  language: AppLanguage;
}

export function SearchView({
  photos,
  accounts,
  searchQuery,
  onSearchQueryChange,
  onOpenAccountAlbum,
  onOpenFolderAlbum,
  onSelectTimeBucket,
  onSeeAllAlbums,
  onOpenPhoto,
  favouriteKeys,
  hiddenKeys,
  language,
}: SearchViewProps) {
  const t = COPY[language];
  const trimmed = searchQuery.trim();

  const matchingPhotos = trimmed
    ? filterPhotos(photos, {
        accountEmail: 'all',
        libraryFilter: 'all',
        searchQuery: trimmed,
        favouriteKeys,
        hiddenKeys,
      })
    : [];

  const groupedMatches = groupPhotosByDate(matchingPhotos, Date.now(), language);
  const folderCards = buildFolderAlbums(photos).slice(0, 3);
  const accountCards = buildAccountAlbums(photos, accounts).slice(0, 3);
  const timeBuckets = buildTimeBuckets(photos);

  const timeLabels: Record<Exclude<TimeBucketKey, 'older'>, string> = {
    today: t.today,
    last_week: t.lastWeek,
    last_month: t.lastMonth,
  };

  return (
    <div className="px-4 sm:px-6 py-3 space-y-6 pb-24 lg:pb-8">
      {/* Search Input matching right reference screen */}
      <div className="relative">
        <SearchIcon
          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchQueryChange('')}
            aria-label={t.clearFilters}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Search Results */}
      {trimmed ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {matchingPhotos.length} {t.itemsUnit}
          </p>
          {matchingPhotos.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.noFilterMatches}
              </p>
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className="text-xs font-medium text-[#5B77E6] dark:text-indigo-300 hover:underline min-h-[36px]"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : (
            groupedMatches.map((group) => (
              <section key={group.dateKey} className="space-y-1.5">
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {group.label}
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-1 sm:gap-1.5">
                  {group.photos.map((photo) => (
                    <button
                      key={photo.key}
                      type="button"
                      onClick={() => onOpenPhoto(photo)}
                      className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800 rounded-md focus-visible:outline-2 focus-visible:outline-blue-600"
                      aria-label={photo.name}
                    >
                      <DriveImage
                        photo={photo}
                        sizePx={400}
                        className="w-full h-full object-cover"
                      />
                      {photo.mediaType === 'video' && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-medium tabular-nums">
                          {formatDuration(photo.durationMillis)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Place / Drive Folders section matching reference */}
          {folderCards.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t.byFolder}
                </h2>
                <button
                  type="button"
                  onClick={onSeeAllAlbums}
                  className="text-xs font-medium text-[#5B77E6] dark:text-indigo-300 hover:underline min-h-[36px] px-1"
                >
                  {t.seeAll}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:max-w-xl">
                {folderCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => card.folderName && onOpenFolderAlbum(card.folderName)}
                    className="text-left group focus-visible:outline-2 focus-visible:outline-blue-600 rounded-xl"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                      {card.coverPhoto ? (
                        <DriveImage
                          photo={card.coverPhoto}
                          sizePx={360}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Folder className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-1.5 truncate">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {card.count}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Time section matching reference */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.byTime}
              </h2>
              <button
                type="button"
                onClick={() => onSelectTimeBucket('last_month')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline min-h-[36px] px-1"
              >
                {t.seeAll}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:max-w-xl">
              {timeBuckets.map((bucket) => (
                <button
                  key={bucket.key}
                  type="button"
                  onClick={() => onSelectTimeBucket(bucket.key)}
                  className="text-left group focus-visible:outline-2 focus-visible:outline-blue-600 rounded-xl"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {bucket.coverPhoto ? (
                      <DriveImage
                        photo={bucket.coverPhoto}
                        sizePx={360}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Calendar className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-1.5 truncate">
                    {timeLabels[bucket.key]}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {bucket.count}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Gmail Accounts quick cards */}
          {accountCards.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t.byAccount}
                </h2>
                <button
                  type="button"
                  onClick={onSeeAllAlbums}
                  className="text-xs font-medium text-[#5B77E6] dark:text-indigo-300 hover:underline min-h-[36px] px-1"
                >
                  {t.seeAll}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:max-w-xl">
                {accountCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => card.accountEmail && onOpenAccountAlbum(card.accountEmail)}
                    className="text-left group focus-visible:outline-2 focus-visible:outline-blue-600 rounded-xl"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                      {card.coverPhoto ? (
                        <DriveImage
                          photo={card.coverPhoto}
                          sizePx={360}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 p-2 text-center">
                          {card.title}
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-1.5 truncate">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {card.count}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
