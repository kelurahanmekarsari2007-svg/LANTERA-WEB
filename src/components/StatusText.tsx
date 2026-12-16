import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Send,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  LETTER_STATUS_LABEL,
  LetterStatus,
  REPORT_STATUS_LABEL,
  REPORT_URGENCY_LABEL,
  ReportStatus,
  ReportUrgency,
} from '../types/lantera';
import { toImageDataUrl } from '../utils/imageCompression';

export function LetterStatusIndicator({ status }: { status: LetterStatus }) {
  switch (status) {
    case LetterStatus.SELESAI:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] dark:text-[#7ED8B5] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {LETTER_STATUS_LABEL[status]}
        </span>
      );
    case LetterStatus.DIPROSES:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C5200] dark:text-[#F6BD60] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {LETTER_STATUS_LABEL[status]}
        </span>
      );
    case LetterStatus.DIBATALKAN:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          {LETTER_STATUS_LABEL[status]}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4E6E] dark:text-[#A6CCE0] whitespace-nowrap">
          <Send className="w-3.5 h-3.5 shrink-0" />
          {LETTER_STATUS_LABEL[LetterStatus.DIAJUKAN]}
        </span>
      );
  }
}

export function ReportStatusIndicator({ status }: { status: ReportStatus }) {
  switch (status) {
    case ReportStatus.SELESAI:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D38] dark:text-[#7ED8B5] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {REPORT_STATUS_LABEL[status]}
        </span>
      );
    case ReportStatus.DITINDAKLANJUTI:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C5200] dark:text-[#F6BD60] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {REPORT_STATUS_LABEL[status]}
        </span>
      );
    case ReportStatus.DIBATALKAN:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          {REPORT_STATUS_LABEL[status]}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4E6E] dark:text-[#A6CCE0] whitespace-nowrap">
          <Send className="w-3.5 h-3.5 shrink-0" />
          {REPORT_STATUS_LABEL[ReportStatus.TERKIRIM]}
        </span>
      );
  }
}

export function UrgencyIndicator({ urgency }: { urgency: ReportUrgency }) {
  if (urgency === ReportUrgency.MENDESAK) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] whitespace-nowrap">
        <Zap className="w-3.5 h-3.5 shrink-0" />
        {REPORT_URGENCY_LABEL[urgency]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      {REPORT_URGENCY_LABEL[urgency]}
    </span>
  );
}

export interface AttachmentItem {
  label: string;
  base64: string;
}

export function AttachmentStrip({ items }: { items: AttachmentItem[] }) {
  const [preview, setPreview] = useState<AttachmentItem | null>(null);
  const validItems = items.filter((item) => toImageDataUrl(item.base64));
  if (validItems.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-3 pt-2">
        {validItems.map((item) => {
          const src = toImageDataUrl(item.base64);
          if (!src) return null;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setPreview(item)}
              className="group relative flex items-center gap-2.5 pr-3 pl-1.5 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#1A221E] hover:border-[#0D5C43] dark:hover:border-[#7ED8B5] transition-colors text-left"
            >
              <img
                src={src}
                alt={item.label}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded object-cover border border-[#DCE5DF] dark:border-[#2F3733] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0] truncate">
                  {item.label}
                </p>
                <p className="text-[11px] text-[#0D5C43] dark:text-[#7ED8B5] inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  Pratinjau
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${preview.label}`}
        >
          <div className="max-w-2xl w-full bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DCE5DF] dark:border-[#2F3733]">
              <h3 className="text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                {preview.label}
              </h3>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="p-2 rounded-lg text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
                aria-label="Tutup pratinjau"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#09100D] flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={toImageDataUrl(preview.base64) ?? ''}
                alt={preview.label}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[68vh] object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
