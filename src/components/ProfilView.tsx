import { useEffect, useState } from 'react';
import {
  Database,
  LogOut,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  deleteCitizenReport,
  deleteLetterRequest,
  saveCitizenProfile,
} from '../services/lanteraRepository';
import {
  LETTER_TYPE_META,
  LetterStatus,
  MEKARSARI_DIRECTORY,
  REPORT_CATEGORY_META,
  ReportStatus,
  type CitizenProfile,
  type CitizenReport,
  type LetterRequest,
} from '../types/lantera';
import { formatDateId } from '../utils/recapCalculator';
import { LetterStatusIndicator, ReportStatusIndicator } from './StatusText';

interface ProfilViewProps {
  userDisplayName: string;
  userEmail: string;
  isStaff: boolean;
  profile: CitizenProfile | null;
  letters: LetterRequest[];
  reports: CitizenReport[];
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenPbb: () => void;
  onSignOut: () => void;
  onNotify: (title: string, message: string, isError?: boolean) => void;
}

export function ProfilView({
  userDisplayName,
  userEmail,
  isStaff,
  profile,
  letters,
  reports,
  isDark,
  onToggleTheme,
  onOpenPbb,
  onSignOut,
  onNotify,
}: ProfilViewProps) {
  const [fullName, setFullName] = useState(profile?.fullName || userDisplayName || '');
  const [nik, setNik] = useState(profile?.nik || '');
  const [rtRw, setRtRw] = useState(profile?.rtRw || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [isSaving, setIsSaving] = useState(false);

  const [showDbManager, setShowDbManager] = useState(false);
  const [dbTab, setDbTab] = useState<'SURAT' | 'PENGADUAN' | 'BIODATA'>('SURAT');

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setNik(profile.nik);
      setRtRw(profile.rtRw);
      setAddress(profile.address);
      setPhone(profile.phone);
    } else if (!fullName && userDisplayName) {
      setFullName(userDisplayName);
    }
  }, [profile, userDisplayName]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveCitizenProfile({
        fullName,
        nik,
        rtRw,
        address,
        phone,
        hasExistingProfile: Boolean(profile),
      });
      onNotify('Profil Warga Disimpan', 'Biodata Anda berhasil diperbarui.');
    } catch (err) {
      onNotify(
        'Gagal Menyimpan Profil',
        err instanceof Error ? err.message : 'Periksa kembali isian biodata Anda.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#151E1A] dark:text-[#E0E4E0]">
            Profil Warga & Pengaturan
          </h2>
          <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
            Kelola biodata cepat untuk pengisian surat otomatis serta akses manajer arsip.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] text-xs font-semibold hover:bg-[#F6F9F7] dark:hover:bg-[#1A221E] whitespace-nowrap"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? 'Mode Terang' : 'Mode Gelap'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#BA1A1A]/40 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/30 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#DCE5DF] dark:border-[#2F3733]">
            <h3 className="font-display text-base font-semibold flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#0D5C43] dark:text-[#7ED8B5]" />
              Biodata Warga
            </h3>
            <span className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
              {profile ? 'Tersimpan di Cloud' : 'Belum disimpan'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">NIK (16 Digit, Opsional)</label>
              <input
                type="text"
                maxLength={16}
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                placeholder="327901xxxxxxxxxx"
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">RT / RW</label>
              <input
                type="text"
                list="profil-rtrw-presets"
                maxLength={30}
                value={rtRw}
                onChange={(e) => setRtRw(e.target.value)}
                placeholder="RT 001 / RW 001"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
              <datalist id="profil-rtrw-presets">
                {MEKARSARI_DIRECTORY.rtRwPresets.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">No. Telepon / WhatsApp</label>
              <input
                type="tel"
                maxLength={25}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Alamat Lengkap</label>
              <input
                type="text"
                maxLength={200}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Tentara Pelajar..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0D5C43] dark:text-[#7ED8B5]" />
              <h3 className="font-display text-base font-semibold">Akun Google Terhubung</h3>
            </div>
            <p className="text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              {userDisplayName || 'Pengguna LANTERA'}
            </p>
            <p className="text-xs font-mono-tabular text-[#3F4944] dark:text-[#BFC9C2]">
              {userEmail}
            </p>
            <p className="text-xs font-medium text-[#0D5C43] dark:text-[#7ED8B5]">
              Peran: {isStaff ? 'Petugas Kelurahan Mekarsari' : 'Warga Kelurahan Mekarsari'}
            </p>
          </div>

          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-[#C87D0A] dark:text-[#F6BD60]" />
              <h3 className="font-display text-base font-semibold">Manajer Database & Arsip</h3>
            </div>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              Lihat atau kelola arsip Surat ({letters.length}), Pengaduan ({reports.length}), dan
              data Piutang PBB Mekarsari 2026.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDbManager(true)}
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
              >
                Buka Manajer Arsip
              </button>
              <button
                type="button"
                onClick={onOpenPbb}
                className="px-4 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-semibold hover:bg-[#F6F9F7] dark:hover:bg-[#1A221E] whitespace-nowrap"
              >
                Kelola Piutang PBB
              </button>
            </div>
          </div>
        </div>
      </div>

      {showDbManager && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Manajer Database LANTERA"
        >
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DF] dark:border-[#2F3733] flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Manajer Database {isStaff ? '(Mode Petugas)' : '(Arsip Saya)'}
                </h3>
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                  {letters.length} surat · {reports.length} pengaduan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDbManager(false)}
                className="p-2 rounded-lg hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 border-b border-[#DCE5DF] dark:border-[#2F3733] flex gap-2">
              {(['SURAT', 'PENGADUAN', 'BIODATA'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDbTab(t)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                    dbTab === t
                      ? 'bg-[#0D5C43] text-white'
                      : 'bg-[#F0F5F2] dark:bg-[#0E1512] text-[#3F4944] dark:text-[#BFC9C2]'
                  }`}
                >
                  {t === 'SURAT'
                    ? `Surat (${letters.length})`
                    : t === 'PENGADUAN'
                      ? `Pengaduan (${reports.length})`
                      : 'Biodata'}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {dbTab === 'SURAT' && (
                <div className="divide-y divide-[#DCE5DF] dark:divide-[#2F3733]">
                  {letters.length === 0 ? (
                    <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
                      Belum ada arsip permohonan surat.
                    </p>
                  ) : (
                    letters.map((l) => {
                      const canDel =
                        isStaff ||
                        l.status === LetterStatus.DIAJUKAN ||
                        l.status === LetterStatus.DIBATALKAN;
                      return (
                        <div key={l.id} className="py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-xs font-mono-tabular text-[#0D5C43] dark:text-[#7ED8B5]">
                              {l.trackingCode} · {LETTER_TYPE_META[l.letterType].shortCode} ·{' '}
                              {formatDateId(l.createdAt, false)}
                            </p>
                            <p className="text-sm font-semibold truncate">{l.applicantName}</p>
                            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] truncate">
                              {l.purpose}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <LetterStatusIndicator status={l.status} />
                            {canDel && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteLetterRequest(l.id);
                                  onNotify('Surat Dihapus', `Berkas ${l.trackingCode} dihapus.`);
                                }}
                                title="Hapus berkas"
                                className="p-1.5 rounded text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {dbTab === 'PENGADUAN' && (
                <div className="divide-y divide-[#DCE5DF] dark:divide-[#2F3733]">
                  {reports.length === 0 ? (
                    <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
                      Belum ada arsip pengaduan warga.
                    </p>
                  ) : (
                    reports.map((r) => {
                      const canDel =
                        isStaff ||
                        r.status === ReportStatus.TERKIRIM ||
                        r.status === ReportStatus.DIBATALKAN;
                      return (
                        <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-xs font-mono-tabular text-[#C87D0A] dark:text-[#F6BD60]">
                              {r.ticketCode} · {REPORT_CATEGORY_META[r.category].label} ·{' '}
                              {formatDateId(r.createdAt, false)}
                            </p>
                            <p className="text-sm font-semibold truncate">{r.title}</p>
                            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] truncate">
                              {r.location}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <ReportStatusIndicator status={r.status} />
                            {canDel && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteCitizenReport(r.id);
                                  onNotify('Pengaduan Dihapus', `Tiket ${r.ticketCode} dihapus.`);
                                }}
                                title="Hapus pengaduan"
                                className="p-1.5 rounded text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {dbTab === 'BIODATA' && (
                <div className="space-y-2 text-sm">
                  <p>
                    <strong>Nama:</strong> {profile?.fullName || '-'}
                  </p>
                  <p className="font-mono-tabular">
                    <strong>NIK:</strong> {profile?.nik || '-'}
                  </p>
                  <p>
                    <strong>RT / RW:</strong> {profile?.rtRw || '-'}
                  </p>
                  <p>
                    <strong>Telepon:</strong> {profile?.phone || '-'}
                  </p>
                  <p>
                    <strong>Alamat:</strong> {profile?.address || '-'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
