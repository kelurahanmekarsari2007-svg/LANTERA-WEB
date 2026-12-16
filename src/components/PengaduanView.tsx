import { useState } from 'react';
import { CheckCircle2, Megaphone, Send } from 'lucide-react';
import { submitCitizenReport } from '../services/lanteraRepository';
import {
  REPORT_CATEGORIES_LIST,
  ReportCategory,
  ReportUrgency,
} from '../types/lantera';

interface PengaduanViewProps {
  onSubmitted: (ticketCode: string) => void;
  onNotify: (title: string, message: string, isError?: boolean) => void;
}

export function PengaduanView({ onSubmitted, onNotify }: PengaduanViewProps) {
  const [category, setCategory] = useState<ReportCategory>(ReportCategory.INFRASTRUKTUR);
  const [urgency, setUrgency] = useState<ReportUrgency>(ReportUrgency.BIASA);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ticketCode, setTicketCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTicketCode(null);
    setIsSubmitting(true);
    try {
      const code = await submitCitizenReport({
        category,
        title,
        location,
        description,
        urgency,
      });
      setTicketCode(code);
      onSubmitted(code);
      setTitle('');
      setLocation('');
      setDescription('');
      setUrgency(ReportUrgency.BIASA);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim pengaduan.';
      setErrorMsg(msg);
      onNotify('Gagal Mengirim Pengaduan', msg, true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#151E1A] dark:text-[#E0E4E0]">
          Pengaduan & Aspirasi Warga
        </h2>
        <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
          Sampaikan laporan kondisi wilayah Kelurahan Mekarsari untuk ditindaklanjuti petugas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-5"
        >
          {ticketCode && (
            <div className="p-4 rounded-lg bg-[#D6F5E3] dark:bg-[#0B5D38]/30 text-[#0B5D38] dark:text-[#7ED8B5] flex items-center gap-3 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Laporan terkirim! Kode tiket:{' '}
                  <span className="font-mono-tabular">{ticketCode}</span>
                </p>
                <p className="text-xs opacity-90">
                  Anda dapat memantau tanggapan petugas di tab Riwayat.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-[#FFDAD6] dark:bg-[#93000A]/40 text-[#410002] dark:text-[#FFDAD6] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0]">
              Kategori Laporan *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REPORT_CATEGORIES_LIST.map((cat) => {
                const active = cat.value === category;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#0D5C43] border-[#0D5C43] text-white'
                        : 'bg-[#F6F9F7] dark:bg-[#0E1512] border-[#DCE5DF] dark:border-[#2F3733] text-[#151E1A] dark:text-[#E0E4E0] hover:border-[#0D5C43]'
                    }`}
                  >
                    <p className="text-xs font-semibold">{cat.label}</p>
                    <p
                      className={`text-[11px] mt-0.5 line-clamp-1 ${
                        active ? 'text-white/80' : 'text-[#3F4944] dark:text-[#BFC9C2]'
                      }`}
                    >
                      {cat.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0]">
              Tingkat Urgensi
            </label>
            <div className="inline-flex p-1 rounded-lg bg-[#F0F5F2] dark:bg-[#0E1512] border border-[#DCE5DF] dark:border-[#2F3733]">
              <button
                type="button"
                onClick={() => setUrgency(ReportUrgency.BIASA)}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  urgency === ReportUrgency.BIASA
                    ? 'bg-white dark:bg-[#161D1A] text-[#151E1A] dark:text-[#E0E4E0] shadow-sm'
                    : 'text-[#3F4944] dark:text-[#BFC9C2]'
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setUrgency(ReportUrgency.MENDESAK)}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  urgency === ReportUrgency.MENDESAK
                    ? 'bg-[#BA1A1A] text-white shadow-sm'
                    : 'text-[#3F4944] dark:text-[#BFC9C2]'
                }`}
              >
                Mendesak
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Judul Singkat Laporan *</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Lampu PJU Mati di Pertigaan"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Lokasi / Patokan RT-RW *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Jl. Tentara Pelajar RT 002 / RW 001"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Uraian Lengkap Kondisi (10–800 karakter) *
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={800}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi lapangan, sejak kapan terjadi, serta dampaknya bagi warga sekitar..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
            />
            <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] text-right font-mono-tabular mt-1">
              {description.length}/800
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? 'Mengirim Laporan...' : 'Kirim Pengaduan'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#C87D0A] dark:text-[#F6BD60]">
            <Megaphone className="w-5 h-5" />
            <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Alur Tindak Lanjut
            </h3>
          </div>
          <ol className="space-y-3 text-xs text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
            <li>
              <strong className="text-[#151E1A] dark:text-[#E0E4E0]">01. Terkirim:</strong> Laporan
              diterima sistem dengan kode tiket resmi dan masuk antrean petugas kelurahan.
            </li>
            <li>
              <strong className="text-[#151E1A] dark:text-[#E0E4E0]">02. Ditindaklanjuti:</strong>{' '}
              Petugas memverifikasi lapangan atau meneruskan ke dinas/RT/RW terkait.
            </li>
            <li>
              <strong className="text-[#151E1A] dark:text-[#E0E4E0]">03. Selesai:</strong> Laporan
              tuntas ditangani disertai catatan resmi petugas di riwayat Anda.
            </li>
          </ol>
        </aside>
      </div>
    </div>
  );
}
