import { HelpCircle, X } from 'lucide-react';
import type { AppLanguage } from '../types/gallery';
import { COPY } from '../utils/i18n';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
}

export function HelpModal({ isOpen, onClose, language }: HelpModalProps) {
  if (!isOpen) return null;
  const t = COPY[language];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t.helpTitle}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#6380E8]" />
            <h2 className="font-display text-base font-bold">{t.helpTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>{t.helpBody1}</p>
          <p>{t.helpBody2}</p>
          <p>{t.helpBody3}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-11 rounded-2xl bg-[#7A94EA] hover:bg-[#6680E6] text-white text-sm font-semibold"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
