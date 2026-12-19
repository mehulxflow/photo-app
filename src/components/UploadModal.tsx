import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Folder,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguage, DrivePhoto, LinkedAccount } from '../types/gallery';
import { COPY } from '../utils/i18n';
import {
  formatFileSize,
  formatStorageGB,
  getAccountFreeBytes,
  pickNextAvailableAccount,
} from '../utils/photoLogic';
import { getAccountAccessToken } from '../services/driveAuth';
import {
  DriveAuthExpiredError,
  DriveStorageFullError,
  DriveUploadAbortedError,
  DriveUploadPermissionError,
  uploadMediaToDrive,
} from '../services/driveApi';
import { GoogleDriveLogo } from './GalleryMark';

interface QueuedFile {
  id: string;
  file: File;
  status: 'pending' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
}

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: LinkedAccount[];
  defaultAccountEmail: string | 'all';
  onUploadComplete: (accountEmail: string, uploadedItem: DrivePhoto) => void;
  onReconnectAccount: (email: string, forceConsent?: boolean) => Promise<void>;
  language: AppLanguage;
}

const UPLOAD_CONCURRENCY = 2;
const MAX_VISIBLE_PREVIEWS = 3;

export function UploadModal({
  isOpen,
  onClose,
  accounts,
  defaultAccountEmail,
  onUploadComplete,
  onReconnectAccount,
  language,
}: UploadModalProps) {
  const t = COPY[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewCacheRef = useRef<Map<string, string>>(new Map());

  const connectedAccounts = useMemo(
    () => accounts.filter((a) => a.status === 'connected'),
    [accounts]
  );

  const [targetEmail, setTargetEmail] = useState<string>('');
  const [folderName, setFolderName] = useState<string>('My Photos');
  const [qualityMode, setQualityMode] = useState<'original' | 'saver'>('original');
  const [autoSwitchFull, setAutoSwitchFull] = useState<boolean>(true);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [isUploading, setIsUploading] = useState(false);
  const [needsUploadConsent, setNeedsUploadConsent] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUploadError(null);
    setUploadNotice(null);
    setNeedsUploadConsent(false);
    if (
      defaultAccountEmail !== 'all' &&
      accounts.some((a) => a.email.toLowerCase() === defaultAccountEmail.toLowerCase())
    ) {
      setTargetEmail(defaultAccountEmail);
    } else if (connectedAccounts.length > 0) {
      setTargetEmail(connectedAccounts[0].email);
    } else if (accounts.length > 0) {
      setTargetEmail(accounts[0].email);
    }
  }, [isOpen, defaultAccountEmail, accounts, connectedAccounts]);

  // Clean up when modal closes
  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      previewCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewCacheRef.current.clear();
      setPreviewUrls({});
      setQueue([]);
      setIsUploading(false);
    }
  }, [isOpen]);

  // Lazily create object URLs ONLY for the first MAX_VISIBLE_PREVIEWS images
  // so selecting 500+ high-res photos on a phone never crashes memory.
  useEffect(() => {
    const visibleIds = new Set<string>();
    const nextUrls: Record<string, string> = {};

    for (const item of queue.slice(0, MAX_VISIBLE_PREVIEWS)) {
      if (!item.file.type.startsWith('image/')) continue;
      visibleIds.add(item.id);
      let url = previewCacheRef.current.get(item.id);
      if (!url) {
        url = URL.createObjectURL(item.file);
        previewCacheRef.current.set(item.id, url);
      }
      nextUrls[item.id] = url;
    }

    for (const [id, url] of previewCacheRef.current.entries()) {
      if (!visibleIds.has(id)) {
        URL.revokeObjectURL(url);
        previewCacheRef.current.delete(id);
      }
    }

    setPreviewUrls(nextUrls);
  }, [queue]);

  const stats = useMemo(() => {
    let totalBytes = 0;
    let photos = 0;
    let videos = 0;
    let done = 0;
    let failed = 0;
    let pending = 0;
    let progressSum = 0;

    for (const item of queue) {
      totalBytes += item.file.size;
      if (item.file.type.startsWith('video/')) videos += 1;
      else photos += 1;
      if (item.status === 'done') {
        done += 1;
        progressSum += 100;
      } else if (item.status === 'error') {
        failed += 1;
      } else {
        pending += 1;
        progressSum += item.progress;
      }
    }

    const overallPct = queue.length > 0 ? Math.round(progressSum / queue.length) : 0;
    return { totalBytes, photos, videos, done, failed, pending, overallPct };
  }, [queue]);

  if (!isOpen) return null;

  const selectedAccount = accounts.find(
    (a) => a.email.toLowerCase() === targetEmail.toLowerCase()
  );

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const newItems: QueuedFile[] = [];
    for (let i = 0; i < fileList.length; i += 1) {
      const f = fileList[i];
      if (f.type.startsWith('image/') || f.type.startsWith('video/')) {
        newItems.push({
          id: `${f.name}-${f.size}-${f.lastModified}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          status: 'pending',
          progress: 0,
        });
      }
    }
    if (newItems.length > 0) {
      setQueue((prev) => [...prev, ...newItems]);
      setUploadError(null);
      setUploadNotice(null);
    }
  };

  const removeQueued = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearQueue = () => {
    if (isUploading) return;
    setQueue([]);
    setUploadError(null);
    setUploadNotice(null);
  };

  const handleStopUpload = () => {
    abortControllerRef.current?.abort();
  };

  const visiblePreviews = queue.slice(0, MAX_VISIBLE_PREVIEWS);
  const extraCount = Math.max(0, queue.length - MAX_VISIBLE_PREVIEWS);
  const readyToUploadCount = stats.pending + stats.failed;

  const runBatchUpload = async (onlyFailed: boolean) => {
    if (!selectedAccount) return;
    const workItems = queue.filter((q) =>
      onlyFailed ? q.status === 'error' : q.status === 'pending' || q.status === 'error'
    );
    if (workItems.length === 0) return;

    const initialToken = getAccountAccessToken(selectedAccount.email);
    if (!initialToken && !autoSwitchFull) {
      setUploadError(t.sessionExpiredBanner);
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsUploading(true);
    setUploadError(null);
    setUploadNotice(null);
    setNeedsUploadConsent(false);

    // Track locally exhausted/expired accounts during this batch
    const exhaustedEmails = new Set<string>();
    const permissionFailedEmails = new Set<string>();
    let activeEmail = selectedAccount.email;
    let shouldStopAll = false;
    let cursor = 0;

    // Reset target work items back to pending
    const workIds = new Set(workItems.map((w) => w.id));
    setQueue((prev) =>
      prev.map((q) =>
        workIds.has(q.id) ? { ...q, status: 'pending', progress: 0, error: undefined } : q
      )
    );

    const resolveTargetAccount = (fileSize: number): { account: LinkedAccount; token: string } | null => {
      if (autoSwitchFull) {
        const picked = pickNextAvailableAccount(
          accounts,
          fileSize,
          activeEmail,
          exhaustedEmails
        );
        if (!picked) return null;
        const tok = getAccountAccessToken(picked.email);
        if (!tok) return null;
        if (picked.email.toLowerCase() !== activeEmail.toLowerCase()) {
          activeEmail = picked.email;
          setTargetEmail(picked.email);
          setUploadNotice(`${t.storageFullSwitch}: ${picked.email}`);
        }
        return { account: picked, token: tok };
      }

      const acc = accounts.find((a) => a.email.toLowerCase() === activeEmail.toLowerCase());
      if (!acc || exhaustedEmails.has(acc.email.toLowerCase())) return null;
      const tok = getAccountAccessToken(acc.email);
      if (!tok) return null;
      return { account: acc, token: tok };
    };

    const uploadSingle = async (item: QueuedFile): Promise<void> => {
      let lastPct = 0;
      const attempted = new Set<string>();

      while (!controller.signal.aborted && !shouldStopAll) {
        const resolved = resolveTargetAccount(item.file.size);
        if (!resolved) {
          if (exhaustedEmails.size > 0) {
            setUploadError(t.allAccountsFull);
          } else {
            setUploadError(t.sessionExpiredBanner);
          }
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: 'error', error: 'No available Drive' } : q
            )
          );
          shouldStopAll = true;
          return;
        }

        const accKey = resolved.account.email.toLowerCase();
        if (attempted.has(accKey)) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: 'error', error: 'Upload failed' } : q
            )
          );
          return;
        }
        attempted.add(accKey);

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'uploading', progress: 5, error: undefined } : q
          )
        );

        try {
          const uploaded = await uploadMediaToDrive({
            file: item.file,
            account: resolved.account,
            accessToken: resolved.token,
            folderName,
            signal: controller.signal,
            onProgress: (pct) => {
              // Throttle updates to keep mobile scrolling smooth for huge queues
              if (pct === 100 || pct - lastPct >= 5) {
                lastPct = pct;
                setQueue((prev) =>
                  prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q))
                );
              }
            },
          });

          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, status: 'done', progress: 100 } : q))
          );
          onUploadComplete(resolved.account.email, uploaded);
          return;
        } catch (err) {
          if (err instanceof DriveUploadAbortedError) {
            setQueue((prev) =>
              prev.map((q) => (q.id === item.id ? { ...q, status: 'pending', progress: 0 } : q))
            );
            return;
          }
          if (err instanceof DriveStorageFullError) {
            exhaustedEmails.add(accKey);
            if (autoSwitchFull) {
              continue; // Retry seamlessly on next connected Gmail account
            }
            setUploadError(t.allAccountsFull);
            setQueue((prev) =>
              prev.map((q) =>
                q.id === item.id ? { ...q, status: 'error', error: 'Drive full' } : q
              )
            );
            shouldStopAll = true;
            return;
          }
          if (err instanceof DriveUploadPermissionError) {
            permissionFailedEmails.add(accKey);
            exhaustedEmails.add(accKey);
            if (!autoSwitchFull || permissionFailedEmails.size >= connectedAccounts.length) {
              setNeedsUploadConsent(true);
              setUploadError(
                language === 'hi'
                  ? 'इस Gmail अकाउंट को अपलोड की अनुमति देने के लिए नीचे "अपलोड अनुमति दें" दबाएँ।'
                  : 'This Gmail session needs upload permission. Tap "Grant Upload Permission" below.'
              );
              setQueue((prev) =>
                prev.map((q) =>
                  q.id === item.id ? { ...q, status: 'error', error: 'Permission required' } : q
                )
              );
              shouldStopAll = true;
              return;
            }
            continue;
          }
          if (err instanceof DriveAuthExpiredError) {
            exhaustedEmails.add(accKey);
            if (!autoSwitchFull) {
              setUploadError(t.sessionExpiredBanner);
              setQueue((prev) =>
                prev.map((q) =>
                  q.id === item.id ? { ...q, status: 'error', error: t.reconnect } : q
                )
              );
              shouldStopAll = true;
              return;
            }
            continue;
          }
          const msg = err instanceof Error ? err.message : 'Upload failed';
          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, status: 'error', error: msg } : q))
          );
          return;
        }
      }
    };

    const worker = async () => {
      while (!controller.signal.aborted && !shouldStopAll) {
        const idx = cursor;
        cursor += 1;
        if (idx >= workItems.length) break;
        await uploadSingle(workItems[idx]);
      }
    };

    const workerCount = Math.min(UPLOAD_CONCURRENCY, workItems.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    abortControllerRef.current = null;
    setIsUploading(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t.uploadToCloud}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => !isUploading && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl max-h-[92dvh] flex flex-col">
        {/* Top Bar matching Screen 5 */}
        <div className="flex items-center justify-between gap-2 px-4 h-14 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              disabled={isUploading}
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              aria-label={t.close}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="font-display text-base font-bold truncate">{t.uploadToCloud}</h2>
          </div>

          {queue.length > 0 && !isUploading && (
            <button
              type="button"
              onClick={clearQueue}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t.clearQueue}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />

          <div className="space-y-2.5">
            {queue.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {visiblePreviews.map((item) => {
                  const previewUrl = previewUrls[item.id];
                  return (
                    <div
                      key={item.id}
                      className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800"
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={item.file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white text-[10px] p-1 text-center break-all">
                          {item.file.type.startsWith('video/') ? 'VIDEO' : item.file.name}
                        </div>
                      )}
                      {item.status === 'done' ? (
                        <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => removeQueued(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {item.status === 'uploading' && (
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/30">
                          <div
                            className="h-full bg-[#7A94EA] transition-all"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {extraCount > 0 ? (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={t.addMoreFiles}
                    className="aspect-square rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/50 text-[#536FE0] dark:text-indigo-200 font-display font-bold text-sm flex flex-col items-center justify-center"
                  >
                    <span>+{extraCount.toLocaleString()}</span>
                    <span className="text-[10px] font-normal">{t.addMoreFiles}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={t.choosePhotosVideos}
                    className="aspect-square rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 hover:text-[#6380E8] hover:border-[#6380E8] flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-6 px-4 rounded-2xl border-2 border-dashed border-indigo-200 dark:border-slate-700 bg-[#F7F8FF] dark:bg-slate-800/40 hover:border-[#6380E8] flex flex-col items-center justify-center gap-1.5 text-center transition-colors"
              >
                <Upload className="w-6 h-6 text-[#6380E8]" />
                <span className="text-sm font-semibold text-[#536FE0] dark:text-indigo-300">
                  {t.choosePhotosVideos}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.unlimitedUploadHint}
                </span>
              </button>
            )}

            {queue.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    {t.selectedItems}:{' '}
                    <span className="font-semibold">
                      {queue.length.toLocaleString()} {t.itemsUnit}
                    </span>{' '}
                    <span className="text-slate-500 dark:text-slate-400">
                      ({stats.photos}P · {stats.videos}V · {formatFileSize(stats.totalBytes)})
                    </span>
                  </span>
                </div>

                {/* Overall Batch Progress Bar */}
                {(isUploading || stats.done > 0 || stats.failed > 0) && (
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8DA4F2] to-[#5B78E5] transition-all duration-200"
                        style={{ width: `${stats.overallPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {stats.done.toLocaleString()} / {queue.length.toLocaleString()} {t.uploadedOf}
                      </span>
                      <span className="flex items-center gap-2">
                        {stats.failed > 0 && (
                          <span className="text-red-600 dark:text-red-400 font-medium">
                            {stats.failed} {t.failedItems}
                          </span>
                        )}
                        <span>{stats.overallPct}%</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Upload to Account Selector matching Screen 5 */}
          <div className="space-y-1.5">
            <label
              htmlFor="upload-account-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.uploadTo}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 pointer-events-none">
                <GoogleDriveLogo className="w-4 h-4" />
              </span>
              <select
                id="upload-account-select"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                disabled={isUploading}
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#6380E8]/30"
              >
                {accounts.map((acc) => {
                  const freeBytes = getAccountFreeBytes(acc);
                  const suffix =
                    acc.status === 'expired'
                      ? `(${t.connectAccount})`
                      : freeBytes !== undefined
                      ? `(${formatStorageGB(freeBytes)} ${t.freeSpace})`
                      : '';
                  return (
                    <option key={acc.email} value={acc.email}>
                      {acc.email} {suffix}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedAccount?.status === 'expired' && (
              <button
                type="button"
                onClick={() => onReconnectAccount(selectedAccount.email, true)}
                className="mt-1.5 min-h-[38px] px-3 rounded-lg bg-amber-600 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {t.connectAccount} {selectedAccount.email}
                </span>
              </button>
            )}
          </div>

          {/* Auto-switch Gmail when Drive fills up */}
          {connectedAccounts.length > 1 && (
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {t.autoSwitchFull}
              </span>
              <input
                type="checkbox"
                checked={autoSwitchFull}
                disabled={isUploading}
                onChange={(e) => setAutoSwitchFull(e.target.checked)}
                className="w-4 h-4 accent-[#6581E8] rounded shrink-0"
              />
            </label>
          )}

          {/* Folder (Optional) matching Screen 5 */}
          <div className="space-y-1.5">
            <label
              htmlFor="upload-folder-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.folderOptional}
            </label>
            <div className="relative flex items-center">
              <Folder className="w-4 h-4 text-[#6380E8] absolute left-3.5 pointer-events-none" />
              <input
                id="upload-folder-input"
                type="text"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                disabled={isUploading}
                placeholder="My Photos"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#6380E8]/30"
              />
            </div>
          </div>

          {/* Upload Settings matching Screen 5 */}
          <div className="space-y-1.5">
            <label
              htmlFor="upload-quality-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.uploadSettings}
            </label>
            <select
              id="upload-quality-select"
              value={qualityMode}
              onChange={(e) => setQualityMode(e.target.value as 'original' | 'saver')}
              disabled={isUploading}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#6380E8]/30"
            >
              <option value="original">{t.originalQuality}</option>
              <option value="saver">{t.dataSaverQuality}</option>
            </select>
          </div>

          {/* Notice (Auto-switch info) */}
          {uploadNotice && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 px-3.5 py-2.5 text-xs text-indigo-800 dark:text-indigo-200">
              {uploadNotice}
            </div>
          )}

          {/* Error / Consent */}
          {uploadError && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-3.5 space-y-2.5 text-xs text-amber-900 dark:text-amber-200"
            >
              <p>{uploadError}</p>
              {needsUploadConsent && selectedAccount && (
                <button
                  type="button"
                  onClick={async () => {
                    await onReconnectAccount(selectedAccount.email, true);
                    setNeedsUploadConsent(false);
                    setUploadError(null);
                  }}
                  className="min-h-[38px] px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                >
                  {t.reauthUpload}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom CTA Area */}
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          {isUploading ? (
            <button
              type="button"
              onClick={handleStopUpload}
              className="w-full h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>
                {t.stopUpload} ({stats.done}/{queue.length})
              </span>
            </button>
          ) : (
            <>
              {stats.failed > 0 && (
                <button
                  type="button"
                  onClick={() => runBatchUpload(true)}
                  className="h-12 px-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 font-semibold text-xs flex items-center justify-center gap-1.5 shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.retryFailed}</span>
                </button>
              )}

              <button
                type="button"
                disabled={
                  readyToUploadCount === 0 ||
                  !selectedAccount ||
                  (selectedAccount.status === 'expired' &&
                    (!autoSwitchFull || connectedAccounts.length === 0))
                }
                onClick={() => runBatchUpload(false)}
                className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#8DA4F2] to-[#6883E8] hover:from-[#7D96EE] hover:to-[#5A76DF] text-white font-semibold text-sm shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {queue.length > 0 && readyToUploadCount === 0
                    ? t.uploadDone
                    : readyToUploadCount > 0
                    ? `${t.uploadNow} (${readyToUploadCount.toLocaleString()})`
                    : t.uploadNow}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
