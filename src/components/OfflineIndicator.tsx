import { WifiOff } from 'lucide-react';
import type { AppLanguage } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator({ language }: { language: AppLanguage }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  const t = COPY[language];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-600 text-white px-3.5 py-1.5 text-xs font-medium shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t.offlineMode}</span>
    </div>
  );
}
