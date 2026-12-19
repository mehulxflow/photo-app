import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Info,
  Loader2,
  MoreVertical,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import type { AppLanguage, DrivePhoto } from '../types/gallery';
import { COPY } from '../utils/i18n';
import {
  formatDateHeader,
  formatDuration,
  formatFileSize,
  formatTimeOfDay,
  getEffectiveTimestamp,
} from '../utils/photoLogic';
import { getAccountAccessToken } from '../services/driveAuth';
import {
  downloadDrivePhoto,
  fetchAuthenticatedMediaBlobUrl,
  trashDriveMediaItem,
} from '../services/driveApi';
import { DriveImage } from './DriveImage';

interface PhotoLightboxProps {
  photo: DrivePhoto;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  isFavourite: boolean;
  onToggleFavourite: (photoKey: string) => void;
  onDownloaded: (photoKey: string) => void;
  onTrashed: (photoKey: string, movedInDrive: boolean) => void;
  language: AppLanguage;
}

export function PhotoLightbox({
  photo,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  isFavourite,
  onToggleFavourite,
  onDownloaded,
  onTrashed,
  language,
}: PhotoLightboxProps) {
  const t = COPY[language];
  const [showInfo, setShowInfo] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const ts = getEffectiveTimestamp(photo);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteOpen) setConfirmDeleteOpen(false);
        else onClose();
      }
      if (!confirmDeleteOpen) {
        if (e.key === 'ArrowLeft' && hasPrev) onPrev();
        if (e.key === 'ArrowRight' && hasNext) onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext, confirmDeleteOpen]);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setVideoUrl(null);
    setVideoError(false);

    if (photo.mediaType === 'video') {
      const token = getAccountAccessToken(photo.accountEmail);
      if (!token) {
        setVideoError(true);
        return;
      }
      setVideoLoading(true);
      fetchAuthenticatedMediaBlobUrl(photo.id, token)
        .then((blobUrl) => {
          if (!active) {
            URL.revokeObjectURL(blobUrl);
            return;
          }
          createdUrl = blobUrl;
          setVideoUrl(blobUrl);
        })
        .catch(() => {
          if (active) setVideoError(true);
        })
        .finally(() => {
          if (active) setVideoLoading(false);
        });
    } else {
      setVideoLoading(false);
    }

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [photo.id, photo.accountEmail, photo.mediaType]);

  const handleDownload = async () => {
    const token = getAccountAccessToken(photo.accountEmail);
    if (!token) return;
    setIsDownloading(true);
    try {
      await downloadDrivePhoto(photo, token);
      onDownloaded(photo.key);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = photo.webViewLink || '';
    if (navigator.share) {
      try {
        await navigator.share({
          title: photo.name,
          url: shareUrl || window.location.href,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    if (shareUrl && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast(t.copiedLink);
      setTimeout(() => setShareToast(null), 2200);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const token = getAccountAccessToken(photo.accountEmail);
      let movedInDrive = false;
      if (token) {
        const res = await trashDriveMediaItem(photo.id, token, photo.accountEmail);
        movedInDrive = res === 'trashed_in_drive';
      }
      setConfirmDeleteOpen(false);
      onTrashed(photo.key, movedInDrive);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={photo.name}
    >
      {/* Top Bar matching Screen 7 */}
      <div className="flex items-center justify-between px-3 sm:px-6 h-14 border-b border-slate-100 dark:border-slate-900 shrink-0 relative">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.close}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">
              {formatDateHeader(ts, Date.now(), language)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {formatTimeOfDay(ts)} · {photo.accountEmail}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavourite(photo.key)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.favorites}
          >
            <Star
              className={`w-5 h-5 ${
                isFavourite ? 'fill-amber-400 text-amber-400' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => setShowMoreMenu((v) => !v)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="More options"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        {showMoreMenu && (
          <div className="absolute right-4 top-13 z-20 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 text-xs">
            {photo.webViewLink && (
              <a
                href={photo.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShowMoreMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{t.openInDrive}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setShowMoreMenu(false);
                setShowInfo(true);
              }}
              className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Info className="w-4 h-4" />
              <span>{t.info}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Media Area */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-slate-50 dark:bg-black px-2 sm:px-12">
        {hasPrev && (
          <button
            type="button"
            onClick={onPrev}
            className="hidden sm:flex absolute left-3 z-10 w-11 h-11 rounded-full bg-white/85 dark:bg-slate-900/80 shadow-md items-center justify-center"
            aria-label="Previous item"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {photo.mediaType === 'video' ? (
          <div className="w-full h-full flex flex-col items-center justify-center">
            {videoLoading && (
              <div className="flex flex-col items-center gap-3 text-slate-600 dark:text-slate-300">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-xs">{t.loadingVideo}</p>
              </div>
            )}

            {!videoLoading && videoUrl && !videoError && (
              <video
                src={videoUrl}
                controls
                playsInline
                autoPlay
                onError={() => setVideoError(true)}
                className="max-w-full max-h-full rounded-xl bg-black"
              />
            )}

            {!videoLoading && videoError && (
              <div className="max-w-sm text-center space-y-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <p className="text-sm text-slate-700 dark:text-slate-200">{t.videoLoadError}</p>
                <div className="flex items-center justify-center gap-3">
                  {photo.webViewLink && (
                    <a
                      href={photo.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 rounded-xl bg-[#6380E8] text-white text-xs font-medium flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{t.openInDrive}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t.download}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <DriveImage
            photo={photo}
            sizePx={1600}
            preferFullRes
            loading="eager"
            className="max-w-full max-h-full object-contain select-none"
          />
        )}

        {hasNext && (
          <button
            type="button"
            onClick={onNext}
            className="hidden sm:flex absolute right-3 z-10 w-11 h-11 rounded-full bg-white/85 dark:bg-slate-900/80 shadow-md items-center justify-center"
            aria-label="Next item"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {shareToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs shadow-lg">
            {shareToast}
          </div>
        )}

        {/* Info Overlay */}
        {showInfo && (
          <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:w-80 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-xl p-4 text-xs space-y-2.5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="font-display font-semibold text-sm">{photo.name}</p>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                {t.close}
              </button>
            </div>
            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">{t.fromAccount}</span>
                <span className="truncate font-medium text-slate-900 dark:text-white">
                  {photo.accountEmail}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">{t.folder}</span>
                <span className="truncate">{photo.folderName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">{t.capturedOn}</span>
                <span>{formatDateHeader(ts, Date.now(), language)}</span>
              </div>
              {photo.mediaType === 'video' && photo.durationMillis ? (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">{t.durationLabel}</span>
                  <span className="tabular-nums">{formatDuration(photo.durationMillis)}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">{t.dimensions}</span>
                <span className="tabular-nums">
                  {photo.width && photo.height ? `${photo.width} × ${photo.height}` : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">{t.fileSize}</span>
                <span className="tabular-nums">{formatFileSize(photo.sizeBytes)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 4-Action Bar matching Screen 7 (Share | Download | Delete | Info) */}
      <div className="h-16 px-4 border-t border-slate-100 dark:border-slate-900 grid grid-cols-4 items-center shrink-0">
        <button
          type="button"
          onClick={handleShare}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-slate-700 dark:text-slate-200 hover:text-[#6380E8]"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-[11px] font-medium">{t.share}</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-slate-700 dark:text-slate-200 hover:text-[#6380E8] disabled:opacity-50"
        >
          <Download className="w-5 h-5" />
          <span className="text-[11px] font-medium">{t.download}</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-slate-700 dark:text-slate-200 hover:text-red-600"
        >
          <Trash2 className="w-5 h-5" />
          <span className="text-[11px] font-medium">{t.deleteItem}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
            showInfo ? 'text-[#6380E8]' : 'text-slate-700 dark:text-slate-200 hover:text-[#6380E8]'
          }`}
        >
          <Info className="w-5 h-5" />
          <span className="text-[11px] font-medium">{t.info}</span>
        </button>
      </div>

      {/* Explicit Delete Confirmation Dialog (MANDATORY per Workspace Integration) */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-xs px-5"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl">
            <div className="space-y-1.5">
              <h3 id="delete-dialog-title" className="font-display text-base font-bold">
                {t.deleteConfirmTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.deleteConfirmBody} ({photo.name})
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
