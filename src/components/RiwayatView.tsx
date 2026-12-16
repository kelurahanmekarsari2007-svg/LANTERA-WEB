import { useMemo, useState } from 'react';
import {
  FileText,
  Megaphone,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  cancelCitizenReport,
  cancelLetterRequest,
  deleteCitizenReport,
  deleteLetterRequest,
} from '../services/lanteraRepository';
import {
  LETTER_TYPE_META,
  LetterStatus,
  REPORT_CATEGORY_META,
  ReportStatus,
  type CitizenReport,
  type LetterRequest,
  type PortalSettings,
} from '../types/lantera';
import { formatDateId } from '../utils/recapCalculator';
import { OfficialLetterPreviewModal } from './OfficialLetterPreviewModal';
import {
  AttachmentStrip,
  LetterStatusIndicator,
  ReportStatusIndicator,
  UrgencyIndicator,
} from './StatusText';

interface RiwayatViewProps {
  letters: LetterRequest[];
  reports: CitizenReport[];
  isLoading: boolean;
  portalSettings?: PortalSettings;
  onNavigateTab: (tab: 'SURAT' | 'PENGADUAN') => void;
  onNotify: (title: string, message: string, isError?: boolean) => void;
}

export function RiwayatView({
  letters,
  reports,
  isLoading,
  portalSettings,
  onNavigateTab,
  onNotify,
}: RiwayatViewProps) {
  const [filterType, setFilterType] = useState<'SEMUA' | 'SURAT' | 'PENGADUAN'>('SEMUA');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewLetter, setPreviewLetter] = useState<LetterRequest | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emptyImgError, setEmptyImgError] = useState(false);

  const combinedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: (
      | { kind: 'SURAT'; sortMs: number; item: LetterRequest }
      | { kind: 'PENGADUAN'; sortMs: number; item: CitizenReport }
    )[] = [];

    if (filterType === 'SEMUA' || filterType === 'SURAT') {
      for (const item of letters) {
        const matches =
          !q ||
          item.trackingCode.toLowerCase().includes(q) ||
          item.applicantName.toLowerCase().includes(q) ||
          item.purpose.toLowerCase().includes(q) ||
          LETTER_TYPE_META[item.letterType].title.toLowerCase().includes(q);
        if (matches) {
          list.push({
            kind: 'SURAT',
            sortMs: item.createdAt?.toMillis?.() ?? 0,
            item,
          });
        }
      }
    }

    if (filterType === 'SEMUA' || filterType === 'PENGADUAN') {
      for (const item of reports) {
        const matches =
          !q ||
          item.ticketCode.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q);
        if (matches) {
          list.push({
            kind: 'PENGADUAN',
            sortMs: item.createdAt?.toMillis?.() ?? 0,
            item,
          });
        }
      }
    }

    return list.sort((a, b) => b.sortMs - a.sortMs);
  }, [letters, reports, filterType, searchQuery]);

  const handleCancelLetter = async (item: LetterRequest) => {
    setBusyId(item.id);
    try {
      await cancelLetterRequest(item.id);
      onNotify('Surat Dibatalkan', `Pengajuan ${item.trackingCode} telah dibatalkan.`);
    } catch (err) {
      onNotify(
        'Gagal Membatalkan',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLetter = async (item: LetterRequest) => {
    setBusyId(item.id);
    try {
      await deleteLetterRequest(item.id);
      onNotify('Riwayat Dihapus', `Pengajuan ${item.trackingCode} dihapus dari daftar.`);
    } catch (err) {
      onNotify('Gagal Menghapus', err instanceof Error ? err.message : 'Terjadi kesalahan.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelReport = async (item: CitizenReport) => {
    setBusyId(item.id);
    try {
      await cancelCitizenReport(item.id);
      onNotify('Laporan Dibatalkan', `Tiket ${item.ticketCode} telah dibatalkan.`);
    } catch (err) {
      onNotify(
        'Gagal Membatalkan',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReport = async (item: CitizenReport) => {
    setBusyId(item.id);
    try {
      await deleteCitizenReport(item.id);
      onNotify('Laporan Dihapus', `Tiket ${item.ticketCode} dihapus dari daftar.`);
    } catch (err) {
      onNotify('Gagal Menghapus', err instanceof Error ? err.message : 'Terjadi kesalahan.', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#151E1A] dark:text-[#E0E4E0]">
            Riwayat & Pelacakan Layanan
          </h2>
          <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
            Pantau status permohonan surat dan tindak lanjut pengaduan Anda.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-[#F0F5F2] dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] self-start">
          {(['SEMUA', 'SURAT', 'PENGADUAN'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filterType === tab
                  ? 'bg-white dark:bg-[#252C28] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                  : 'text-[#3F4944] dark:text-[#BFC9C2]'
              }`}
            >
              {tab === 'SEMUA' ? 'Semua' : tab === 'SURAT' ? 'Surat' : 'Pengaduan'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#3F4944] dark:text-[#BFC9C2] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari kode pelacakan (LTR-/ADU-), nama pemohon, atau judul laporan..."
          className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A]"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-xl border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] animate-pulse"
            />
          ))}
        </div>
      ) : combinedItems.length === 0 ? (
        <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-10 text-center space-y-4">
          {!emptyImgError && (
            <img
              src="/images/empty-riwayat.jpg"
              alt="Belum ada riwayat layanan"
              referrerPolicy="no-referrer"
              onError={() => setEmptyImgError(true)}
              className="w-40 h-32 mx-auto rounded-lg object-cover border border-[#DCE5DF] dark:border-[#2F3733]"
            />
          )}
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Belum ada riwayat pengajuan atau laporan
            </h3>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] max-w-md mx-auto">
              Mulai ajukan surat keterangan resmi atau laporkan kondisi lingkungan Kelurahan
              Mekarsari.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('SURAT')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C43] text-white text-xs font-semibold hover:bg-[#094733]"
            >
              <FileText className="w-4 h-4" />
              Ajukan Surat
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('PENGADUAN')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold hover:bg-[#F6F9F7] dark:hover:bg-[#1A221E]"
            >
              <Megaphone className="w-4 h-4" />
              Buat Pengaduan
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {combinedItems.map((entry) => {
            if (entry.kind === 'SURAT') {
              const item = entry.item;
              const meta = LETTER_TYPE_META[item.letterType];
              const canCancel = item.status === LetterStatus.DIAJUKAN;
              const canDelete =
                item.status === LetterStatus.DIAJUKAN || item.status === LetterStatus.DIBATALKAN;
              return (
                <article
                  key={`letter-${item.id}`}
                  className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                        <span className="font-mono-tabular font-semibold text-[#0D5C43] dark:text-[#7ED8B5]">
                          {item.trackingCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{meta.shortCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateId(item.createdAt)}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                        {meta.title} — {item.applicantName}
                      </h3>
                    </div>
                    <LetterStatusIndicator status={item.status} />
                  </div>

                  <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
                    Keperluan: {item.purpose}
                  </p>
                  {item.letterNumber && (
                    <p className="text-xs font-mono-tabular text-[#151E1A] dark:text-[#E0E4E0]">
                      Nomor Surat: {item.letterNumber}
                    </p>
                  )}
                  {item.notes && (
                    <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] bg-[#F6F9F7] dark:bg-[#1A221E] p-2.5 rounded-lg">
                      Catatan: {item.notes}
                    </p>
                  )}

                  <AttachmentStrip
                    items={[
                      { label: 'e-KTP', base64: item.ktpPhotoBase64 },
                      { label: 'Pengantar RT/RW', base64: item.pengantarPhotoBase64 },
                      ...(item.usahaPhotoBase64
                        ? [{ label: 'Foto Usaha', base64: item.usahaPhotoBase64 }]
                        : []),
                      ...(item.optionalPhotoBase64
                        ? [{ label: 'Dokumen Pendukung', base64: item.optionalPhotoBase64 }]
                        : []),
                    ]}
                  />

                  <div className="pt-3 border-t border-[#DCE5DF] dark:border-[#2F3733] flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewLetter(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D5C43] dark:border-[#7ED8B5] text-xs font-semibold text-[#0D5C43] dark:text-[#7ED8B5] hover:bg-[#0D5C43]/5 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Pratinjau & PDF Surat
                    </button>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCancelLetter(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#8C5200] dark:text-[#F6BD60] hover:bg-[#FFF5E5] dark:hover:bg-[#252C28] whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Batalkan
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDeleteLetter(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>
                </article>
              );
            }

            const item = entry.item;
            const catMeta = REPORT_CATEGORY_META[item.category];
            const canCancel = item.status === ReportStatus.TERKIRIM;
            const canDelete =
              item.status === ReportStatus.TERKIRIM || item.status === ReportStatus.DIBATALKAN;

            return (
              <article
                key={`report-${item.id}`}
                className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                      <span className="font-mono-tabular font-semibold text-[#C87D0A] dark:text-[#F6BD60]">
                        {item.ticketCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{catMeta.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateId(item.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <UrgencyIndicator urgency={item.urgency} />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                      {item.title}
                    </h3>
                  </div>
                  <ReportStatusIndicator status={item.status} />
                </div>

                <p className="text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2]">
                  Lokasi: {item.location}
                </p>
                <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">{item.description}</p>
                {item.adminNotes && (
                  <p className="text-xs text-[#151E1A] dark:text-[#E0E4E0] bg-[#F6F9F7] dark:bg-[#1A221E] p-3 rounded-lg">
                    Tanggapan Petugas: {item.adminNotes}
                  </p>
                )}

                {(canCancel || canDelete) && (
                  <div className="pt-3 border-t border-[#DCE5DF] dark:border-[#2F3733] flex justify-end gap-2">
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCancelReport(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#8C5200] dark:text-[#F6BD60] hover:bg-[#FFF5E5] dark:hover:bg-[#252C28] whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Batalkan
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDeleteReport(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {previewLetter && (
        <OfficialLetterPreviewModal
          request={previewLetter}
          portalSettings={portalSettings}
          onClose={() => setPreviewLetter(null)}
        />
      )}
    </div>
  );
}
