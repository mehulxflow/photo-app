export type GalleryTab =
  | 'photos'
  | 'albums'
  | 'accounts'
  | 'storage'
  | 'backup'
  | 'search';

export type LibraryFilter = 'all' | 'favourites' | 'hidden' | 'trash' | 'downloads';
export type MediaTypeFilter = 'all' | 'image' | 'video';
export type TimeBucketKey = 'today' | 'last_week' | 'last_month' | 'older';
export type AppLanguage = 'en' | 'hi';
export type AppTheme = 'light' | 'dark';
export type GridDensity = 'compact' | 'comfortable';

export interface StorageQuotaInfo {
  usageBytes: number;
  limitBytes: number;
  usageInDriveBytes: number;
  usageInTrashBytes: number;
}

export interface LinkedAccount {
  email: string;
  displayName: string;
  photoURL?: string;
  colorHex: string;
  status: 'connected' | 'expired' | 'loading' | 'error';
  errorMessage?: string;
  lastSyncedAt?: number;
  photoCount: number;
  videoCount: number;
  storageQuota?: StorageQuotaInfo;
}

export interface DrivePhoto {
  id: string;
  key: string; // `${accountEmail}::${id}`
  accountEmail: string;
  accountName: string;
  accountColor: string;
  name: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  createdTime: string;
  modifiedTime: string;
  takenTime: string;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  durationMillis?: number;
  parentIds: string[];
  folderName: string;
  trashed: boolean;
  driveStarred: boolean;
}

export interface PhotoGroup {
  dateKey: string;
  label: string;
  photos: DrivePhoto[];
}

export interface AlbumSummary {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  coverPhoto?: DrivePhoto;
  accountEmail?: string;
  folderName?: string;
}

export interface TimeBucketSummary {
  key: Exclude<TimeBucketKey, 'older'>;
  count: number;
  coverPhoto?: DrivePhoto;
}

export interface BackupSettings {
  autoBackup: boolean;
  networkMode: 'wifi_only' | 'wifi_and_cellular';
  mediaScope: 'photos_and_videos' | 'photos_only' | 'videos_only';
  enabledAccountEmails: string[];
  selectedFolders: string[];
}

export interface GallerySettings {
  theme: AppTheme;
  language: AppLanguage;
  gridDensity: GridDensity;
  highResPreviews: boolean;
}
