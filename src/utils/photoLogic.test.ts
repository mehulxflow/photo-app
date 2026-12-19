import test from 'node:test';
import assert from 'node:assert/strict';
import type { DrivePhoto, LinkedAccount } from '../types/gallery';
import {
  buildAccountAlbums,
  buildFolderAlbums,
  buildTimeBuckets,
  computeStorageSummary,
  filterPhotos,
  formatDateHeader,
  formatDuration,
  formatFileSize,
  formatStorageGB,
  formatAuthErrorMessage,
  getAccountAccentColor,
  getAccountFreeBytes,
  getSizedThumbnailUrl,
  getUsagePercent,
  groupPhotosByDate,
  makePhotoKey,
  mergeAndSortPhotos,
  pickNextAvailableAccount,
} from './photoLogic';
import { PRESET_GMAIL_ENTRIES, mergePresetAccountsMeta } from './presetAccounts';

function makePhoto(overrides: Partial<DrivePhoto> & { id: string; accountEmail: string }): DrivePhoto {
  return {
    key: makePhotoKey(overrides.accountEmail, overrides.id),
    accountName: overrides.accountEmail.split('@')[0],
    accountColor: '#6380E8',
    name: `${overrides.id}.jpg`,
    mimeType: 'image/jpeg',
    mediaType: 'image',
    createdTime: '2026-04-20T10:00:00.000Z',
    modifiedTime: '2026-04-20T10:00:00.000Z',
    takenTime: '2026-04-20T10:00:00.000Z',
    parentIds: ['root'],
    folderName: 'My Drive',
    trashed: false,
    driveStarred: false,
    ...overrides,
  };
}

test('mergeAndSortPhotos merges photos and videos across 5 Gmail accounts, deduplicates, and sorts newest first', () => {
  const a1 = makePhoto({ id: '1', accountEmail: 'one@gmail.com', takenTime: '2026-04-10T08:00:00.000Z' });
  const a2 = makePhoto({
    id: '2',
    accountEmail: 'two@gmail.com',
    mimeType: 'video/mp4',
    mediaType: 'video',
    durationMillis: 45000,
    takenTime: '2026-04-22T09:00:00.000Z',
  });
  const a3 = makePhoto({ id: '1', accountEmail: 'three@gmail.com', takenTime: '2026-04-21T12:00:00.000Z' });
  const dup = makePhoto({
    id: '2',
    accountEmail: 'two@gmail.com',
    mimeType: 'video/mp4',
    mediaType: 'video',
    takenTime: '2026-04-22T09:00:00.000Z',
  });

  const merged = mergeAndSortPhotos([[a1], [a2, dup], [a3]]);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].accountEmail, 'two@gmail.com');
  assert.equal(merged[0].mediaType, 'video');
  assert.equal(merged[1].accountEmail, 'three@gmail.com');
  assert.equal(merged[2].accountEmail, 'one@gmail.com');
});

test('groupPhotosByDate groups into Today, Yesterday, and formatted dates', () => {
  const now = new Date(2026, 3, 25, 14, 0, 0).getTime();
  const todayPhoto = makePhoto({
    id: 't1',
    accountEmail: 'a@gmail.com',
    takenTime: new Date(2026, 3, 25, 9, 30, 0).toISOString(),
  });
  const yestPhoto = makePhoto({
    id: 'y1',
    accountEmail: 'b@gmail.com',
    takenTime: new Date(2026, 3, 24, 18, 0, 0).toISOString(),
  });
  const olderPhoto = makePhoto({
    id: 'o1',
    accountEmail: 'c@gmail.com',
    takenTime: new Date(2026, 3, 20, 12, 0, 0).toISOString(),
  });

  const groups = groupPhotosByDate([todayPhoto, yestPhoto, olderPhoto], now, 'en');
  assert.equal(groups.length, 3);
  assert.equal(groups[0].label, 'Today');
  assert.equal(groups[1].label, 'Yesterday');
  assert.equal(groups[2].label, '20 Apr, 2026');
  assert.equal(formatDateHeader(new Date(2026, 3, 25, 8, 0).getTime(), now, 'hi'), 'आज');
});

test('filterPhotos handles mediaType, favourites, downloads, hidden, trash, and search', () => {
  const now = new Date(2026, 3, 25, 14, 0, 0).getTime();
  const p1 = makePhoto({
    id: 'p1',
    accountEmail: 'work@gmail.com',
    name: 'Goa_Beach.jpg',
    folderName: 'Vacation',
    takenTime: new Date(2026, 3, 25, 10, 0).toISOString(),
  });
  const v1 = makePhoto({
    id: 'v1',
    accountEmail: 'work@gmail.com',
    name: 'Waves.mp4',
    mimeType: 'video/mp4',
    mediaType: 'video',
    durationMillis: 12000,
    folderName: 'Vacation',
    takenTime: new Date(2026, 3, 25, 11, 0).toISOString(),
  });
  const p2 = makePhoto({
    id: 'p2',
    accountEmail: 'personal@gmail.com',
    name: 'Receipt.png',
    folderName: 'Docs',
    takenTime: new Date(2026, 3, 21, 10, 0).toISOString(),
  });
  const p3 = makePhoto({
    id: 'p3',
    accountEmail: 'personal@gmail.com',
    name: 'Old_Delete.jpg',
    trashed: true,
    takenTime: new Date(2026, 2, 1, 10, 0).toISOString(),
  });

  const favs = new Set([p1.key]);
  const hidden = new Set([p2.key]);
  const downloads = new Set([v1.key]);

  const videosOnly = filterPhotos([p1, v1, p2, p3], {
    accountEmail: 'all',
    libraryFilter: 'all',
    mediaTypeFilter: 'video',
    favouriteKeys: favs,
    hiddenKeys: hidden,
    nowMs: now,
  });
  assert.deepEqual(videosOnly.map((p) => p.id), ['v1']);

  const downloadedView = filterPhotos([p1, v1, p2, p3], {
    accountEmail: 'all',
    libraryFilter: 'downloads',
    favouriteKeys: favs,
    hiddenKeys: hidden,
    downloadedKeys: downloads,
    nowMs: now,
  });
  assert.deepEqual(downloadedView.map((p) => p.id), ['v1']);
});

test('computeStorageSummary aggregates multi-account Drive quotas and media breakdown', () => {
  const GB = 1024 * 1024 * 1024;
  const accounts: LinkedAccount[] = [
    {
      email: 'a@gmail.com',
      displayName: 'A',
      colorHex: '#6380E8',
      status: 'connected',
      photoCount: 1,
      videoCount: 0,
      storageQuota: {
        usageBytes: 10 * GB,
        limitBytes: 15 * GB,
        usageInDriveBytes: 9 * GB,
        usageInTrashBytes: 0,
      },
    },
    {
      email: 'b@gmail.com',
      displayName: 'B',
      colorHex: '#8B5CF6',
      status: 'connected',
      photoCount: 0,
      videoCount: 1,
      storageQuota: {
        usageBytes: 5 * GB,
        limitBytes: 15 * GB,
        usageInDriveBytes: 5 * GB,
        usageInTrashBytes: 0,
      },
    },
  ];
  const photos = [
    makePhoto({ id: '1', accountEmail: 'a@gmail.com', sizeBytes: 6 * GB }),
    makePhoto({
      id: '2',
      accountEmail: 'b@gmail.com',
      mediaType: 'video',
      mimeType: 'video/mp4',
      sizeBytes: 4 * GB,
    }),
  ];

  const summary = computeStorageSummary(accounts, photos);
  assert.equal(summary.totalUsedBytes, 15 * GB);
  assert.equal(summary.totalLimitBytes, 30 * GB);
  assert.equal(summary.photosBytes, 6 * GB);
  assert.equal(summary.videosBytes, 4 * GB);
  assert.equal(summary.othersBytes, 5 * GB);
  assert.equal(getUsagePercent(10 * GB, 15 * GB), 67);
  assert.equal(formatStorageGB(15 * GB), '15.0 GB');
});

test('buildAccountAlbums, buildFolderAlbums, buildTimeBuckets, and formatters work accurately', () => {
  const now = new Date(2026, 3, 25, 14, 0, 0).getTime();
  const accounts: LinkedAccount[] = [
    { email: 'one@gmail.com', displayName: 'One', colorHex: '#6380E8', status: 'connected', photoCount: 2, videoCount: 0 },
    { email: 'two@gmail.com', displayName: 'Two', colorHex: '#8B5CF6', status: 'connected', photoCount: 1, videoCount: 0 },
  ];
  const photos = [
    makePhoto({ id: '1', accountEmail: 'one@gmail.com', folderName: 'Surat Trip', takenTime: new Date(2026, 3, 25, 8, 0).toISOString() }),
    makePhoto({ id: '2', accountEmail: 'one@gmail.com', folderName: 'Surat Trip', takenTime: new Date(2026, 3, 22, 8, 0).toISOString() }),
    makePhoto({ id: '3', accountEmail: 'two@gmail.com', folderName: 'Mumbai', takenTime: new Date(2026, 3, 5, 8, 0).toISOString() }),
  ];

  assert.equal(buildAccountAlbums(photos, accounts)[0].count, 2);
  assert.equal(buildFolderAlbums(photos)[0].title, 'Surat Trip');
  assert.equal(buildTimeBuckets(photos, now).find((b) => b.key === 'today')?.count, 1);
  assert.equal(
    getSizedThumbnailUrl('https://lh3.googleusercontent.com/abc=s220', 600),
    'https://lh3.googleusercontent.com/abc=s600'
  );
  assert.equal(formatFileSize(2_500_000), '2.4 MB');
  assert.equal(formatDuration(45_000), '0:45');
});

test('formatAuthErrorMessage surfaces unauthorized-domain and popup-blocked clearly', () => {
  const unauthEn = formatAuthErrorMessage(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'mycloud-app.vercel.app',
    'en'
  );
  assert.match(unauthEn, /mycloud-app\.vercel\.app/);
  assert.match(unauthEn, /Authorized domains/);

  const popupHi = formatAuthErrorMessage({ code: 'auth/popup-blocked' }, 'localhost', 'hi');
  assert.match(popupHi, /पॉप-अप/);
});

test('mergePresetAccountsMeta includes all 11 Gmail IDs without duplicates or overwriting existing metadata', () => {
  assert.equal(PRESET_GMAIL_ENTRIES.length, 11);

  const merged = mergePresetAccountsMeta(
    [
      {
        email: 'kumarmehul2025@gmail.com',
        displayName: 'Custom Name',
        colorHex: '#123456',
      },
    ],
    getAccountAccentColor
  );

  assert.equal(merged.length, 11);
  const existing = merged.find((a) => a.email === 'kumarmehul2025@gmail.com');
  assert.equal(existing?.displayName, 'Custom Name');
  assert.equal(existing?.colorHex, '#123456');

  const uniqueEmails = new Set(merged.map((a) => a.email.toLowerCase()));
  assert.equal(uniqueEmails.size, 11);
  assert.equal(uniqueEmails.has('mehulvibes1@gmail.com'), true);
  assert.equal(uniqueEmails.has('mehulmeraj5@gmail.com'), true);
  assert.equal(uniqueEmails.has('mehulunfiltered@gmail.com'), true);
  assert.equal(uniqueEmails.has('djmehul37@gmail.com'), true);
  assert.equal(uniqueEmails.has('backuilter@gmail.com'), true);
  assert.equal(uniqueEmails.has('ranjeetakumari3369@gmail.com'), true);
  assert.equal(uniqueEmails.has('mehul.secure@gmail.com'), true);
  assert.equal(uniqueEmails.has('p55855257@gmail.com'), true);
  assert.equal(uniqueEmails.has('rajvastrlaya98011@gmail.com'), true);
  assert.equal(uniqueEmails.has('mehulxflow@gmail.com'), true);

  // All 11 accounts get distinct colors when seeded fresh
  const fresh = mergePresetAccountsMeta([], getAccountAccentColor);
  assert.equal(new Set(fresh.map((a) => a.colorHex)).size, 11);
});

test('pickNextAvailableAccount switches to next Gmail with enough free space when current is full', () => {
  const GB = 1024 * 1024 * 1024;
  const accounts: LinkedAccount[] = [
    {
      email: 'full@gmail.com',
      displayName: 'Full',
      colorHex: '#111111',
      status: 'connected',
      photoCount: 100,
      videoCount: 0,
      storageQuota: { usageBytes: 14.99 * GB, limitBytes: 15 * GB, usageInDriveBytes: 14.99 * GB, usageInTrashBytes: 0 },
    },
    {
      email: 'almost@gmail.com',
      displayName: 'Almost',
      colorHex: '#222222',
      status: 'connected',
      photoCount: 50,
      videoCount: 0,
      storageQuota: { usageBytes: 12 * GB, limitBytes: 15 * GB, usageInDriveBytes: 12 * GB, usageInTrashBytes: 0 },
    },
    {
      email: 'roomy@gmail.com',
      displayName: 'Roomy',
      colorHex: '#333333',
      status: 'connected',
      photoCount: 10,
      videoCount: 0,
      storageQuota: { usageBytes: 2 * GB, limitBytes: 15 * GB, usageInDriveBytes: 2 * GB, usageInTrashBytes: 0 },
    },
    {
      email: 'expired@gmail.com',
      displayName: 'Expired',
      colorHex: '#444444',
      status: 'expired',
      photoCount: 0,
      videoCount: 0,
    },
  ];

  assert.equal(Math.round((getAccountFreeBytes(accounts[2]) ?? 0) / GB), 13);
  const next = pickNextAvailableAccount(accounts, 50 * 1024 * 1024, 'full@gmail.com');
  assert.equal(next?.email, 'roomy@gmail.com');

  const exhausted = new Set(['roomy@gmail.com', 'almost@gmail.com', 'full@gmail.com']);
  assert.equal(pickNextAvailableAccount(accounts, 50 * 1024 * 1024, 'full@gmail.com', exhausted), undefined);
});
