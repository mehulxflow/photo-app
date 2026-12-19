import type { DrivePhoto, LinkedAccount, StorageQuotaInfo } from '../types/gallery';
import { makePhotoKey } from '../utils/photoLogic';

export class DriveAuthExpiredError extends Error {
  email: string;
  constructor(email: string, message = 'Session expired') {
    super(message);
    this.name = 'DriveAuthExpiredError';
    this.email = email;
  }
}

export class DriveUploadPermissionError extends Error {
  email: string;
  constructor(email: string, message = 'Permission required') {
    super(message);
    this.name = 'DriveUploadPermissionError';
    this.email = email;
  }
}

export class DriveStorageFullError extends Error {
  email: string;
  constructor(email: string, message = 'Google Drive storage quota exceeded') {
    super(message);
    this.name = 'DriveStorageFullError';
    this.email = email;
  }
}

export class DriveUploadAbortedError extends Error {
  constructor() {
    super('Upload cancelled');
    this.name = 'DriveUploadAbortedError';
  }
}

const RESUMABLE_THRESHOLD_BYTES = 5 * 1024 * 1024; // 5 MB
const DRIVE_MEDIA_FIELDS =
  'id,name,mimeType,createdTime,modifiedTime,thumbnailLink,webViewLink,webContentLink,size,parents,trashed,starred,imageMediaMetadata(width,height,time),videoMediaMetadata(width,height,durationMillis)';

function isQuotaExceededErrorBody(body: string): boolean {
  const lower = body.toLowerCase();
  return lower.includes('storagequotaexceeded') || lower.includes('quota exceeded');
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  size?: string;
  parents?: string[];
  trashed?: boolean;
  starred?: boolean;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
    time?: string;
  };
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string;
  };
}

function mapRawDriveFile(
  file: RawDriveFile,
  account: Pick<LinkedAccount, 'email' | 'displayName' | 'colorHex'>,
  folderName: string
): DrivePhoto {
  const isVideo = file.mimeType?.startsWith('video/');
  return {
    id: file.id,
    key: makePhotoKey(account.email, file.id),
    accountEmail: account.email,
    accountName: account.displayName,
    accountColor: account.colorHex,
    name: file.name,
    mimeType: file.mimeType,
    mediaType: isVideo ? 'video' : 'image',
    createdTime: file.createdTime || file.modifiedTime || '',
    modifiedTime: file.modifiedTime || file.createdTime || '',
    takenTime: file.imageMediaMetadata?.time || file.createdTime || file.modifiedTime || '',
    thumbnailLink: file.thumbnailLink,
    webViewLink: file.webViewLink,
    webContentLink: file.webContentLink,
    sizeBytes: file.size ? Number(file.size) : undefined,
    width: file.imageMediaMetadata?.width ?? file.videoMediaMetadata?.width,
    height: file.imageMediaMetadata?.height ?? file.videoMediaMetadata?.height,
    durationMillis: file.videoMediaMetadata?.durationMillis
      ? Number(file.videoMediaMetadata.durationMillis)
      : undefined,
    parentIds: file.parents ?? [],
    folderName,
    trashed: Boolean(file.trashed),
    driveStarred: Boolean(file.starred),
  };
}

export async function fetchDriveStorageQuota(
  accessToken: string,
  accountEmail: string
): Promise<StorageQuotaInfo | undefined> {
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage,usageInDrive,usageInDriveTrash)',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) throw new DriveAuthExpiredError(accountEmail);
  if (!res.ok) return undefined;
  const data = await res.json();
  const q = data?.storageQuota;
  if (!q) return undefined;
  return {
    usageBytes: Number(q.usage || 0),
    limitBytes: Number(q.limit || 15 * 1024 * 1024 * 1024),
    usageInDriveBytes: Number(q.usageInDrive || 0),
    usageInTrashBytes: Number(q.usageInTrash || 0),
  };
}

async function fetchFolderNamesMap(accessToken: string): Promise<Map<string, string>> {
  const folderMap = new Map<string, string>();
  let pageToken: string | undefined;

  try {
    do {
      const url = new URL('https://www.googleapis.com/drive/v3/files');
      url.searchParams.set('q', "mimeType = 'application/vnd.google-apps.folder' and trashed = false");
      url.searchParams.set('fields', 'nextPageToken,files(id,name)');
      url.searchParams.set('pageSize', '1000');
      url.searchParams.set('spaces', 'drive');
      url.searchParams.set('includeItemsFromAllDrives', 'true');
      url.searchParams.set('supportsAllDrives', 'true');
      if (pageToken) {
        url.searchParams.set('pageToken', pageToken);
      }

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) break;
      const data = await res.json();
      for (const f of data.files ?? []) {
        if (f.id && f.name) {
          folderMap.set(f.id, f.name);
        }
      }
      pageToken = data.nextPageToken;
    } while (pageToken);
  } catch {
    // Non-fatal fallback
  }
  return folderMap;
}

export async function fetchAccountDrivePhotos(
  account: Pick<LinkedAccount, 'email' | 'displayName' | 'colorHex'>,
  accessToken: string,
  options?: {
    onBatch?: (allCollectedSoFar: DrivePhoto[]) => void;
    signal?: AbortSignal;
  }
): Promise<{ photos: DrivePhoto[]; storageQuota?: StorageQuotaInfo; hasMore: boolean }> {
  const [folderMap, storageQuota] = await Promise.all([
    fetchFolderNamesMap(accessToken),
    fetchDriveStorageQuota(accessToken, account.email),
  ]);

  const collected: DrivePhoto[] = [];
  let pageToken: string | undefined;

  do {
    if (options?.signal?.aborted) break;

    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', "(mimeType contains 'image/' or mimeType contains 'video/')");
    url.searchParams.set('fields', `nextPageToken,files(${DRIVE_MEDIA_FIELDS})`);
    url.searchParams.set('orderBy', 'createdTime desc');
    url.searchParams.set('pageSize', '1000');
    url.searchParams.set('spaces', 'drive');
    url.searchParams.set('includeItemsFromAllDrives', 'true');
    url.searchParams.set('supportsAllDrives', 'true');
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: options?.signal,
    });

    if (res.status === 401) {
      throw new DriveAuthExpiredError(account.email);
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Google Drive error (${res.status}): ${errBody || res.statusText}`);
    }

    const data = await res.json();
    const files: RawDriveFile[] = data.files ?? [];

    for (const file of files) {
      const firstParent = file.parents?.[0];
      const folderName = (firstParent && folderMap.get(firstParent)) || 'My Drive';
      collected.push(mapRawDriveFile(file, account, folderName));
    }

    if (files.length > 0 && options?.onBatch) {
      options.onBatch([...collected]);
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return {
    photos: collected,
    storageQuota,
    hasMore: Boolean(pageToken),
  };
}

async function ensureAppFolderId(
  folderName: string,
  accessToken: string,
  accountEmail: string
): Promise<string | undefined> {
  const cleanName = folderName.trim();
  if (!cleanName || cleanName.toLowerCase() === 'my drive') {
    return undefined;
  }

  const escaped = cleanName.replace(/'/g, "\\'");
  const searchUrl = new URL('https://www.googleapis.com/drive/v3/files');
  searchUrl.searchParams.set(
    'q',
    `mimeType = 'application/vnd.google-apps.folder' and name = '${escaped}' and trashed = false`
  );
  searchUrl.searchParams.set('fields', 'files(id,name)');
  searchUrl.searchParams.set('pageSize', '5');

  const searchRes = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (searchRes.status === 401) throw new DriveAuthExpiredError(accountEmail);

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.files?.length > 0) {
      return searchData.files[0].id as string;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: cleanName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  if (createRes.status === 401) throw new DriveAuthExpiredError(accountEmail);
  if (createRes.status === 403) throw new DriveUploadPermissionError(accountEmail);
  if (!createRes.ok) return undefined;

  const created = await createRes.json();
  return created.id as string;
}

export async function uploadMediaToDrive(params: {
  file: File;
  account: Pick<LinkedAccount, 'email' | 'displayName' | 'colorHex'>;
  accessToken: string;
  folderName?: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<DrivePhoto> {
  const { file, account, accessToken, folderName, onProgress, signal } = params;
  if (signal?.aborted) throw new DriveUploadAbortedError();

  const trimmedFolder = folderName?.trim() || '';

  let parentId: string | undefined;
  if (trimmedFolder && trimmedFolder.toLowerCase() !== 'my drive') {
    parentId = await ensureAppFolderId(trimmedFolder, accessToken, account.email);
  }

  const handleHttpError = (status: number, body: string, statusText: string): Error => {
    if (status === 401) return new DriveAuthExpiredError(account.email);
    if (status === 403) {
      if (isQuotaExceededErrorBody(body)) {
        return new DriveStorageFullError(account.email);
      }
      return new DriveUploadPermissionError(account.email);
    }
    return new Error(`Upload failed (${status}): ${body || statusText}`);
  };

  const performMultipartUpload = (targetParentId?: string): Promise<RawDriveFile> => {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DriveUploadAbortedError());
        return;
      }

      const metadata: Record<string, unknown> = {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
      };
      if (targetParentId) {
        metadata.parents = [targetParentId];
      }

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const xhr = new XMLHttpRequest();
      const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${DRIVE_MEDIA_FIELDS}`;

      const onAbort = () => xhr.abort();
      signal?.addEventListener('abort', onAbort, { once: true });

      xhr.open('POST', uploadUrl);
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        signal?.removeEventListener('abort', onAbort);
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          try {
            resolve(JSON.parse(xhr.responseText) as RawDriveFile);
          } catch {
            reject(new Error('Invalid response from Google Drive'));
          }
        } else {
          reject(handleHttpError(xhr.status, xhr.responseText || '', xhr.statusText));
        }
      };

      xhr.onabort = () => {
        signal?.removeEventListener('abort', onAbort);
        reject(new DriveUploadAbortedError());
      };

      xhr.onerror = () => {
        signal?.removeEventListener('abort', onAbort);
        reject(new Error('Network error during upload'));
      };

      xhr.send(form);
    });
  };

  const performResumableUpload = async (targetParentId?: string): Promise<RawDriveFile> => {
    if (signal?.aborted) throw new DriveUploadAbortedError();

    const metadata: Record<string, unknown> = {
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
    };
    if (targetParentId) {
      metadata.parents = [targetParentId];
    }

    const initUrl = `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=${DRIVE_MEDIA_FIELDS}`;
    const initRes = await fetch(initUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': file.type || 'application/octet-stream',
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify(metadata),
      signal,
    });

    if (!initRes.ok) {
      const errBody = await initRes.text().catch(() => '');
      throw handleHttpError(initRes.status, errBody, initRes.statusText);
    }

    const sessionUrl = initRes.headers.get('Location');
    if (!sessionUrl) {
      return performMultipartUpload(targetParentId);
    }

    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DriveUploadAbortedError());
        return;
      }

      const xhr = new XMLHttpRequest();
      const onAbort = () => xhr.abort();
      signal?.addEventListener('abort', onAbort, { once: true });

      xhr.open('PUT', sessionUrl);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        signal?.removeEventListener('abort', onAbort);
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          try {
            resolve(JSON.parse(xhr.responseText) as RawDriveFile);
          } catch {
            reject(new Error('Invalid response from Google Drive'));
          }
        } else {
          reject(handleHttpError(xhr.status, xhr.responseText || '', xhr.statusText));
        }
      };

      xhr.onabort = () => {
        signal?.removeEventListener('abort', onAbort);
        reject(new DriveUploadAbortedError());
      };

      xhr.onerror = () => {
        signal?.removeEventListener('abort', onAbort);
        reject(new Error('Network error during resumable upload'));
      };

      xhr.send(file);
    });
  };

  const runUpload = (targetParentId?: string): Promise<RawDriveFile> =>
    file.size > RESUMABLE_THRESHOLD_BYTES
      ? performResumableUpload(targetParentId)
      : performMultipartUpload(targetParentId);

  let rawFile: RawDriveFile;
  try {
    rawFile = await runUpload(parentId);
  } catch (err) {
    if (err instanceof DriveUploadPermissionError && parentId) {
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedFolder,
          mimeType: 'application/vnd.google-apps.folder',
        }),
      });
      if (createRes.ok) {
        const newFolder = await createRes.json();
        rawFile = await runUpload(newFolder.id);
      } else if (createRes.status === 403) {
        throw err;
      } else {
        rawFile = await runUpload(undefined);
      }
    } else {
      throw err;
    }
  }

  return mapRawDriveFile(rawFile, account, trimmedFolder || 'My Drive');
}

export async function trashDriveMediaItem(
  fileId: string,
  accessToken: string,
  accountEmail: string
): Promise<'trashed_in_drive' | 'not_app_created'> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ trashed: true }),
  });

  if (res.status === 401) throw new DriveAuthExpiredError(accountEmail);
  if (res.status === 403 || res.status === 404) {
    // Files not created by this app cannot be mutated under drive.file scope
    return 'not_app_created';
  }
  if (!res.ok) {
    throw new Error(`Failed to move to trash (${res.status})`);
  }
  return 'trashed_in_drive';
}

export async function fetchAuthenticatedMediaBlobUrl(
  fileId: string,
  accessToken: string
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to load media (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadDrivePhoto(
  photo: DrivePhoto,
  accessToken: string
): Promise<void> {
  const objectUrl = await fetchAuthenticatedMediaBlobUrl(photo.id, accessToken);
  try {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = photo.name || 'drive-media';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}
