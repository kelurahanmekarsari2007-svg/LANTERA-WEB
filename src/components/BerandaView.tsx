import { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  FileText,
  MapPin,
  Megaphone,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  LETTER_TYPE_META,
  LetterStatus,
  LetterType,
  MEKARSARI_DIRECTORY,
  ReportStatus,
  type CitizenReport,
  type LetterRequest,
  type PortalSettings,
  type VillageAnnouncement,
} from '../types/lantera';

interface BerandaViewProps {
  userName: string;
  isStaff: boolean;
  letters: LetterRequest[];
  reports: CitizenReport[];
  pendingStaffCount: number;
  portalSettings: PortalSettings;
  announcements: VillageAnnouncement[];
  onNavigateTab: (tab: 'SURAT' | 'PENGADUAN' | 'RIWAYAT' | 'PROFIL' | 'PETUGAS', presetLetter?: LetterType) => void;
  onOpenPbb: (initialQuery?: string) => void;
}

export function BerandaView({
  userName,
  isStaff,
  letters,
  reports,
  pendingStaffCount,
  portalSettings,
  announcements,
  onNavigateTab,
  onOpenPbb,
}: BerandaViewProps) {
  const [pbbSearchInput, setPbbSearchInput] = useState('');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<VillageAnnouncement | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const displayedAnnouncements =
    announcements.length > 0 ? announcements : MEKARSARI_DIRECTORY.announcements;

  const activeLettersCount = letters.filter(
    (l) => l.status === LetterStatus.DIAJUKAN || l.status === LetterStatus.DIPROSES
  ).length;
  const activeReportsCount = reports.filter(
    (r) => r.status === ReportStatus.TERKIRIM || r.status === ReportStatus.DITINDAKLANJUTI
  ).length;

  const quickLetterTypes = [
    LetterType.SKTM,
    LetterType.DOMISILI,
    LetterType.SKU,
    LetterType.PENGANTAR_KTP_KK,
    LetterType.BELUM_MENIKAH,
    LetterType.PENGANTAR_SKCK,
  ];

  const handlePbbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenPbb(pbbSearchInput.trim());
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner & Quick Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#0D5C43] dark:text-[#7ED8B5]">
              {isStaff
                ? 'AKUN PETUGAS KELURAHAN TERVERIFIKASI'
                : 'PORTAL WARGA KELURAHAN MEKARSARI'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#151E1A] dark:text-[#E0E4E0] text-balance">
              Selamat datang, {userName || 'Warga Mekarsari'}
            </h2>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              {portalSettings.motto}. Ajukan surat keterangan administrasi, pantau tindak
              lanjut laporan lingkungan, atau cek data wajib pajak PBB Kelurahan Mekarsari.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
            <button
              type="button"
              onClick={() => onNavigateTab('RIWAYAT')}
              className="text-left p-3 rounded-lg bg-[#F6F9F7] dark:bg-[#1A221E] hover:bg-[#EAEFE9] dark:hover:bg-[#252C28] transition-colors"
            >
              <p className="text-2xl font-display font-bold font-mono-tabular text-[#0D5C43] dark:text-[#7ED8B5]">
                {activeLettersCount}
              </p>
              <p className="text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0] mt-0.5">
                Surat Aktif
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular">
                Total riwayat: {letters.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('RIWAYAT')}
              className="text-left p-3 rounded-lg bg-[#F6F9F7] dark:bg-[#1A221E] hover:bg-[#EAEFE9] dark:hover:bg-[#252C28] transition-colors"
            >
              <p className="text-2xl font-display font-bold font-mono-tabular text-[#C87D0A] dark:text-[#F6BD60]">
                {activeReportsCount}
              </p>
              <p className="text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0] mt-0.5">
                Pengaduan Aktif
              </p>
              <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular">
                Total riwayat: {reports.length}
              </p>
            </button>

            {isStaff ? (
              <button
                type="button"
                onClick={() => onNavigateTab('PETUGAS')}
                className="col-span-2 sm:col-span-1 text-left p-3 rounded-lg bg-[#0D5C43] text-white hover:bg-[#094733] transition-colors"
              >
                <p className="text-2xl font-display font-bold font-mono-tabular">
                  {pendingStaffCount}
                </p>
                <p className="text-xs font-medium mt-0.5 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Antrean Petugas
                </p>
                <p className="text-[11px] text-white/80">Buka Loket & Rekap</p>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab('SURAT')}
                className="col-span-2 sm:col-span-1 text-left p-3 rounded-lg bg-[#0D5C43] text-white hover:bg-[#094733] transition-colors flex flex-col justify-between"
              >
                <FileText className="w-5 h-5" />
                <div>
                  <p className="text-xs font-semibold">Ajukan Surat</p>
                  <p className="text-[11px] text-white/80">6 layanan tersedia</p>
                </div>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 flex">
          <div className="relative w-full min-h-[240px] rounded-xl overflow-hidden border border-[#DCE5DF] dark:border-[#2F3733] bg-[#0D5C43]">
            {!heroImgError ? (
              <img
                src="/images/perangkat-salam.jpg"
                alt="Perangkat Kelurahan Mekarsari"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-white text-center">
                <p className="font-display text-lg font-semibold">
                  {MEKARSARI_DIRECTORY.OFFICE_NAME}
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 flex flex-col justify-end text-white">
              <p className="text-xs text-white/80">{portalSettings.officeHours}</p>
              <p className="font-display text-lg font-semibold mt-0.5">
                {MEKARSARI_DIRECTORY.OFFICE_NAME}
              </p>
              <p className="text-xs text-white/90 mt-0.5">{portalSettings.officeAddress}</p>
            </div>
          </div>
        </div>
      </section>

      {/* PBB Search & Cek Desil Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0] flex items-center gap-2">
                <ReceiptText className="w-5 h-5 text-[#0D5C43] dark:text-[#7ED8B5]" />
                Cari Piutang PBB Kelurahan Mekarsari 2026
              </h3>
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                Telusuri 1.318 catatan objek pajak berdasarkan Nama Wajib Pajak, NOP, atau kode
                blok.
              </p>
            </div>
          </div>
          <form onSubmit={handlePbbSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#3F4944] dark:text-[#BFC9C2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pbbSearchInput}
                onChange={(e) => setPbbSearchInput(e.target.value)}
                placeholder="Contoh: GITA NATALIUS atau 32.79-010.006..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512] text-[#151E1A] dark:text-[#E0E4E0]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {pbbSearchInput.trim() ? 'Cari Data PBB' : 'Buka Daftar PBB'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Cek Desil & Bansos Kemensos
            </h3>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              Terhubung ke portal resmi Kementerian Sosial RI (cekbansos.kemensos.go.id) untuk
              pengecekan status desil dan kepesertaan bantuan sosial warga.
            </p>
          </div>
          <a
            href="https://cekbansos.kemensos.go.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#C87D0A] text-[#8C5200] dark:text-[#F6BD60] dark:border-[#F6BD60]/50 hover:bg-[#FFF5E5] dark:hover:bg-[#252C28] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Buka Portal Cek Bansos
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Quick Services */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Layanan Surat & Pengaduan Cepat
            </h3>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
              Pilih jenis surat untuk langsung mengisi formulir permohonan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('PENGADUAN')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] hover:border-[#C87D0A] text-xs font-semibold text-[#151E1A] dark:text-[#E0E4E0] whitespace-nowrap shrink-0"
          >
            <Megaphone className="w-4 h-4 text-[#C87D0A] dark:text-[#F6BD60]" />
            Buat Pengaduan
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLetterTypes.map((type) => {
            const meta = LETTER_TYPE_META[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => onNavigateTab('SURAT', type)}
                className="text-left bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] hover:border-[#0D5C43] dark:hover:border-[#7ED8B5] rounded-xl p-5 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2]">
                    {meta.shortCode} · {meta.estimatedDays}
                  </p>
                  <h4 className="font-display text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                    {meta.title}
                  </h4>
                  <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] line-clamp-2">
                    {meta.summary}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D5C43] dark:text-[#7ED8B5]">
                  Ajukan sekarang
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Announcements & Contacts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
            Pengumuman & Agenda Kelurahan
          </h3>
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl divide-y divide-[#DCE5DF] dark:divide-[#2F3733]">
            {displayedAnnouncements.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedAnnouncement(item)}
                className="w-full text-left p-5 hover:bg-[#F6F9F7] dark:hover:bg-[#1A221E] transition-colors space-y-1.5 first:rounded-t-xl last:rounded-b-xl"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  <span className="font-semibold text-[#0D5C43] dark:text-[#7ED8B5]">{item.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.dateLabel}</span>
                </div>
                <h4 className="font-display text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                  {item.title}
                </h4>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] line-clamp-2">
                  {item.summary}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
            Kontak Sekretariat & Kedaruratan
          </h3>
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl divide-y divide-[#DCE5DF] dark:divide-[#2F3733]">
            {MEKARSARI_DIRECTORY.contacts.map((contact) => (
              <div key={contact.name} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0] truncate">
                    {contact.name}
                  </p>
                  <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] truncate">
                    {contact.role}
                  </p>
                </div>
                <a
                  href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono-tabular font-semibold text-[#0D5C43] dark:text-[#7ED8B5] hover:underline whitespace-nowrap shrink-0"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {contact.phone}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {selectedAnnouncement && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedAnnouncement.title}
        >
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#0D5C43] dark:text-[#7ED8B5]">
                  {selectedAnnouncement.tag} · {selectedAnnouncement.dateLabel}
                </p>
                <h3 className="font-display text-lg font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                  {selectedAnnouncement.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="p-1.5 rounded-lg text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
                aria-label="Tutup pengumuman"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              {selectedAnnouncement.fullContent}
            </p>
            <div className="pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733] flex items-center gap-2 text-xs text-[#3F4944] dark:text-[#BFC9C2]">
              <MapPin className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5] shrink-0" />
              {selectedAnnouncement.location}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
