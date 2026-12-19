import { MoreVertical, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage, LinkedAccount } from '../types/gallery';
import { COPY } from '../utils/i18n';
import { formatStorageGB, getUsagePercent } from '../utils/photoLogic';
import { GoogleDriveLogo, GoogleGLogo } from './GalleryMark';

interface AccountsViewProps {
  accounts: LinkedAccount[];
  onAddAccount: () => void;
  onReconnectAccount: (email: string) => void;
  onSyncAccount: (email: string) => void;
  onRemoveAccount: (email: string) => void;
  onOpenAccountPhotos: (email: string) => void;
  isAddingAccount: boolean;
  language: AppLanguage;
}

export function AccountsView({
  accounts,
  onAddAccount,
  onReconnectAccount,
  onSyncAccount,
  onRemoveAccount,
  onOpenAccountPhotos,
  isAddingAccount,
  language,
}: AccountsViewProps) {
  const t = COPY[language];
  const [openMenuEmail, setOpenMenuEmail] = useState<string | null>(null);

  return (
    <div className="px-4 sm:px-6 py-4 pb-28 lg:pb-10 max-w-3xl mx-auto space-y-5">
      {/* Top Connected Accounts Banner Card matching Screen 4 */}
      <div className="rounded-3xl bg-[#EEF2FF] dark:bg-indigo-950/40 border border-indigo-100/80 dark:border-indigo-900/40 p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 shadow-xs flex items-center justify-center shrink-0">
            <GoogleDriveLogo className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {t.connectedAccounts}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {accounts.length} {t.accountsLinked}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddAccount}
          disabled={isAddingAccount}
          className="w-full h-11 rounded-2xl bg-[#D9E2FF] hover:bg-[#CBD7FF] dark:bg-indigo-900/70 dark:hover:bg-indigo-800/80 text-[#3B55C4] dark:text-indigo-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{isAddingAccount ? t.signingIn : t.addAccount}</span>
        </button>
      </div>

      {/* Per-Account List with Storage Progress Bars matching Screen 4 */}
      <div className="space-y-3">
        {accounts.map((acc) => {
          const used = acc.storageQuota?.usageBytes ?? 0;
          const limit = acc.storageQuota?.limitBytes ?? 15 * 1024 * 1024 * 1024;
          const pct = getUsagePercent(used, limit);
          const menuOpen = openMenuEmail === acc.email;

          return (
            <div
              key={acc.email}
              className="relative rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAccountPhotos(acc.email)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <div className="w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <GoogleGLogo className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {acc.email}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {acc.status === 'expired'
                        ? acc.lastSyncedAt
                          ? t.reconnect
                          : t.connectAccount
                        : acc.status === 'loading'
                        ? `${t.syncingCount} (${(acc.photoCount + acc.videoCount).toLocaleString()})…`
                        : acc.storageQuota
                        ? `${formatStorageGB(used)} ${t.usedOf} ${formatStorageGB(limit)}`
                        : `${acc.photoCount} ${t.photos} · ${acc.videoCount} ${t.videos}`}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {acc.status === 'expired' && (
                    <button
                      type="button"
                      onClick={() => onReconnectAccount(acc.email)}
                      className="min-h-[36px] px-3 rounded-xl bg-[#6883E8] text-white text-xs font-medium hover:bg-[#5671DC] flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{acc.lastSyncedAt ? t.reconnect : t.connectAccount}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpenMenuEmail(menuOpen ? null : acc.email)}
                    className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label={`Manage ${acc.email}`}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress bar + percentage */}
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8BA1F2] to-[#748BE8] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums w-9 text-right">
                  {pct}%
                </span>
              </div>

              {/* Quick action popover */}
              {menuOpen && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuEmail(null);
                      onSyncAccount(acc.email);
                    }}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.syncNow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuEmail(null);
                      onRemoveAccount(acc.email);
                    }}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.unlink}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
