import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileJson,
  FileText,
  Globe,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteAnnouncement,
  processCitizenReport,
  processLetterRequest,
  saveAnnouncement,
  savePortalSettings,
  seedDefaultAnnouncements,
} from '../services/lanteraRepository';
import {
  DEFAULT_PORTAL_SETTINGS,
  LETTER_STATUS_LABEL,
  LETTER_TYPE_META,
  LetterStatus,
  OfficialSignerRole,
  REPORT_CATEGORY_META,
  REPORT_STATUS_LABEL,
  ReportStatus,
  type CitizenReport,
  type LetterRequest,
  type PortalSettings,
  type VillageAnnouncement,
} from '../types/lantera';
import { defaultLetterNumberTemplate, downloadAdminRecapPdf } from '../utils/pdfExport';
import {
  calculateAdminRecap,
  currentWibDateTriple,
  formatDateId,
  getAvailableYears,
  MONTH_NAMES_ID,
  RecapPeriodMode,
  RecapServiceScope,
} from '../utils/recapCalculator';
import { OfficialLetterPreviewModal } from './OfficialLetterPreviewModal';
import {
  AttachmentStrip,
  LetterStatusIndicator,
  ReportStatusIndicator,
  UrgencyIndicator,
} from './StatusText';

interface PetugasViewProps {
  staffEmail: string;
  allLetters: LetterRequest[];
  allReports: CitizenReport[];
  portalSettings: PortalSettings;
  announcements: VillageAnnouncement[];
  isLoading: boolean;
  onNotify: (title: string, message: string, isError?: boolean) => void;
}

export function PetugasView({
  staffEmail,
  allLetters,
  allReports,
  portalSettings,
  announcements,
  isLoading,
  onNotify,
}: PetugasViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'ANTREAN' | 'REKAP' | 'MAINTENANCE'>('ANTREAN');
  const [queueFilter, setQueueFilter] = useState<'SEMUA' | 'SURAT' | 'PENGADUAN'>('SEMUA');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [processingLetter, setProcessingLetter] = useState<LetterRequest | null>(null);
  const [letterStatus, setLetterStatus] = useState<LetterStatus>(LetterStatus.DIPROSES);
  const [letterNumber, setLetterNumber] = useState('');
  const [signerRole, setSignerRole] = useState<OfficialSignerRole>(OfficialSignerRole.LURAH);
  const [letterNotes, setLetterNotes] = useState('');

  const [processingReport, setProcessingReport] = useState<CitizenReport | null>(null);
  const [reportStatus, setReportStatus] = useState<ReportStatus>(ReportStatus.DITINDAKLANJUTI);
  const [reportAdminNotes, setReportAdminNotes] = useState('');

  const [previewLetter, setPreviewLetter] = useState<LetterRequest | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Maintenance state
  const [settingsForm, setSettingsForm] = useState<PortalSettings>(portalSettings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSeedingAnnouncements, setIsSeedingAnnouncements] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<{
    id?: string;
    tag: string;
    title: string;
    dateLabel: string;
    summary: string;
    fullContent: string;
    location: string;
    isActive: boolean;
  } | null>(null);
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);

  useEffect(() => {
    setSettingsForm(portalSettings);
  }, [portalSettings]);

  // Recap state
  const today = useMemo(() => currentWibDateTriple(), []);
  const [recapMode, setRecapMode] = useState<RecapPeriodMode>(RecapPeriodMode.BULANAN);
  const [recapScope, setRecapScope] = useState<RecapServiceScope>(RecapServiceScope.SEMUA);
  const [recapYear, setRecapYear] = useState<number>(today.year);
  const [recapMonth, setRecapMonth] = useState<number>(today.month);
  const [recapDay, setRecapDay] = useState<number>(today.day);
  const [isExportingRecap, setIsExportingRecap] = useState(false);

  const availableYears = useMemo(
    () => getAvailableYears(allLetters, allReports, today.year),
    [allLetters, allReports, today.year]
  );

  const recap = useMemo(
    () =>
      calculateAdminRecap({
        letters: allLetters,
        reports: allReports,
        mode: recapMode,
        scope: recapScope,
        year: recapYear,
        monthZeroBased: recapMonth,
        dayOfMonth: recapDay,
      }),
    [allLetters, allReports, recapMode, recapScope, recapYear, recapMonth, recapDay]
  );

  const queueEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: (
      | { kind: 'SURAT'; sortMs: number; item: LetterRequest }
      | { kind: 'PENGADUAN'; sortMs: number; item: CitizenReport }
    )[] = [];

    if (queueFilter === 'SEMUA' || queueFilter === 'SURAT') {
      for (const item of allLetters) {
        const match =
          !q ||
          item.trackingCode.toLowerCase().includes(q) ||
          item.applicantName.toLowerCase().includes(q) ||
          item.nik.includes(q) ||
          LETTER_TYPE_META[item.letterType].title.toLowerCase().includes(q);
        if (match) {
          list.push({ kind: 'SURAT', sortMs: item.createdAt?.toMillis?.() ?? 0, item });
        }
      }
    }

    if (queueFilter === 'SEMUA' || queueFilter === 'PENGADUAN') {
      for (const item of allReports) {
        const match =
          !q ||
          item.ticketCode.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q);
        if (match) {
          list.push({ kind: 'PENGADUAN', sortMs: item.createdAt?.toMillis?.() ?? 0, item });
        }
      }
    }

    return list.sort((a, b) => b.sortMs - a.sortMs);
  }, [allLetters, allReports, queueFilter, searchQuery]);

  const openProcessLetter = (item: LetterRequest) => {
    setProcessingLetter(item);
    setLetterStatus(
      item.status === LetterStatus.DIAJUKAN ? LetterStatus.DIPROSES : item.status
    );
    setLetterNumber(item.letterNumber?.trim() || defaultLetterNumberTemplate(item.letterType));
    setSignerRole(item.signerRole ?? OfficialSignerRole.LURAH);
    setLetterNotes(item.notes ?? '');
  };

  const handleSaveLetterProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processingLetter) return;
    setIsSaving(true);
    try {
      await processLetterRequest({
        requestId: processingLetter.id,
        newStatus: letterStatus,
        notes: letterNotes,
        letterNumber,
        signerRole,
      });
      onNotify(
        `Status Surat: ${LETTER_STATUS_LABEL[letterStatus]}`,
        `Permohonan ${processingLetter.trackingCode} telah diperbarui.`
      );
      setProcessingLetter(null);
    } catch (err) {
      onNotify(
        'Gagal Memproses Surat',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openProcessReport = (item: CitizenReport) => {
    setProcessingReport(item);
    setReportStatus(
      item.status === ReportStatus.TERKIRIM ? ReportStatus.DITINDAKLANJUTI : item.status
    );
    setReportAdminNotes(item.adminNotes ?? '');
  };

  const handleSaveReportProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processingReport) return;
    setIsSaving(true);
    try {
      await processCitizenReport({
        reportId: processingReport.id,
        newStatus: reportStatus,
        adminNotes: reportAdminNotes,
      });
      onNotify(
        `Status Pengaduan: ${REPORT_STATUS_LABEL[reportStatus]}`,
        `Tiket ${processingReport.ticketCode} telah diperbarui.`
      );
      setProcessingReport(null);
    } catch (err) {
      onNotify(
        'Gagal Memproses Pengaduan',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportRecapPdf = async () => {
    setIsExportingRecap(true);
    try {
      await downloadAdminRecapPdf(recap, staffEmail);
      onNotify('PDF Rekap Diunduh', `Laporan rekap periode ${recap.periodTitle} berhasil diunduh.`);
    } catch (err) {
      onNotify('Gagal Ekspor PDF', err instanceof Error ? err.message : 'Terjadi kesalahan.', true);
    } finally {
      setIsExportingRecap(false);
    }
  };

  const handleSavePortalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await savePortalSettings(settingsForm);
      onNotify(
        'Pengaturan Disimpan',
        'Informasi kantor dan penanda tangan surat resmi telah diperbarui.'
      );
    } catch (err) {
      onNotify(
        'Gagal Menyimpan Pengaturan',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSeedDefaults = async () => {
    setIsSeedingAnnouncements(true);
    try {
      await seedDefaultAnnouncements();
      onNotify('Pengumuman Dimuat', '4 pengumuman bawaan kelurahan berhasil ditambahkan.');
    } catch (err) {
      onNotify(
        'Gagal Memuat Pengumuman',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setIsSeedingAnnouncements(false);
    }
  };

  const handleSaveAnnouncementForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnnouncement) return;
    setIsSavingAnnouncement(true);
    try {
      await saveAnnouncement(editingAnnouncement);
      onNotify(
        editingAnnouncement.id ? 'Pengumuman Diperbarui' : 'Pengumuman Ditambahkan',
        editingAnnouncement.title
      );
      setEditingAnnouncement(null);
    } catch (err) {
      onNotify(
        'Gagal Menyimpan Pengumuman',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncementItem = async (item: VillageAnnouncement) => {
    try {
      await deleteAnnouncement(item.id);
      onNotify('Pengumuman Dihapus', `"${item.title}" dihapus dari daftar.`);
    } catch (err) {
      onNotify(
        'Gagal Menghapus Pengumuman',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        true
      );
    }
  };

  const handleDownloadBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: staffEmail,
      portalSettings,
      announcements,
      letters: allLetters,
      reports: allReports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.download = `LANTERA_Backup_${dateStamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(
      'Cadangan Data Diunduh',
      `Arsip ${allLetters.length} surat, ${allReports.length} pengaduan, dan ${announcements.length} pengumuman diekspor.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#151E1A] dark:text-[#E0E4E0]">
            Loket Petugas Kelurahan Mekarsari
          </h2>
          <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
            Petugas aktif: <span className="font-mono-tabular">{staffEmail}</span>
          </p>
        </div>
        <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#F0F5F2] dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] self-start">
          <button
            type="button"
            onClick={() => setActiveSubTab('ANTREAN')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSubTab === 'ANTREAN'
                ? 'bg-white dark:bg-[#252C28] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                : 'text-[#3F4944] dark:text-[#BFC9C2]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Antrean Berkas
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('REKAP')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSubTab === 'REKAP'
                ? 'bg-white dark:bg-[#252C28] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                : 'text-[#3F4944] dark:text-[#BFC9C2]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Rekap Layanan
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('MAINTENANCE')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSubTab === 'MAINTENANCE'
                ? 'bg-white dark:bg-[#252C28] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                : 'text-[#3F4944] dark:text-[#BFC9C2]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Kelola & Maintenance
          </button>
        </div>
      </div>

      {activeSubTab === 'ANTREAN' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#3F4944] dark:text-[#BFC9C2] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode LTR-/ADU-, nama warga, NIK, atau judul..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A]"
              />
            </div>
            <div className="inline-flex p-1 rounded-lg bg-[#F0F5F2] dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] self-start">
              {(['SEMUA', 'SURAT', 'PENGADUAN'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQueueFilter(f)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    queueFilter === f
                      ? 'bg-white dark:bg-[#252C28] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                      : 'text-[#3F4944] dark:text-[#BFC9C2]'
                  }`}
                >
                  {f === 'SEMUA' ? 'Semua' : f === 'SURAT' ? 'Surat' : 'Pengaduan'}
                </button>
              ))}
            </div>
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
          ) : queueEntries.length === 0 ? (
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-8 text-center text-sm text-[#3F4944] dark:text-[#BFC9C2]">
              Tidak ada berkas dalam antrean saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              {queueEntries.map((entry) => {
                if (entry.kind === 'SURAT') {
                  const item = entry.item;
                  const meta = LETTER_TYPE_META[item.letterType];
                  return (
                    <article
                      key={`staff-letter-${item.id}`}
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
                            {item.applicantName}{' '}
                            <span className="font-mono-tabular text-xs font-normal text-[#3F4944] dark:text-[#BFC9C2]">
                              ({item.nik})
                            </span>
                          </h3>
                        </div>
                        <LetterStatusIndicator status={item.status} />
                      </div>

                      <div className="text-xs text-[#3F4944] dark:text-[#BFC9C2] space-y-1">
                        <p>
                          Keperluan: <span className="text-[#151E1A] dark:text-[#E0E4E0]">{item.purpose}</span>
                        </p>
                        <p className="font-mono-tabular">
                          Telp/WA: {item.phone} {item.rtRw ? `· ${item.rtRw}` : ''}
                        </p>
                        {item.letterNumber && (
                          <p className="font-mono-tabular text-[#0D5C43] dark:text-[#7ED8B5]">
                            Nomor Surat: {item.letterNumber}
                          </p>
                        )}
                      </div>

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

                      <div className="pt-3 border-t border-[#DCE5DF] dark:border-[#2F3733] flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewLetter(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold hover:bg-[#F6F9F7] dark:hover:bg-[#252C28] whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Cetak / Unduh PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => openProcessLetter(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Proses Surat
                        </button>
                      </div>
                    </article>
                  );
                }

                const item = entry.item;
                return (
                  <article
                    key={`staff-report-${item.id}`}
                    className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                          <span className="font-mono-tabular font-semibold text-[#C87D0A] dark:text-[#F6BD60]">
                            {item.ticketCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{REPORT_CATEGORY_META[item.category].label}</span>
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
                      <p className="text-xs bg-[#F6F9F7] dark:bg-[#1A221E] p-2.5 rounded-lg">
                        Catatan Petugas: {item.adminNotes}
                      </p>
                    )}
                    <div className="pt-3 border-t border-[#DCE5DF] dark:border-[#2F3733] flex justify-end">
                      <button
                        type="button"
                        onClick={() => openProcessReport(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tindak Lanjuti
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* REKAP LAYANAN TAB */
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                  Periode Rekap
                </label>
                <div className="inline-flex p-1 rounded-lg bg-[#F0F5F2] dark:bg-[#0E1512] border border-[#DCE5DF] dark:border-[#2F3733]">
                  {[RecapPeriodMode.HARIAN, RecapPeriodMode.BULANAN, RecapPeriodMode.TAHUNAN].map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setRecapMode(m)}
                        className={`px-3 py-1 rounded text-xs font-semibold ${
                          recapMode === m
                            ? 'bg-white dark:bg-[#161D1A] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                            : 'text-[#3F4944] dark:text-[#BFC9C2]'
                        }`}
                      >
                        {m === RecapPeriodMode.HARIAN
                          ? 'Harian'
                          : m === RecapPeriodMode.BULANAN
                            ? 'Bulanan'
                            : 'Tahunan'}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                  Cakupan
                </label>
                <select
                  value={recapScope}
                  onChange={(e) => setRecapScope(e.target.value as RecapServiceScope)}
                  className="px-3 py-2 text-xs rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                >
                  <option value={RecapServiceScope.SEMUA}>Semua Layanan</option>
                  <option value={RecapServiceScope.SURAT}>Hanya Surat</option>
                  <option value={RecapServiceScope.PENGADUAN}>Hanya Pengaduan</option>
                </select>
              </div>

              {recapMode === RecapPeriodMode.HARIAN && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                    Tanggal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={recapDay}
                    onChange={(e) => setRecapDay(Number.parseInt(e.target.value, 10) || 1)}
                    className="w-20 px-3 py-2 text-xs font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
              )}

              {(recapMode === RecapPeriodMode.HARIAN ||
                recapMode === RecapPeriodMode.BULANAN) && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                    Bulan
                  </label>
                  <select
                    value={recapMonth}
                    onChange={(e) => setRecapMonth(Number.parseInt(e.target.value, 10))}
                    className="px-3 py-2 text-xs rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  >
                    {MONTH_NAMES_ID.map((name, idx) => (
                      <option key={name} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                  Tahun
                </label>
                <select
                  value={recapYear}
                  onChange={(e) => setRecapYear(Number.parseInt(e.target.value, 10))}
                  className="px-3 py-2 text-xs font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportRecapPdf}
              disabled={isExportingRecap}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {isExportingRecap ? 'Menyiapkan PDF...' : 'Unduh PDF Rekap'}
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-4">
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">Total Surat</p>
              <p className="text-2xl font-display font-bold font-mono-tabular mt-1 text-[#0D5C43] dark:text-[#7ED8B5]">
                {recap.totalLetters}
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular mt-1">
                Selesai: {recap.completedLetters} · Aktif: {recap.activeLetters}
              </p>
            </div>
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-4">
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">Total Pengaduan</p>
              <p className="text-2xl font-display font-bold font-mono-tabular mt-1 text-[#C87D0A] dark:text-[#F6BD60]">
                {recap.totalReports}
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular mt-1">
                Selesai: {recap.completedReports} · Aktif: {recap.activeReports}
              </p>
            </div>
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-4">
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">Total Transaksi</p>
              <p className="text-2xl font-display font-bold font-mono-tabular mt-1">
                {recap.totalLetters + recap.totalReports}
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] mt-1">
                {recap.periodTitle}
              </p>
            </div>
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-4">
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">Dibatalkan</p>
              <p className="text-2xl font-display font-bold font-mono-tabular mt-1 text-[#BA1A1A] dark:text-[#FFB4AB]">
                {recap.cancelledLetters + recap.cancelledReports}
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular mt-1">
                Surat: {recap.cancelledLetters} · Aduan: {recap.cancelledReports}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold">Rincian Jenis Surat</h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#DCE5DF] dark:border-[#2F3733] text-[#3F4944] dark:text-[#BFC9C2]">
                    <th className="py-2 font-medium">Layanan</th>
                    <th className="py-2 font-medium text-right">Total</th>
                    <th className="py-2 font-medium text-right">Aktif</th>
                    <th className="py-2 font-medium text-right">Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DF]/60 dark:divide-[#2F3733]/60">
                  {recap.letterRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 font-medium">{row.label}</td>
                      <td className="py-2 text-right font-mono-tabular">{row.totalCount}</td>
                      <td className="py-2 text-right font-mono-tabular">
                        {row.pendingCount + row.inProgressCount}
                      </td>
                      <td className="py-2 text-right font-mono-tabular text-[#0B5D38] dark:text-[#7ED8B5]">
                        {row.completedCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold">Rincian Kategori Pengaduan</h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#DCE5DF] dark:border-[#2F3733] text-[#3F4944] dark:text-[#BFC9C2]">
                    <th className="py-2 font-medium">Kategori</th>
                    <th className="py-2 font-medium text-right">Total</th>
                    <th className="py-2 font-medium text-right">Aktif</th>
                    <th className="py-2 font-medium text-right">Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DF]/60 dark:divide-[#2F3733]/60">
                  {recap.reportRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 font-medium">{row.label}</td>
                      <td className="py-2 text-right font-mono-tabular">{row.totalCount}</td>
                      <td className="py-2 text-right font-mono-tabular">
                        {row.pendingCount + row.inProgressCount}
                      </td>
                      <td className="py-2 text-right font-mono-tabular text-[#0B5D38] dark:text-[#7ED8B5]">
                        {row.completedCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold">{recap.timeBreakdownTitle}</h3>
            {recap.timeBuckets.length === 0 ? (
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                Belum ada data transaksi pada periode {recap.periodTitle}.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE5DF]/60 dark:divide-[#2F3733]/60">
                {recap.timeBuckets.map((b) => (
                  <div key={b.key} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-medium">{b.label}</span>
                    <span className="font-mono-tabular text-[#3F4944] dark:text-[#BFC9C2]">
                      {b.letterCount} surat · {b.reportCount} pengaduan
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'MAINTENANCE' && (
        <div className="space-y-6">
          {/* Office & PDF Signer Settings */}
          <form
            onSubmit={handleSavePortalSettings}
            className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                  Pengaturan Kantor & Penanda Tangan PDF
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  Perubahan langsung berlaku pada Beranda warga, Kop Surat, dan PDF resmi tanpa perlu
                  deploy ulang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsForm(DEFAULT_PORTAL_SETTINGS)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium hover:bg-[#F6F9F7] dark:hover:bg-[#252C28] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Bawaan
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium mb-1">Alamat Kantor (Kop Surat & Beranda)</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={settingsForm.officeAddress}
                  onChange={(e) => setSettingsForm({ ...settingsForm, officeAddress: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Nomor Telepon Kantor</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={settingsForm.officePhone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, officePhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Jam Operasional Loket</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsForm.officeHours}
                  onChange={(e) => setSettingsForm({ ...settingsForm, officeHours: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium mb-1">Motto Pelayanan</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={settingsForm.motto}
                  onChange={(e) => setSettingsForm({ ...settingsForm, motto: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Nama Lurah Mekarsari</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsForm.lurahName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, lurahName: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">NIP Lurah Mekarsari</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={settingsForm.lurahNip}
                  onChange={(e) => setSettingsForm({ ...settingsForm, lurahNip: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Nama Kasi Ekbang (U.b)</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsForm.kasiName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, kasiName: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">NIP Kasi Ekbang</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={settingsForm.kasiNip}
                  onChange={(e) => setSettingsForm({ ...settingsForm, kasiNip: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingSettings}
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60"
              >
                {isSavingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Portal'}
              </button>
            </div>
          </form>

          {/* Announcements CMS */}
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0] flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                  Kelola Pengumuman & Agenda Warga
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  {announcements.length === 0
                    ? 'Saat ini Beranda memakai 4 agenda bawaan. Muat ke database untuk mulai mengedit atau menambah agenda baru.'
                    : `Menampilkan ${announcements.length} pengumuman tersimpan di Firestore.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {announcements.length === 0 && (
                  <button
                    type="button"
                    disabled={isSeedingAnnouncements}
                    onClick={handleSeedDefaults}
                    className="px-3 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold hover:bg-[#F6F9F7] dark:hover:bg-[#252C28] whitespace-nowrap"
                  >
                    {isSeedingAnnouncements ? 'Memuat...' : 'Muat 4 Agenda Bawaan'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setEditingAnnouncement({
                      tag: 'Pelayanan',
                      title: '',
                      dateLabel: '',
                      summary: '',
                      fullContent: '',
                      location: 'Kantor Kelurahan Mekarsari',
                      isActive: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Pengumuman
                </button>
              </div>
            </div>

            {announcements.length > 0 && (
              <div className="divide-y divide-[#DCE5DF] dark:divide-[#2F3733] border-t border-[#DCE5DF] dark:border-[#2F3733]">
                {announcements.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                        <span className="font-semibold text-[#0D5C43] dark:text-[#7ED8B5]">
                          {item.tag}
                        </span>{' '}
                        <span aria-hidden="true">·</span> {item.dateLabel}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span
                          className={
                            item.isActive !== false
                              ? 'font-semibold text-[#0B5D38] dark:text-[#7ED8B5]'
                              : 'text-[#8C5200] dark:text-[#F6BD60]'
                          }
                        >
                          {item.isActive !== false ? 'Aktif di Beranda' : 'Disembunyikan'}
                        </span>
                      </p>
                      <p className="font-display text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] line-clamp-1">
                        {item.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingAnnouncement({
                            id: item.id,
                            tag: item.tag,
                            title: item.title,
                            dateLabel: item.dateLabel,
                            summary: item.summary,
                            fullContent: item.fullContent,
                            location: item.location,
                            isActive: item.isActive !== false,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium hover:bg-[#F6F9F7] dark:hover:bg-[#252C28] whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncementItem(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* JSON Backup & Free Hosting Guide */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-semibold flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                  Cadangan Arsip Digital (JSON)
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
                  Ekspor seluruh permohonan surat, pengaduan warga, pengumuman, dan pengaturan
                  portal menjadi satu berkas JSON lokal sebagai arsip berkala kelurahan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadBackupJson}
                className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Unduh Cadangan JSON
              </button>
            </div>

            <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-2">
              <h3 className="font-display text-base font-semibold flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                Hosting Gratis & Pemeliharaan
              </h3>
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
                Aplikasi ini berbentuk web statis tanpa biaya server (mendukung Firebase Hosting,
                Cloudflare Pages, Vercel, dan Netlify). Setelah menerbitkan ke domain publik,
                tambahkan domain tersebut pada menu{' '}
                <span className="font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                  Firebase Authentication → Settings → Authorized domains
                </span>{' '}
                agar login akun warga dan petugas tetap berjalan normal.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal Proses Surat */}
      {processingLetter && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Proses Permohonan Surat"
        >
          <form
            onSubmit={handleSaveLetterProcess}
            className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Proses Surat ({processingLetter.trackingCode})
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  {processingLetter.applicantName} ·{' '}
                  {LETTER_TYPE_META[processingLetter.letterType].shortCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProcessingLetter(null)}
                className="p-1.5 rounded-lg hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Status Layanan</label>
              <select
                value={letterStatus}
                onChange={(e) => setLetterStatus(e.target.value as LetterStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              >
                {Object.values(LetterStatus).map((st) => (
                  <option key={st} value={st}>
                    {LETTER_STATUS_LABEL[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Nomor Surat Resmi</label>
              <input
                type="text"
                maxLength={60}
                value={letterNumber}
                onChange={(e) => setLetterNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Pejabat Penanda Tangan</label>
              <select
                value={signerRole}
                onChange={(e) => setSignerRole(e.target.value as OfficialSignerRole)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              >
                <option value={OfficialSignerRole.LURAH}>
                  Lurah Mekarsari ({portalSettings.lurahName})
                </option>
                <option value={OfficialSignerRole.KASI_EKBANG}>
                  An. Lurah U.b Kasi Ekbang ({portalSettings.kasiName})
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Catatan Petugas</label>
              <textarea
                rows={3}
                maxLength={300}
                value={letterNotes}
                onChange={(e) => setLetterNotes(e.target.value)}
                placeholder="Informasi pengambilan dokumen atau catatan verifikasi..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProcessingLetter(null)}
                className="px-4 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold disabled:opacity-60"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Proses Pengaduan */}
      {processingReport && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tindak Lanjut Pengaduan"
        >
          <form
            onSubmit={handleSaveReportProcess}
            className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Tindak Lanjut ({processingReport.ticketCode})
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  {processingReport.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProcessingReport(null)}
                className="p-1.5 rounded-lg hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Status Pengaduan</label>
              <select
                value={reportStatus}
                onChange={(e) => setReportStatus(e.target.value as ReportStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              >
                {Object.values(ReportStatus).map((st) => (
                  <option key={st} value={st}>
                    {REPORT_STATUS_LABEL[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Tanggapan Resmi Petugas</label>
              <textarea
                rows={3}
                maxLength={300}
                value={reportAdminNotes}
                onChange={(e) => setReportAdminNotes(e.target.value)}
                placeholder="Catat hasil pengecekan atau tindak lanjut lapangan..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProcessingReport(null)}
                className="px-4 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold disabled:opacity-60"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Tanggapan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah / Ubah Pengumuman */}
      {editingAnnouncement && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Kelola Pengumuman"
        >
          <form
            onSubmit={handleSaveAnnouncementForm}
            className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-lg w-full p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                {editingAnnouncement.id ? 'Ubah Pengumuman' : 'Tambah Pengumuman Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAnnouncement(null)}
                className="p-1.5 rounded-lg hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Kategori</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingAnnouncement.tag}
                  onChange={(e) =>
                    setEditingAnnouncement({ ...editingAnnouncement, tag: e.target.value })
                  }
                  placeholder="Pelayanan / Kesehatan / UMKM"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Jadwal / Tanggal</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingAnnouncement.dateLabel}
                  onChange={(e) =>
                    setEditingAnnouncement({ ...editingAnnouncement, dateLabel: e.target.value })
                  }
                  placeholder="Sabtu, 20 Des 2026 · 08.30 WIB"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Judul Pengumuman</label>
              <input
                type="text"
                required
                maxLength={140}
                value={editingAnnouncement.title}
                onChange={(e) =>
                  setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Lokasi Kegiatan</label>
              <input
                type="text"
                required
                maxLength={140}
                value={editingAnnouncement.location}
                onChange={(e) =>
                  setEditingAnnouncement({ ...editingAnnouncement, location: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Ringkasan Singkat</label>
              <textarea
                rows={2}
                required
                maxLength={300}
                value={editingAnnouncement.summary}
                onChange={(e) =>
                  setEditingAnnouncement({ ...editingAnnouncement, summary: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Isi Lengkap Pengumuman</label>
              <textarea
                rows={4}
                required
                maxLength={1500}
                value={editingAnnouncement.fullContent}
                onChange={(e) =>
                  setEditingAnnouncement({ ...editingAnnouncement, fullContent: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editingAnnouncement.isActive}
                onChange={(e) =>
                  setEditingAnnouncement({ ...editingAnnouncement, isActive: e.target.checked })
                }
                className="rounded border-[#DCE5DF] accent-[#0D5C43]"
              />
              Tampilkan di Beranda warga
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAnnouncement(null)}
                className="px-4 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingAnnouncement}
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold disabled:opacity-60"
              >
                {isSavingAnnouncement ? 'Menyimpan...' : 'Simpan Pengumuman'}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewLetter && (
        <OfficialLetterPreviewModal
          request={previewLetter}
          isStaff
          portalSettings={portalSettings}
          onSaveMetadata={async (num, role) => {
            await processLetterRequest({
              requestId: previewLetter.id,
              newStatus: previewLetter.status,
              notes: previewLetter.notes,
              letterNumber: num,
              signerRole: role,
            });
            onNotify('Metadata Surat Disimpan', `Nomor ${num} telah disimpan ke arsip surat.`);
          }}
          onClose={() => setPreviewLetter(null)}
        />
      )}
    </div>
  );
}
