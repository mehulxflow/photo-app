import type {
  AlbumSummary,
  AppLanguage,
  DrivePhoto,
  LibraryFilter,
  LinkedAccount,
  MediaTypeFilter,
  PhotoGroup,
  TimeBucketKey,
  TimeBucketSummary,
} from '../types/gallery';

const ACCOUNT_COLORS = [
  '#6380E8', // Periwinkle Blue
  '#8B5CF6', // Soft Violet
  '#10B981', // Mint Emerald
  '#F59E0B', // Warm Amber
  '#EC4899', // Rose Pink
  '#0EA5E9', // Sky Blue
  '#EF4444', // Coral Red
  '#14B8A6', // Teal
  '#6366F1', // Indigo
  '#F97316', // Tangerine
  '#84CC16', // Lime Green
];

const MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_FULL_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_NAMES_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

export function makePhotoKey(accountEmail: string, fileId: string): string {
  return `${accountEmail.toLowerCase()}::${fileId}`;
}

export function getAccountAccentColor(index: number): string {
  return ACCOUNT_COLORS[Math.abs(index) % ACCOUNT_COLORS.length];
}

export function getShortEmailLabel(email: string): string {
  const [local] = email.split('@');
  if (!local) return email;
  return local.length > 16 ? `${local.slice(0, 14)}…` : local;
}

export function parseDriveTimestamp(value?: string): number {
  if (!value) return 0;
  const exifMatch = /^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/.exec(value);
  if (exifMatch) {
    const iso = `${exifMatch[1]}-${exifMatch[2]}-${exifMatch[3]}T${exifMatch[4]}:${exifMatch[5]}:${exifMatch[6]}`;
    const parsed = Date.parse(iso);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function getEffectiveTimestamp(
  photo: Pick<DrivePhoto, 'takenTime' | 'createdTime' | 'modifiedTime'>
): number {
  return (
    parseDriveTimestamp(photo.takenTime) ||
    parseDriveTimestamp(photo.createdTime) ||
    parseDriveTimestamp(photo.modifiedTime) ||
    0
  );
}

export function mergeAndSortPhotos(photoLists: DrivePhoto[][]): DrivePhoto[] {
  const map = new Map<string, DrivePhoto>();
  for (const list of photoLists) {
    for (const item of list) {
      map.set(item.key, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const diff = getEffectiveTimestamp(b) - getEffectiveTimestamp(a);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
}

function getStartOfLocalDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function formatDateHeader(
  epochMs: number,
  nowMs: number,
  lang: AppLanguage = 'en'
): string {
  if (!epochMs) {
    return lang === 'hi' ? 'अज्ञात तारीख' : 'Unknown Date';
  }
  const dayStart = getStartOfLocalDay(epochMs);
  const todayStart = getStartOfLocalDay(nowMs);
  const dayDiff = Math.round((todayStart - dayStart) / 86_400_000);

  if (dayDiff === 0) return lang === 'hi' ? 'आज' : 'Today';
  if (dayDiff === 1) return lang === 'hi' ? 'कल' : 'Yesterday';

  const d = new Date(epochMs);
  if (lang === 'hi') {
    return `${d.getDate()} ${MONTH_NAMES_HI[d.getMonth()]}, ${d.getFullYear()}`;
  }
  return `${d.getDate()} ${MONTH_NAMES_EN[d.getMonth()]}, ${d.getFullYear()}`;
}

export function formatTimeOfDay(epochMs: number): string {
  if (!epochMs) return '';
  const d = new Date(epochMs);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatMonthYearHeader(
  epochMs: number,
  nowMs: number,
  lang: AppLanguage = 'en'
): string {
  if (!epochMs) return lang === 'hi' ? 'अज्ञात तारीख' : 'Unknown Date';
  const dayStart = getStartOfLocalDay(epochMs);
  const todayStart = getStartOfLocalDay(nowMs);
  const dayDiff = Math.round((todayStart - dayStart) / 86_400_000);
  if (dayDiff === 0) return lang === 'hi' ? 'आज' : 'Today';
  if (dayDiff === 1) return lang === 'hi' ? 'कल' : 'Yesterday';

  const d = new Date(epochMs);
  const months = lang === 'hi' ? MONTH_NAMES_HI : MONTH_NAMES_FULL_EN;
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function groupPhotosByDate(
  photos: DrivePhoto[],
  nowMs: number = Date.now(),
  lang: AppLanguage = 'en'
): PhotoGroup[] {
  const groups = new Map<string, PhotoGroup>();

  for (const photo of photos) {
    const ts = getEffectiveTimestamp(photo);
    const d = ts ? new Date(ts) : null;
    const dateKey = d
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      : 'unknown';

    let existing = groups.get(dateKey);
    if (!existing) {
      existing = {
        dateKey,
        label: formatDateHeader(ts, nowMs, lang),
        photos: [],
      };
      groups.set(dateKey, existing);
    }
    existing.photos.push(photo);
  }

  return Array.from(groups.values());
}

export function getTimeBucket(epochMs: number, nowMs: number = Date.now()): TimeBucketKey {
  if (!epochMs) return 'older';
  const dayStart = getStartOfLocalDay(epochMs);
  const todayStart = getStartOfLocalDay(nowMs);
  const dayDiff = Math.floor((todayStart - dayStart) / 86_400_000);

  if (dayDiff <= 0) return 'today';
  if (dayDiff <= 7) return 'last_week';
  if (dayDiff <= 30) return 'last_month';
  return 'older';
}

export interface FilterPhotosOptions {
  accountEmail: string | 'all';
  libraryFilter: LibraryFilter;
  mediaTypeFilter?: MediaTypeFilter;
  searchQuery?: string;
  folderFilter?: string | null;
  timeBucket?: Exclude<TimeBucketKey, 'older'> | null;
  favouriteKeys: Set<string>;
  hiddenKeys: Set<string>;
  downloadedKeys?: Set<string>;
  nowMs?: number;
}

export function filterPhotos(photos: DrivePhoto[], options: FilterPhotosOptions): DrivePhoto[] {
  const query = (options.searchQuery || '').trim().toLowerCase();
  const nowMs = options.nowMs ?? Date.now();

  return photos.filter((photo) => {
    if (
      options.accountEmail !== 'all' &&
      photo.accountEmail.toLowerCase() !== options.accountEmail.toLowerCase()
    ) {
      return false;
    }

    if (options.mediaTypeFilter && options.mediaTypeFilter !== 'all') {
      if (photo.mediaType !== options.mediaTypeFilter) return false;
    }

    if (options.libraryFilter === 'trash') {
      if (!photo.trashed) return false;
    } else {
      if (photo.trashed) return false;

      const isHidden = options.hiddenKeys.has(photo.key);
      if (options.libraryFilter === 'hidden') {
        if (!isHidden) return false;
      } else {
        if (isHidden) return false;
      }

      if (options.libraryFilter === 'favourites') {
        const isFav = options.favouriteKeys.has(photo.key) || photo.driveStarred;
        if (!isFav) return false;
      }

      if (options.libraryFilter === 'downloads') {
        if (!options.downloadedKeys?.has(photo.key)) return false;
      }
    }

    if (options.folderFilter && photo.folderName !== options.folderFilter) {
      return false;
    }

    if (options.timeBucket) {
      const ts = getEffectiveTimestamp(photo);
      const bucket = getTimeBucket(ts, nowMs);
      if (options.timeBucket === 'today' && bucket !== 'today') return false;
      if (options.timeBucket === 'last_week' && bucket !== 'today' && bucket !== 'last_week')
        return false;
      if (options.timeBucket === 'last_month' && bucket === 'older') return false;
    }

    if (query) {
      const haystack =
        `${photo.name} ${photo.folderName} ${photo.accountEmail} ${photo.accountName} ${photo.mediaType}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function buildAccountAlbums(
  photos: DrivePhoto[],
  accounts: LinkedAccount[]
): AlbumSummary[] {
  return accounts.map((acc) => {
    const accountPhotos = photos.filter(
      (p) => !p.trashed && p.accountEmail.toLowerCase() === acc.email.toLowerCase()
    );
    return {
      id: `acc:${acc.email}`,
      title: getShortEmailLabel(acc.email),
      subtitle: acc.email,
      count: accountPhotos.length,
      coverPhoto: accountPhotos[0],
      accountEmail: acc.email,
    };
  });
}

export function buildFolderAlbums(photos: DrivePhoto[]): AlbumSummary[] {
  const folderMap = new Map<string, DrivePhoto[]>();
  for (const photo of photos) {
    if (photo.trashed) continue;
    const folder = photo.folderName || 'My Drive';
    const list = folderMap.get(folder) ?? [];
    list.push(photo);
    folderMap.set(folder, list);
  }

  return Array.from(folderMap.entries())
    .map(([folderName, list]) => {
      const uniqueEmails = new Set(list.map((p) => p.accountEmail));
      return {
        id: `folder:${folderName}`,
        title: folderName,
        subtitle:
          uniqueEmails.size > 1
            ? `${uniqueEmails.size} Gmail accounts`
            : list[0]?.accountEmail ?? 'Google Drive',
        count: list.length,
        coverPhoto: list[0],
        folderName,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export function buildTimeBuckets(
  photos: DrivePhoto[],
  nowMs: number = Date.now()
): TimeBucketSummary[] {
  const activePhotos = photos.filter((p) => !p.trashed);

  const todayPhotos: DrivePhoto[] = [];
  const weekPhotos: DrivePhoto[] = [];
  const monthPhotos: DrivePhoto[] = [];

  for (const photo of activePhotos) {
    const bucket = getTimeBucket(getEffectiveTimestamp(photo), nowMs);
    if (bucket === 'today') {
      todayPhotos.push(photo);
      weekPhotos.push(photo);
      monthPhotos.push(photo);
    } else if (bucket === 'last_week') {
      weekPhotos.push(photo);
      monthPhotos.push(photo);
    } else if (bucket === 'last_month') {
      monthPhotos.push(photo);
    }
  }

  return [
    { key: 'today', count: todayPhotos.length, coverPhoto: todayPhotos[0] },
    { key: 'last_week', count: weekPhotos.length, coverPhoto: weekPhotos[0] },
    { key: 'last_month', count: monthPhotos.length, coverPhoto: monthPhotos[0] },
  ];
}

export interface StorageSummary {
  totalUsedBytes: number;
  totalLimitBytes: number;
  photosBytes: number;
  videosBytes: number;
  othersBytes: number;
}

export function computeStorageSummary(
  accounts: LinkedAccount[],
  photos: DrivePhoto[]
): StorageSummary {
  let photosBytes = 0;
  let videosBytes = 0;
  for (const item of photos) {
    const sz = item.sizeBytes ?? 0;
    if (item.mediaType === 'video') {
      videosBytes += sz;
    } else {
      photosBytes += sz;
    }
  }

  let quotaUsedSum = 0;
  let quotaLimitSum = 0;
  for (const acc of accounts) {
    if (acc.storageQuota) {
      quotaUsedSum += acc.storageQuota.usageBytes;
      quotaLimitSum += acc.storageQuota.limitBytes;
    }
  }

  // Fallback to media byte sum if quota hasn't loaded yet
  const totalUsedBytes = quotaUsedSum > 0 ? quotaUsedSum : photosBytes + videosBytes;
  const othersBytes = Math.max(0, totalUsedBytes - photosBytes - videosBytes);

  return {
    totalUsedBytes,
    totalLimitBytes: quotaLimitSum,
    photosBytes,
    videosBytes,
    othersBytes,
  };
}

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || bytes === null || bytes < 0) return '—';
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}

export function formatStorageGB(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 GB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 10) return `${gb.toFixed(1)} GB`;
  if (gb >= 0.1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(0)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function getUsagePercent(used?: number, limit?: number): number {
  if (!used || !limit || limit <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}

export function formatDuration(durationMillis?: number): string {
  if (!durationMillis || durationMillis <= 0) return '0:00';
  const totalSeconds = Math.floor(durationMillis / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getSizedThumbnailUrl(
  thumbnailLink?: string,
  sizePx: number = 480
): string | undefined {
  if (!thumbnailLink) return undefined;
  if (/=s\d+$/.test(thumbnailLink)) {
    return thumbnailLink.replace(/=s\d+$/, `=s${sizePx}`);
  }
  return thumbnailLink;
}

export function formatAuthErrorMessage(
  err: unknown,
  hostname: string,
  language: AppLanguage,
  projectId: string = 'all-admin-79844'
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const rawMessage = err instanceof Error ? err.message : '';

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return language === 'hi'
      ? `यह डोमेन (${hostname}) Firebase Auth में अधिकृत नहीं है। Firebase Console → Authentication → Settings → Authorized domains (प्रोजेक्ट: ${projectId}) में "${hostname}" जोड़ें, या AI Studio Shared URL से चलाएँ।`
      : `Domain "${hostname}" is not authorized in Firebase Auth. Add "${hostname}" under Firebase Console → Authentication → Settings → Authorized domains (Project: ${projectId}), or open via the AI Studio Shared URL.`;
  }

  if (code === 'auth/popup-blocked' || rawMessage.includes('popup-blocked')) {
    return language === 'hi'
      ? 'ब्राउज़र ने साइन-इन पॉप-अप ब्लॉक कर दिया है। कृपया Pop-ups की अनुमति दें और फिर कोशिश करें।'
      : 'Your browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.';
  }

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return language === 'hi'
      ? 'Google साइन-इन विंडो पूरी होने से पहले बंद हो गई। कृपया फिर से साइन-इन करें।'
      : 'Google sign-in window was closed before completing. Please try again.';
  }

  if (code) {
    return language === 'hi'
      ? `साइन-इन त्रुटि (${code}): कृपया पुनः प्रयास करें।`
      : `Sign-in failed (${code}): ${rawMessage || 'Please try again.'}`;
  }

  return language === 'hi'
    ? 'Google साइन-इन पूरा नहीं हो सका। कृपया पॉप-अप अनुमति देकर पुनः प्रयास करें।'
    : rawMessage || 'Sign-in could not complete. Please allow pop-ups and try again.';
}

const DEFAULT_SAFETY_BUFFER_BYTES = 10 * 1024 * 1024; // 10 MB

export function getAccountFreeBytes(account: LinkedAccount): number | undefined {
  if (!account.storageQuota) return undefined;
  return Math.max(0, account.storageQuota.limitBytes - account.storageQuota.usageBytes);
}

export function pickNextAvailableAccount(
  accounts: LinkedAccount[],
  fileSizeBytes: number,
  currentEmail: string,
  exhaustedEmails: ReadonlySet<string> = new Set(),
  safetyBufferBytes: number = DEFAULT_SAFETY_BUFFER_BYTES
): LinkedAccount | undefined {
  const needed = Math.max(0, fileSizeBytes) + safetyBufferBytes;
  const eligible = accounts.filter(
    (acc) =>
      acc.status === 'connected' &&
      !exhaustedEmails.has(acc.email.toLowerCase())
  );

  // Prefer current account if it has enough free space (or quota unknown)
  const current = eligible.find(
    (acc) => acc.email.toLowerCase() === currentEmail.toLowerCase()
  );
  if (current) {
    const free = getAccountFreeBytes(current);
    if (free === undefined || free >= needed) {
      return current;
    }
  }

  // Otherwise pick the eligible account with the most free space that fits
  const candidatesWithFit = eligible
    .filter((acc) => {
      const free = getAccountFreeBytes(acc);
      return free === undefined || free >= needed;
    })
    .sort((a, b) => (getAccountFreeBytes(b) ?? Number.MAX_SAFE_INTEGER) - (getAccountFreeBytes(a) ?? Number.MAX_SAFE_INTEGER));

  return candidatesWithFit[0];
}
