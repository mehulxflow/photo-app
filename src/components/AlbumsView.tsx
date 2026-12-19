import { Folder, Mail } from 'lucide-react';
import type { AppLanguage, DrivePhoto, LinkedAccount } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { buildAccountAlbums, buildFolderAlbums } from '../utils/photoLogic';
import { DriveImage } from './DriveImage';

interface AlbumsViewProps {
  photos: DrivePhoto[];
  accounts: LinkedAccount[];
  onOpenAccountAlbum: (email: string) => void;
  onOpenFolderAlbum: (folderName: string) => void;
  language: AppLanguage;
}

export function AlbumsView({
  photos,
  accounts,
  onOpenAccountAlbum,
  onOpenFolderAlbum,
  language,
}: AlbumsViewProps) {
  const t = COPY[language];
  const accountAlbums = buildAccountAlbums(photos, accounts);
  const folderAlbums = buildFolderAlbums(photos);

  return (
    <div className="px-4 sm:px-6 py-4 space-y-7 pb-28 lg:pb-10">
      {/* Gmail Account Albums */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#6380E8]" />
            <span>{t.byAccount}</span>
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">{accountAlbums.length}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {accountAlbums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => album.accountEmail && onOpenAccountAlbum(album.accountEmail)}
              className="text-left group focus-visible:outline-2 focus-visible:outline-[#6380E8] rounded-2xl"
            >
              <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-800">
                {album.coverPhoto ? (
                  <DriveImage
                    photo={album.coverPhoto}
                    sizePx={440}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <Mail className="w-7 h-7" />
                  </div>
                )}
              </div>
              <div className="mt-2 px-0.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {album.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {album.count} {t.itemsUnit}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Drive Folder Albums */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Folder className="w-4 h-4 text-[#6380E8]" />
            <span>{t.byFolder}</span>
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">{folderAlbums.length}</span>
        </div>

        {folderAlbums.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.noMediaTitle}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {folderAlbums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => album.folderName && onOpenFolderAlbum(album.folderName)}
                className="text-left group focus-visible:outline-2 focus-visible:outline-[#6380E8] rounded-2xl"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-800">
                  {album.coverPhoto ? (
                    <DriveImage
                      photo={album.coverPhoto}
                      sizePx={440}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Folder className="w-7 h-7" />
                    </div>
                  )}
                </div>
                <div className="mt-2 px-0.5">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {album.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {album.count} · {album.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
