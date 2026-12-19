import { useEffect, useState } from 'react';
import { Film, ImageOff } from 'lucide-react';
import type { DrivePhoto } from '../types/gallery';
import { getAccountAccessToken } from '../services/driveAuth';
import { fetchAuthenticatedMediaBlobUrl } from '../services/driveApi';
import { getSizedThumbnailUrl } from '../utils/photoLogic';

interface DriveImageProps {
  photo: DrivePhoto;
  sizePx?: number;
  preferFullRes?: boolean;
  className?: string;
  alt?: string;
  loading?: 'lazy' | 'eager';
}

export function DriveImage({
  photo,
  sizePx = 480,
  preferFullRes = false,
  className = '',
  alt,
  loading = 'lazy',
}: DriveImageProps) {
  const initialThumb = getSizedThumbnailUrl(photo.thumbnailLink, sizePx);
  const [src, setSrc] = useState<string | undefined>(initialThumb);
  const [triedAuthBlob, setTriedAuthBlob] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;

    const nextThumb = getSizedThumbnailUrl(photo.thumbnailLink, sizePx);
    setSrc(nextThumb);
    setTriedAuthBlob(false);
    setFailed(false);

    // Only fetch raw blob for images when preferFullRes or missing thumbnailLink
    // (videos use <video> in Lightbox rather than loading large video blobs into <img>)
    if (photo.mediaType === 'image' && (preferFullRes || !nextThumb)) {
      const token = getAccountAccessToken(photo.accountEmail);
      if (token) {
        setTriedAuthBlob(true);
        fetchAuthenticatedMediaBlobUrl(photo.id, token)
          .then((blobUrl) => {
            if (!active) {
              URL.revokeObjectURL(blobUrl);
              return;
            }
            createdBlobUrl = blobUrl;
            setSrc(blobUrl);
            setFailed(false);
          })
          .catch(() => {
            if (active && !nextThumb) {
              setFailed(true);
            }
          });
      } else if (!nextThumb) {
        setFailed(true);
      }
    } else if (photo.mediaType === 'video' && !nextThumb) {
      setFailed(true);
    }

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [photo.id, photo.accountEmail, photo.thumbnailLink, photo.mediaType, sizePx, preferFullRes]);

  const handleError = () => {
    if (photo.mediaType === 'image' && !triedAuthBlob) {
      const token = getAccountAccessToken(photo.accountEmail);
      if (token) {
        setTriedAuthBlob(true);
        fetchAuthenticatedMediaBlobUrl(photo.id, token)
          .then((blobUrl) => {
            setSrc(blobUrl);
            setFailed(false);
          })
          .catch(() => {
            setFailed(true);
          });
        return;
      }
    }
    setFailed(true);
  };

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-2 text-center ${
          photo.mediaType === 'video'
            ? 'bg-slate-900 text-slate-300'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
        } ${className}`}
      >
        {photo.mediaType === 'video' ? (
          <Film className="w-6 h-6 mb-1 opacity-80" />
        ) : (
          <ImageOff className="w-5 h-5 mb-1 opacity-70" />
        )}
        <span className="text-[10px] leading-tight line-clamp-2 break-all">{photo.name}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || photo.name}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
