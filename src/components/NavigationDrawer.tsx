import {
  ChevronDown,
  Cloud,
  Download,
  Film,
  Folder,
  FolderOpen,
  Heart,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  GalleryTab,
  LibraryFilter,
  LinkedAccount,
  MediaTypeFilter,
} from '../types/gallery';
import { COPY } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: LinkedAccount[];
  activeTab: GalleryTab;
  mediaTypeFilter: MediaTypeFilter;
  libraryFilter: LibraryFilter;
  onNavigateHome: () => void;
  onNavigateMediaType: (mt: MediaTypeFilter) => void;
  onNavigateTab: (tab: GalleryTab) => void;
  onSelectLibraryFilter: (filter: LibraryFilter) => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  language: AppLanguage;
}

export function NavigationDrawer({
  isOpen,
  onClose,
  accounts,
  activeTab,
  mediaTypeFilter,
  libraryFilter,
  onNavigateHome,
  onNavigateMediaType,
  onNavigateTab,
  onSelectLibraryFilter,
  onOpenSettings,
  onOpenHelp,
  language,
}: NavigationDrawerProps) {
  const t = COPY[language];
  const primaryAccount = accounts[0];
  const initial = primaryAccount?.displayName?.[0]?.toUpperCase() || primaryAccount?.email?.[0]?.toUpperCase() || 'M';

  const isHomeActive =
    activeTab === 'photos' && mediaTypeFilter === 'all' && libraryFilter === 'all';
  const isPhotosActive =
    activeTab === 'photos' && mediaTypeFilter === 'image' && libraryFilter === 'all';
  const isVideosActive =
    activeTab === 'photos' && mediaTypeFilter === 'video' && libraryFilter === 'all';

  const itemClass = (active: boolean) =>
    `w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3.5 text-sm font-medium transition-colors ${
      active
        ? 'bg-[#EEF1FF] dark:bg-indigo-950/60 text-[#536FE0] dark:text-indigo-300'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
    }`;

  const drawerContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 pt-safe pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* Top Profile Header matching Screen 3 */}
      <div className="px-4 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onNavigateTab('accounts');
            onClose();
          }}
          className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          {primaryAccount?.photoURL ? (
            <img
              src={primaryAccount.photoURL}
              alt={primaryAccount.displayName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#B4BEF9] text-[#3B4FA8] font-display font-bold flex items-center justify-center shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">
              {primaryAccount?.displayName || t.brandName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {primaryAccount?.email || ''}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onClose}
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={t.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Menu Links matching Screen 3 */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="Sidebar menu">
        <button
          type="button"
          onClick={() => {
            onNavigateHome();
            onClose();
          }}
          className={itemClass(isHomeActive)}
        >
          <Home className="w-[18px] h-[18px]" />
          <span>{t.home}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateMediaType('image');
            onClose();
          }}
          className={itemClass(isPhotosActive)}
        >
          <ImageIcon className="w-[18px] h-[18px]" />
          <span>{t.allPhotos}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateMediaType('video');
            onClose();
          }}
          className={itemClass(isVideosActive)}
        >
          <Film className="w-[18px] h-[18px]" />
          <span>{t.allVideos}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateTab('albums');
            onClose();
          }}
          className={itemClass(activeTab === 'albums')}
        >
          <FolderOpen className="w-[18px] h-[18px]" />
          <span>{t.albumsTab}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateTab('accounts');
            onClose();
          }}
          className={itemClass(activeTab === 'accounts')}
        >
          <Users className="w-[18px] h-[18px]" />
          <span className="flex-1 text-left">{t.accounts}</span>
          <span className="text-xs text-slate-400 tabular-nums">{accounts.length}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateTab('storage');
            onClose();
          }}
          className={itemClass(activeTab === 'storage')}
        >
          <Folder className="w-[18px] h-[18px]" />
          <span>{t.storage}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateTab('backup');
            onClose();
          }}
          className={itemClass(activeTab === 'backup')}
        >
          <Cloud className="w-[18px] h-[18px]" />
          <span>{t.backupAndSync}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter('downloads');
            onClose();
          }}
          className={itemClass(activeTab === 'photos' && libraryFilter === 'downloads')}
        >
          <Download className="w-[18px] h-[18px]" />
          <span>{t.downloads}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter('favourites');
            onClose();
          }}
          className={itemClass(activeTab === 'photos' && libraryFilter === 'favourites')}
        >
          <Heart className="w-[18px] h-[18px]" />
          <span>{t.favorites}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter('trash');
            onClose();
          }}
          className={itemClass(activeTab === 'photos' && libraryFilter === 'trash')}
        >
          <Trash2 className="w-[18px] h-[18px]" />
          <span>{t.trash}</span>
        </button>

        <div className="my-2 border-t border-slate-100 dark:border-slate-800" />

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className={itemClass(false)}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span>{t.settings}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenHelp();
            onClose();
          }}
          className={itemClass(false)}
        >
          <HelpCircle className="w-[18px] h-[18px]" />
          <span>{t.helpAndFeedback}</span>
        </button>

        <div className="pt-2">
          <PWAInstallButton
            language={language}
            variant="drawer"
            onAfterTrigger={onClose}
          />
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-72 shrink-0 border-r border-slate-100 dark:border-slate-800 h-screen sticky top-0">
        {drawerContent}
      </aside>

      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={t.brandName}
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10 overflow-hidden">
            {drawerContent}
          </aside>
        </div>
      )}
    </>
  );
}
