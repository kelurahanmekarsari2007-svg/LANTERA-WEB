import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Clock, FileText, MapPin, Megaphone, Phone, ReceiptText } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { MEKARSARI_DIRECTORY } from '../types/lantera';

interface AuthScreenProps {
  onSuccess?: () => void;
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google. Silakan coba lagi.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#0E1512] text-[#151E1A] dark:text-[#E0E4E0] flex flex-col">
      <header className="border-b border-[#DCE5DF] dark:border-[#2F3733] bg-white/90 dark:bg-[#161D1A]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img
              src="/images/logo-kota-banjar.png"
              alt="Lambang Kota Banjar"
              referrerPolicy="no-referrer"
              className="w-8 h-10 object-contain"
            />
            <span className="font-display text-lg font-bold tracking-tight">
              LANTERA Mekarsari
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#3F4944] dark:text-[#BFC9C2]">
            <a href="#layanan" className="hover:text-[#0D5C43] dark:hover:text-[#7ED8B5] whitespace-nowrap">
              Layanan Surat
            </a>
            <a href="#pengaduan" className="hover:text-[#0D5C43] dark:hover:text-[#7ED8B5] whitespace-nowrap">
              Pengaduan
            </a>
            <a href="#kontak" className="hover:text-[#0D5C43] dark:hover:text-[#7ED8B5] whitespace-nowrap">
              Informasi Kantor
            </a>
          </nav>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isLoading ? 'Memproses...' : 'Masuk Portal'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 lg:py-16 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
                PEMERINTAH KOTA BANJAR · KECAMATAN BANJAR · KELURAHAN MEKARSARI
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-balance">
                Layanan Terpadu Kelurahan Mekarsari dalam Satu Portal Web
              </h1>
              <p className="text-base text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed max-w-xl">
                {MEKARSARI_DIRECTORY.MOTTO}. Ajukan enam jenis surat keterangan resmi, kirim
                pengaduan lingkungan, pantau status berkas secara waktu nyata, dan cek data Piutang
                PBB Kelurahan Mekarsari.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-[#FFDAD6] dark:bg-[#93000A]/40 text-[#410002] dark:text-[#FFDAD6] text-xs font-medium max-w-xl">
                {errorMsg}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full h-[501.833px] min-h-[340px] rounded-xl overflow-hidden border border-[#DCE5DF] dark:border-[#2F3733] bg-[#0D5C43]/10">
              {!heroImgError ? (
                <img
                  src="/images/kantor-mekarsari.jpg"
                  alt="Kantor Kelurahan Mekarsari Kota Banjar"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-[534.667px] h-[500px] object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#0D5C43] text-white p-8 text-center">
                  <p className="font-display text-xl font-semibold">
                    {MEKARSARI_DIRECTORY.OFFICE_NAME}
                  </p>
                </div>
              )}
              <div className="absolute inset-0 h-[500px] bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                <p className="text-xs font-medium text-white/80">
                  {MEKARSARI_DIRECTORY.OFFICE_HOURS}
                </p>
                <p className="font-display text-xl font-semibold mt-1">
                  {MEKARSARI_DIRECTORY.OFFICE_NAME}
                </p>
                <p className="text-sm text-white/90 mt-1">
                  {MEKARSARI_DIRECTORY.OFFICE_ADDRESS}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="layanan"
          className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#DCE5DF] dark:border-[#2F3733] pt-10"
        >
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-2.5">
            <FileText className="w-6 h-6 text-[#0D5C43] dark:text-[#7ED8B5]" />
            <h3 className="font-display text-base font-semibold">01. Layanan Surat Resmi</h3>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              SKTM Sekolah, Domisili Penduduk, SKU UMKM, Pengantar KTP/KK, Belum Menikah, hingga
              Pengantar SKCK beserta cetak PDF Kop Surat Kota Banjar.
            </p>
          </div>
          <div
            id="pengaduan"
            className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-2.5"
          >
            <Megaphone className="w-6 h-6 text-[#C87D0A] dark:text-[#F6BD60]" />
            <h3 className="font-display text-base font-semibold">02. Pengaduan & Aspirasi</h3>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              Laporkan kendala jalan, drainase, PJU, kebersihan, keamanan, atau layanan sosial
              dengan kode tiket pelacakan real-time.
            </p>
          </div>
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-2.5">
            <ReceiptText className="w-6 h-6 text-[#3E6373] dark:text-[#A6CCE0]" />
            <h3 className="font-display text-base font-semibold">03. Cek Piutang PBB & Desil</h3>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              Telusuri 1.318 data Piutang PBB Kelurahan Mekarsari tahun 2026 berdasarkan NOP, blok,
              atau nama wajib pajak serta akses langsung Cek Bansos Kemensos.
            </p>
          </div>
        </section>

        <section
          id="kontak"
          className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="font-display text-base font-semibold">
              {MEKARSARI_DIRECTORY.OFFICE_NAME}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-[#3F4944] dark:text-[#BFC9C2]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                {MEKARSARI_DIRECTORY.OFFICE_ADDRESS}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Phone className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                {MEKARSARI_DIRECTORY.OFFICE_PHONE}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0D5C43] dark:text-[#7ED8B5]" />
                {MEKARSARI_DIRECTORY.OFFICE_HOURS}
              </span>
            </div>
          </div>
          <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular">
            {MEKARSARI_DIRECTORY.OFFICE_WEBSITE}
          </p>
        </section>
      </main>
    </div>
  );
}
