import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Cloud,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Menu,
  Plus,
  RefreshCw,
  Search as SearchIcon,
  User,
  Users,
} from 'lucide-react';
import type {
  BackupSettings,
  DrivePhoto,
  GallerySettings,
  GalleryTab,
  LibraryFilter,
  LinkedAccount,
  MediaTypeFilter,
  TimeBucketKey,
} from './types/gallery';
import { COPY } from './utils/i18n';
import {
  filterPhotos,
  formatAuthErrorMessage,
  getAccountAccentColor,
  mergeAndSortPhotos,
} from './utils/photoLogic';
import { mergePresetAccountsMeta } from './utils/presetAccounts';
import {
  getAccountAccessToken,
  googleSignIn,
  initAuth,
  logoutAll,
  removeAccountAccessToken,
} from './services/driveAuth';
import { DriveAuthExpiredError, fetchAccountDrivePhotos } from './services/driveApi';
import { SignedOutLanding } from './components/SignedOutLanding';
import { NavigationDrawer } from './components/NavigationDrawer';
import { PhotosView } from './components/PhotosView';
import { AlbumsView } from './components/AlbumsView';
import { AccountsView } from './components/AccountsView';
import { StorageView } from './components/StorageView';
import { BackupView } from './components/BackupView';
import { SearchView } from './components/SearchView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { UploadModal } from './components/UploadModal';
import { SettingsModal } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';
import { GalleryMark } from './components/GalleryMark';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEYS = {
  settings: 'drivegallery_settings_v1',
  backup: 'drivegallery_backup_v1',
  accountsMeta: 'drivegallery_accounts_meta_v1',
  presetsSeeded: 'drivegallery_presets_seeded_v1',
  favourites: 'drivegallery_favourites_v1',
  hidden: 'drivegallery_hidden_v1',
  downloads: 'drivegallery_downloads_v1',
};

interface SavedAccountMeta {
  email: string;
  displayName: string;
  photoURL?: string;
  colorHex: string;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [settings, setSettings] = useState<GallerySettings>(() =>
    loadJson<GallerySettings>(STORAGE_KEYS.settings, {
      theme: 'light',
      language: 'en',
      gridDensity: 'compact',
      highResPreviews: true,
    })
  );
  const [backupSettings, setBackupSettings] = useState<BackupSettings>(() =>
    loadJson<BackupSettings>(STORAGE_KEYS.backup, {
      autoBackup: true,
      networkMode: 'wifi_only',
      mediaScope: 'photos_and_videos',
      enabledAccountEmails: [],
      selectedFolders: [],
    })
  );
  const [savedAccountsMeta, setSavedAccountsMeta] = useState<SavedAccountMeta[]>(() => {
    const existing = loadJson<SavedAccountMeta[]>(STORAGE_KEYS.accountsMeta, []);
    try {
      const alreadySeeded = localStorage.getItem(STORAGE_KEYS.presetsSeeded) === '1';
      if (!alreadySeeded) {
        const merged = mergePresetAccountsMeta(existing, getAccountAccentColor);
        localStorage.setItem(STORAGE_KEYS.presetsSeeded, '1');
        localStorage.setItem(STORAGE_KEYS.accountsMeta, JSON.stringify(merged));
        return merged;
      }
    } catch {
      return mergePresetAccountsMeta(existing, getAccountAccentColor);
    }
    return existing;
  });
  const [favouriteKeys, setFavouriteKeys] = useState<Set<string>>(
    () => new Set(loadJson<string[]>(STORAGE_KEYS.favourites, []))
  );
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(
    () => new Set(loadJson<string[]>(STORAGE_KEYS.hidden, []))
  );
  const [downloadedKeys, setDownloadedKeys] = useState<Set<string>>(
    () => new Set(loadJson<string[]>(STORAGE_KEYS.downloads, []))
  );
  const [localTrashKeys, setLocalTrashKeys] = useState<Set<string>>(() => new Set());

  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const photosByAccountRef = useRef<Map<string, DrivePhoto[]>>(new Map());
  const [allPhotos, setAllPhotos] = useState<DrivePhoto[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<GalleryTab>('photos');
  const [selectedAccount, setSelectedAccount] = useState<string | 'all'>('all');
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaTypeFilter>('all');
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all');
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [timeBucketFilter, setTimeBucketFilter] = useState<Exclude<TimeBucketKey, 'older'> | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activePhotoKey, setActivePhotoKey] = useState<string | null>(null);

  const t = COPY[settings.language];

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#020617' : '#6883E8');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.backup, JSON.stringify(backupSettings));
    } catch {
      // ignore
    }
  }, [backupSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favourites, JSON.stringify(Array.from(favouriteKeys)));
    } catch {
      // ignore
    }
  }, [favouriteKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.hidden, JSON.stringify(Array.from(hiddenKeys)));
    } catch {
      // ignore
    }
  }, [hiddenKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.downloads, JSON.stringify(Array.from(downloadedKeys)));
    } catch {
      // ignore
    }
  }, [downloadedKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.accountsMeta, JSON.stringify(savedAccountsMeta));
    } catch {
      // ignore
    }
  }, [savedAccountsMeta]);

  useEffect(() => {
    const unsubscribe = initAuth(
      () => {
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        photosByAccountRef.current.clear();
        setAllPhotos([]);
        setAccounts([]);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const recomputeMergedPhotos = useCallback(() => {
    const lists = Array.from(photosByAccountRef.current.values());
    setAllPhotos(mergeAndSortPhotos(lists));
  }, []);

  const syncAccountPhotos = useCallback(
    async (
      account: Pick<LinkedAccount, 'email' | 'displayName' | 'colorHex'>,
      accessToken: string
    ) => {
      setAccounts((prev) =>
        prev.map((a) =>
          a.email.toLowerCase() === account.email.toLowerCase()
            ? { ...a, status: 'loading', errorMessage: undefined }
            : a
        )
      );

      try {
        const { photos, storageQuota } = await fetchAccountDrivePhotos(account, accessToken, {
          onBatch: (soFar) => {
            photosByAccountRef.current.set(account.email.toLowerCase(), soFar);
            recomputeMergedPhotos();
            const batchActive = soFar.filter((p) => !p.trashed);
            const batchPhotos = batchActive.filter((p) => p.mediaType === 'image').length;
            const batchVideos = batchActive.filter((p) => p.mediaType === 'video').length;
            setAccounts((prev) =>
              prev.map((a) =>
                a.email.toLowerCase() === account.email.toLowerCase()
                  ? { ...a, photoCount: batchPhotos, videoCount: batchVideos }
                  : a
              )
            );
          },
        });
        photosByAccountRef.current.set(account.email.toLowerCase(), photos);
        recomputeMergedPhotos();

        const activeItems = photos.filter((p) => !p.trashed);
        const photoCount = activeItems.filter((p) => p.mediaType === 'image').length;
        const videoCount = activeItems.filter((p) => p.mediaType === 'video').length;

        setAccounts((prev) =>
          prev.map((a) =>
            a.email.toLowerCase() === account.email.toLowerCase()
              ? {
                  ...a,
                  status: 'connected',
                  photoCount,
                  videoCount,
                  storageQuota,
                  lastSyncedAt: Date.now(),
                  errorMessage: undefined,
                }
              : a
          )
        );
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          setAccounts((prev) =>
            prev.map((a) =>
              a.email.toLowerCase() === account.email.toLowerCase()
                ? { ...a, status: 'expired' }
                : a
            )
          );
          if (accounts.length <= 1) {
            setAuthNotice(t.sessionExpiredBanner);
          }
        } else {
          const msg = err instanceof Error ? err.message : 'Unable to fetch Drive media';
          setSyncError(msg);
          setAccounts((prev) =>
            prev.map((a) =>
              a.email.toLowerCase() === account.email.toLowerCase()
                ? { ...a, status: 'error', errorMessage: msg }
                : a
            )
          );
        }
      }
    },
    [accounts.length, recomputeMergedPhotos, t.sessionExpiredBanner]
  );

  const upsertAndSyncAccount = useCallback(
    async (authResult: NonNullable<Awaited<ReturnType<typeof googleSignIn>>>) => {
      const emailLower = authResult.email.toLowerCase();

      let resolvedColor = getAccountAccentColor(0);
      setSavedAccountsMeta((prev) => {
        const existingIdx = prev.findIndex((m) => m.email.toLowerCase() === emailLower);
        if (existingIdx >= 0) {
          resolvedColor = prev[existingIdx].colorHex;
          const updated = [...prev];
          updated[existingIdx] = {
            email: authResult.email,
            displayName: authResult.displayName,
            photoURL: authResult.photoURL,
            colorHex: resolvedColor,
          };
          return updated;
        }
        resolvedColor = getAccountAccentColor(prev.length);
        return [
          ...prev,
          {
            email: authResult.email,
            displayName: authResult.displayName,
            photoURL: authResult.photoURL,
            colorHex: resolvedColor,
          },
        ];
      });

      setAccounts((prev) => {
        const map = new Map<string, LinkedAccount>();
        for (const meta of savedAccountsMeta) {
          const accItems = photosByAccountRef.current.get(meta.email.toLowerCase()) ?? [];
          const activeItems = accItems.filter((p) => !p.trashed);
          map.set(meta.email.toLowerCase(), {
            email: meta.email,
            displayName: meta.displayName,
            photoURL: meta.photoURL,
            colorHex: meta.colorHex,
            status: getAccountAccessToken(meta.email) ? 'connected' : 'expired',
            photoCount: activeItems.filter((p) => p.mediaType === 'image').length,
            videoCount: activeItems.filter((p) => p.mediaType === 'video').length,
          });
        }
        for (const existing of prev) {
          map.set(existing.email.toLowerCase(), existing);
        }
        const existingItem = map.get(emailLower);
        const colorHex = existingItem?.colorHex ?? resolvedColor;
        map.set(emailLower, {
          email: authResult.email,
          displayName: authResult.displayName,
          photoURL: authResult.photoURL,
          colorHex,
          status: 'loading',
          photoCount: existingItem?.photoCount ?? 0,
          videoCount: existingItem?.videoCount ?? 0,
          storageQuota: existingItem?.storageQuota,
        });
        resolvedColor = colorHex;
        return Array.from(map.values());
      });

      setSyncError(null);
      await syncAccountPhotos(
        {
          email: authResult.email,
          displayName: authResult.displayName,
          colorHex: resolvedColor,
        },
        authResult.accessToken
      );
    },
    [savedAccountsMeta, syncAccountPhotos]
  );

  const handleInitialLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setNeedsAuth(false);
        await upsertAndSyncAccount(result);
      }
    } catch (err) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      setAuthNotice(formatAuthErrorMessage(err, hostname, settings.language));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAddGmail = async () => {
    setIsAddingAccount(true);
    setSyncError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        await upsertAndSyncAccount(result);
      }
    } catch (err) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      setSyncError(formatAuthErrorMessage(err, hostname, settings.language));
    } finally {
      setIsAddingAccount(false);
    }
  };

  const handleReconnectAccount = async (email: string, forceConsent = false) => {
    setIsAddingAccount(true);
    setSyncError(null);
    try {
      const result = await googleSignIn(email, forceConsent);
      if (result) {
        await upsertAndSyncAccount(result);
      }
    } catch (err) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      setSyncError(formatAuthErrorMessage(err, hostname, settings.language));
    } finally {
      setIsAddingAccount(false);
    }
  };

  const handleSyncSingleAccount = async (email: string) => {
    const acc = accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    const token = getAccountAccessToken(email);
    if (acc && token) {
      await syncAccountPhotos(acc, token);
    } else {
      await handleReconnectAccount(email);
    }
  };

  const handleUploadComplete = useCallback(
    (accountEmail: string, uploadedItem: DrivePhoto) => {
      const emailLower = accountEmail.toLowerCase();
      const existing = photosByAccountRef.current.get(emailLower) ?? [];
      photosByAccountRef.current.set(emailLower, [uploadedItem, ...existing]);
      recomputeMergedPhotos();
      setAccounts((prev) =>
        prev.map((a) =>
          a.email.toLowerCase() === emailLower
            ? {
                ...a,
                photoCount: a.photoCount + (uploadedItem.mediaType === 'image' ? 1 : 0),
                videoCount: a.videoCount + (uploadedItem.mediaType === 'video' ? 1 : 0),
              }
            : a
        )
      );
    },
    [recomputeMergedPhotos]
  );

  const handleRemoveAccount = async (email: string) => {
    const emailLower = email.toLowerCase();
    removeAccountAccessToken(email);
    photosByAccountRef.current.delete(emailLower);
    recomputeMergedPhotos();

    setSavedAccountsMeta((prev) => prev.filter((a) => a.email.toLowerCase() !== emailLower));
    const remaining = accounts.filter((a) => a.email.toLowerCase() !== emailLower);
    setAccounts(remaining);

    if (selectedAccount.toLowerCase() === emailLower) {
      setSelectedAccount('all');
    }

    if (remaining.length === 0) {
      await logoutAll();
      setNeedsAuth(true);
    }
  };

  const handleRefreshAll = async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const tasks = accounts.map(async (acc) => {
        const token = getAccountAccessToken(acc.email);
        if (token) {
          await syncAccountPhotos(acc, token);
        }
      });
      await Promise.all(tasks);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOutAll = async () => {
    photosByAccountRef.current.clear();
    setAllPhotos([]);
    setAccounts([]);
    setSelectedAccount('all');
    await logoutAll();
    setNeedsAuth(true);
  };

  const toggleFavourite = (photoKey: string) => {
    setFavouriteKeys((prev) => {
      const next = new Set(prev);
      if (next.has(photoKey)) next.delete(photoKey);
      else next.add(photoKey);
      return next;
    });
  };

  const handleTrashed = (photoKey: string, movedInDrive: boolean) => {
    if (movedInDrive) {
      for (const [email, list] of photosByAccountRef.current.entries()) {
        const idx = list.findIndex((p) => p.key === photoKey);
        if (idx >= 0) {
          const updated = [...list];
          updated[idx] = { ...updated[idx], trashed: true };
          photosByAccountRef.current.set(email, updated);
        }
      }
      recomputeMergedPhotos();
    } else {
      setLocalTrashKeys((prev) => new Set(prev).add(photoKey));
    }
    setActivePhotoKey(null);
  };

  const effectivePhotos = useMemo(() => {
    if (localTrashKeys.size === 0) return allPhotos;
    return allPhotos.map((p) => (localTrashKeys.has(p.key) ? { ...p, trashed: true } : p));
  }, [allPhotos, localTrashKeys]);

  const filteredPhotos = useMemo(
    () =>
      filterPhotos(effectivePhotos, {
        accountEmail: selectedAccount,
        libraryFilter,
        mediaTypeFilter,
        folderFilter,
        timeBucket: timeBucketFilter,
        favouriteKeys,
        hiddenKeys,
        downloadedKeys,
      }),
    [
      effectivePhotos,
      selectedAccount,
      libraryFilter,
      mediaTypeFilter,
      folderFilter,
      timeBucketFilter,
      favouriteKeys,
      hiddenKeys,
      downloadedKeys,
    ]
  );

  const availableFolders = useMemo(() => {
    const set = new Set<string>();
    for (const p of effectivePhotos) {
      if (!p.trashed && p.folderName) set.add(p.folderName);
    }
    return Array.from(set);
  }, [effectivePhotos]);

  const activePhotoIndex = useMemo(
    () => (activePhotoKey ? filteredPhotos.findIndex((p) => p.key === activePhotoKey) : -1),
    [activePhotoKey, filteredPhotos]
  );
  const activePhoto = activePhotoIndex >= 0 ? filteredPhotos[activePhotoIndex] : null;
  const isAnyAccountLoading = isSyncing || accounts.some((a) => a.status === 'loading');

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9FF] dark:bg-slate-950 text-slate-600 dark:text-slate-300 gap-3">
        <GalleryMark className="w-14 h-12 animate-pulse" />
        <p className="text-sm font-medium">{t.checkingSession}</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <>
        <SignedOutLanding
          onSignIn={handleInitialLogin}
          isSigningIn={isLoggingIn}
          notice={authNotice}
          savedEmails={savedAccountsMeta.map((m) => m.email)}
          language={settings.language}
          theme={settings.theme}
          onToggleLanguage={() =>
            setSettings((s) => ({ ...s, language: s.language === 'en' ? 'hi' : 'en' }))
          }
          onToggleTheme={() =>
            setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
          }
        />
        <OfflineIndicator language={settings.language} />
      </>
    );
  }

  const clearSubFilters = () => {
    setLibraryFilter('all');
    setMediaTypeFilter('all');
    setFolderFilter(null);
    setTimeBucketFilter(null);
  };

  const isHomeRoot = activeTab === 'photos';
  const subScreenTitle =
    activeTab === 'albums'
      ? t.albumsTab
      : activeTab === 'accounts'
      ? t.googleAccounts
      : activeTab === 'storage'
      ? t.storageTitle
      : activeTab === 'backup'
      ? t.backupAndSync
      : t.searchPlaceholder.split(' ')[0];

  return (
    <div className="min-h-dvh flex bg-[#F8F9FF] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Drawer (Mobile Slide-Out + Desktop Persistent Sidebar) */}
      <NavigationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        accounts={accounts}
        activeTab={activeTab}
        mediaTypeFilter={mediaTypeFilter}
        libraryFilter={libraryFilter}
        onNavigateHome={() => {
          clearSubFilters();
          setSelectedAccount('all');
          setActiveTab('photos');
        }}
        onNavigateMediaType={(mt) => {
          clearSubFilters();
          setMediaTypeFilter(mt);
          setActiveTab('photos');
        }}
        onNavigateTab={(tab) => setActiveTab(tab)}
        onSelectLibraryFilter={(f) => {
          clearSubFilters();
          setLibraryFilter(f);
          setActiveTab('photos');
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        language={settings.language}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top App Bar matching Screens 2, 4, 6, 8 */}
        <header className="sticky top-0 z-30 pt-safe min-h-14 px-3 sm:px-6 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {isHomeRoot ? (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('photos')}
                className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Back to gallery"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

            {isHomeRoot ? (
              <div className="flex items-center gap-2 lg:hidden">
                <GalleryMark className="w-7 h-6" />
                <span className="font-display text-base font-bold tracking-tight">
                  {t.brandName}
                </span>
              </div>
            ) : (
              <h1 className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
                {subScreenTitle}
              </h1>
            )}

            {isHomeRoot && (
              <h1 className="hidden lg:block font-display text-lg font-bold tracking-tight">
                {t.brandName}
              </h1>
            )}
          </div>

          {/* Desktop Navigation Strip */}
          <nav
            className="hidden lg:flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl"
            aria-label="Primary sections"
          >
            {(
              [
                { id: 'photos', label: t.galleryTab, icon: ImageIcon },
                { id: 'albums', label: t.albumsTab, icon: FolderOpen },
                { id: 'accounts', label: t.accounts, icon: Users },
                { id: 'storage', label: t.storageTitle, icon: HardDrive },
                { id: 'backup', label: t.backupTab, icon: Cloud },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-[#536FE0] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons matching Screen 2 (Search + Sync/Bell + Desktop Upload) */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="hidden lg:flex min-h-[36px] px-3.5 mr-1 rounded-xl bg-gradient-to-r from-[#8DA4F2] to-[#6883E8] text-white text-xs font-semibold items-center gap-1.5 shadow-xs hover:brightness-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t.uploadNow}</span>
            </button>

            <PWAInstallButton language={settings.language} variant="icon" />

            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${
                activeTab === 'search' ? 'text-[#6380E8]' : ''
              }`}
              aria-label="Search"
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isAnyAccountLoading}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              aria-label={t.syncNow}
            >
              {isAnyAccountLoading ? (
                <RefreshCw className="w-5 h-5 animate-spin text-[#6380E8]" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </button>
          </div>
        </header>

        {syncError && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-3 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-semibold underline shrink-0"
            >
              {t.close}
            </button>
          </div>
        )}

        <main className="flex-1">
          {activeTab === 'photos' && (
            <PhotosView
              allMedia={effectivePhotos}
              photos={filteredPhotos}
              accounts={accounts}
              selectedAccount={selectedAccount}
              onSelectAccount={setSelectedAccount}
              mediaTypeFilter={mediaTypeFilter}
              onSelectMediaTypeFilter={setMediaTypeFilter}
              libraryFilter={libraryFilter}
              onSelectLibraryFilter={setLibraryFilter}
              folderFilter={folderFilter}
              timeBucketFilter={timeBucketFilter}
              onClearSubFilters={clearSubFilters}
              onOpenPhoto={(p) => setActivePhotoKey(p.key)}
              onOpenStorage={() => setActiveTab('storage')}
              onAddGmail={handleAddGmail}
              onOpenUpload={() => setUploadModalOpen(true)}
              onReconnectAccount={handleReconnectAccount}
              isLoading={isAnyAccountLoading}
              isAddingAccount={isAddingAccount}
              favouriteKeys={favouriteKeys}
              gridDensity={settings.gridDensity}
              highResPreviews={settings.highResPreviews}
              language={settings.language}
            />
          )}

          {activeTab === 'albums' && (
            <AlbumsView
              photos={effectivePhotos}
              accounts={accounts}
              onOpenAccountAlbum={(email) => {
                clearSubFilters();
                setSelectedAccount(email);
                setActiveTab('photos');
              }}
              onOpenFolderAlbum={(folder) => {
                clearSubFilters();
                setSelectedAccount('all');
                setFolderFilter(folder);
                setActiveTab('photos');
              }}
              language={settings.language}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsView
              accounts={accounts}
              onAddAccount={handleAddGmail}
              onReconnectAccount={handleReconnectAccount}
              onSyncAccount={handleSyncSingleAccount}
              onRemoveAccount={handleRemoveAccount}
              onOpenAccountPhotos={(email) => {
                clearSubFilters();
                setSelectedAccount(email);
                setActiveTab('photos');
              }}
              isAddingAccount={isAddingAccount}
              language={settings.language}
            />
          )}

          {activeTab === 'storage' && (
            <StorageView
              accounts={accounts}
              photos={effectivePhotos}
              onOpenAccountPhotos={(email) => {
                clearSubFilters();
                setSelectedAccount(email);
                setActiveTab('photos');
              }}
              language={settings.language}
            />
          )}

          {activeTab === 'backup' && (
            <BackupView
              settings={backupSettings}
              onUpdateSettings={(patch) => setBackupSettings((b) => ({ ...b, ...patch }))}
              accounts={accounts}
              availableFolders={availableFolders}
              onOpenUpload={() => setUploadModalOpen(true)}
              onOpenAccounts={() => setActiveTab('accounts')}
              language={settings.language}
            />
          )}

          {activeTab === 'search' && (
            <SearchView
              photos={effectivePhotos}
              accounts={accounts}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              onOpenAccountAlbum={(email) => {
                clearSubFilters();
                setSelectedAccount(email);
                setActiveTab('photos');
              }}
              onOpenFolderAlbum={(folder) => {
                clearSubFilters();
                setSelectedAccount('all');
                setFolderFilter(folder);
                setActiveTab('photos');
              }}
              onSelectTimeBucket={(bucket) => {
                clearSubFilters();
                setTimeBucketFilter(bucket);
                setActiveTab('photos');
              }}
              onSeeAllAlbums={() => setActiveTab('albums')}
              onOpenPhoto={(p) => setActivePhotoKey(p.key)}
              favouriteKeys={favouriteKeys}
              hiddenKeys={hiddenKeys}
              language={settings.language}
            />
          )}
        </main>
      </div>

      {/* Bottom 5-Slot Phone Navigation with Center Floating + Upload Button matching Screen 2 */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe min-h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 grid grid-cols-5 items-center px-1"
        aria-label="Bottom navigation"
      >
        <button
          type="button"
          onClick={() => setActiveTab('photos')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'photos'
              ? 'text-[#6380E8] dark:text-indigo-300'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <ImageIcon className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t.galleryTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('albums')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'albums'
              ? 'text-[#6380E8] dark:text-indigo-300'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <FolderOpen className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t.albumsTab}</span>
        </button>

        {/* Center Floating + Upload Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            aria-label={t.uploadToCloud}
            className="-mt-5 w-13 h-13 rounded-full bg-gradient-to-br from-[#94ABF6] to-[#6581E8] text-white shadow-lg shadow-indigo-500/30 flex items-center justify-center active:scale-95 transition-transform ring-4 ring-white dark:ring-slate-900"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'backup'
              ? 'text-[#6380E8] dark:text-indigo-300'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Cloud className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t.backupTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'accounts' || activeTab === 'storage'
              ? 'text-[#6380E8] dark:text-indigo-300'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t.accountTab}</span>
        </button>
      </nav>

      {/* Modals & Viewer */}
      {activePhoto && (
        <PhotoLightbox
          photo={activePhoto}
          hasPrev={activePhotoIndex > 0}
          hasNext={activePhotoIndex < filteredPhotos.length - 1}
          onPrev={() => setActivePhotoKey(filteredPhotos[activePhotoIndex - 1].key)}
          onNext={() => setActivePhotoKey(filteredPhotos[activePhotoIndex + 1].key)}
          onClose={() => setActivePhotoKey(null)}
          isFavourite={favouriteKeys.has(activePhoto.key) || activePhoto.driveStarred}
          onToggleFavourite={toggleFavourite}
          onDownloaded={(k) => setDownloadedKeys((prev) => new Set(prev).add(k))}
          onTrashed={handleTrashed}
          language={settings.language}
        />
      )}

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        accounts={accounts}
        defaultAccountEmail={selectedAccount}
        onUploadComplete={handleUploadComplete}
        onReconnectAccount={handleReconnectAccount}
        language={settings.language}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
        onResetLocalPrefs={() => {
          setFavouriteKeys(new Set());
          setHiddenKeys(new Set());
          setDownloadedKeys(new Set());
        }}
        onSignOutAll={handleSignOutAll}
      />

      <HelpModal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        language={settings.language}
      />

      <OfflineIndicator language={settings.language} />
    </div>
  );
}
