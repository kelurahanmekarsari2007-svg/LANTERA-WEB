import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  deletePbbRecord,
  downloadPbbCsv,
  hasCustomPbbEdits,
  loadPbbRecords,
  resetPbbRecordsToDefault,
  upsertPbbRecord,
} from '../services/pbbStore';
import type { PbbReceivableRecord } from '../types/lantera';

interface PbbModalProps {
  initialQuery?: string;
  isStaff?: boolean;
  onNotify?: (title: string, message: string, isError?: boolean) => void;
  onClose: () => void;
}

export function PbbModal({
  initialQuery = '',
  isStaff = false,
  onNotify,
  onClose,
}: PbbModalProps) {
  const [records, setRecords] = useState<PbbReceivableRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedBlock, setSelectedBlock] = useState<string>('SEMUA');
  const [copiedNop, setCopiedNop] = useState<string | null>(null);
  const [hasCustom, setHasCustom] = useState(hasCustomPbbEdits());

  const [editingRecord, setEditingRecord] = useState<PbbReceivableRecord | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formNop, setFormNop] = useState('');
  const [formYear, setFormYear] = useState('2026');
  const [formName, setFormName] = useState('');
  const [formSppt, setFormSppt] = useState('1');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadPbbRecords()
      .then((data) => {
        if (active) {
          setRecords(data);
          setHasCustom(hasCustomPbbEdits());
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data PBB.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const blockOptions = useMemo(() => {
    const blocks = Array.from(new Set(records.map((r) => r.blockCode))).sort();
    return ['SEMUA', ...blocks];
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return records.filter((rec) => {
      if (selectedBlock !== 'SEMUA' && rec.blockCode !== selectedBlock) return false;
      if (!q) return true;
      return (
        rec.taxpayerName.toLowerCase().includes(q) ||
        rec.nop.toLowerCase().includes(q) ||
        (qDigits.length > 0 && rec.normalizedNop.includes(qDigits)) ||
        rec.blockCode.includes(q)
      );
    });
  }, [records, searchQuery, selectedBlock]);

  const visibleRecords = filteredRecords.slice(0, 120);

  const handleCopyNop = async (nop: string) => {
    try {
      await navigator.clipboard.writeText(nop);
      setCopiedNop(nop);
      setTimeout(() => setCopiedNop(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const openAddForm = () => {
    setIsAdding(true);
    setEditingRecord(null);
    setFormNop('32.79-010.006-');
    setFormYear('2026');
    setFormName('');
    setFormSppt('1');
    setFormError(null);
  };

  const openEditForm = (rec: PbbReceivableRecord) => {
    setIsAdding(false);
    setEditingRecord(rec);
    setFormNop(rec.nop);
    setFormYear(rec.taxYear);
    setFormName(rec.taxpayerName);
    setFormSppt(String(rec.spptCount));
    setFormError(null);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const updated = await upsertPbbRecord({
        nop: formNop,
        taxYear: formYear,
        taxpayerName: formName,
        spptCount: Number.parseInt(formSppt, 10) || 1,
        editingNo: editingRecord?.no,
      });
      setRecords(updated);
      setHasCustom(true);
      setIsAdding(false);
      setEditingRecord(null);
      onNotify?.(
        'Data Piutang PBB Disimpan',
        `Data Wajib Pajak ${formName.toUpperCase()} telah diperbarui.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data PBB.');
    }
  };

  const handleDelete = async (no: number, name: string) => {
    const updated = await deletePbbRecord(no);
    setRecords(updated);
    setHasCustom(true);
    onNotify?.('Data PBB Dihapus', `Catatan piutang atas nama ${name} telah dihapus.`);
  };

  const handleReset = async () => {
    const updated = await resetPbbRecordsToDefault();
    setRecords(updated);
    setHasCustom(false);
    onNotify?.('Database PBB Direset', 'Data Piutang PBB dikembalikan ke arsip awal 2026.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Data Piutang PBB Kelurahan Mekarsari 2026"
    >
      <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE5DF] dark:border-[#2F3733] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Piutang PBB Kelurahan Mekarsari 2026
            </h2>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] font-mono-tabular">
              Total data: {records.length.toLocaleString('id-ID')} objek pajak · Ditampilkan:{' '}
              {filteredRecords.length.toLocaleString('id-ID')} hasil
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadPbbCsv(filteredRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28] whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Unduh TSV
            </button>
            {isStaff && (
              <>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Data
                </button>
                {hasCustom && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#8C5200] dark:text-[#F6BD60] hover:bg-[#FFF5E5] dark:hover:bg-[#252C28] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Awal
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              aria-label="Tutup jendela PBB"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(isAdding || editingRecord) && isStaff && (
          <form
            onSubmit={handleSaveForm}
            className="px-6 py-4 bg-[#F6F9F7] dark:bg-[#1A221E] border-b border-[#DCE5DF] dark:border-[#2F3733] space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                {editingRecord ? `Ubah Catatan No. ${editingRecord.no}` : 'Tambah Wajib Pajak PBB'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingRecord(null);
                }}
                className="text-xs text-[#3F4944] dark:text-[#BFC9C2] hover:underline"
              >
                Batal
              </button>
            </div>
            {formError && (
              <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">{formError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block text-xs text-[#3F4944] dark:text-[#BFC9C2] mb-1">NOP</label>
                <input
                  type="text"
                  value={formNop}
                  onChange={(e) => setFormNop(e.target.value)}
                  placeholder="32.79-010.006-001.0028.0"
                  required
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                  Nama Wajib Pajak
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                  Tahun
                </label>
                <input
                  type="text"
                  value={formYear}
                  onChange={(e) => setFormYear(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512]"
                />
              </div>
              <div className="sm:col-span-2 flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                    SPPT
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formSppt}
                    onChange={(e) => setFormSppt(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0D5C43] text-white text-xs font-semibold hover:bg-[#094733] whitespace-nowrap"
                >
                  Simpan
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="px-6 py-3 border-b border-[#DCE5DF] dark:border-[#2F3733] flex flex-col sm:flex-row gap-3 bg-[#F6F9F7] dark:bg-[#0E1512]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#3F4944] dark:text-[#BFC9C2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama wajib pajak, NOP, atau kode blok..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] text-[#151E1A] dark:text-[#E0E4E0]"
            />
          </div>
          <select
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value)}
            aria-label="Filter Blok PBB"
            className="px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] text-[#151E1A] dark:text-[#E0E4E0]"
          >
            {blockOptions.map((block) => (
              <option key={block} value={block}>
                {block === 'SEMUA' ? 'Semua Blok' : `Blok ${block}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">Memuat data Piutang PBB...</p>
          ) : errorMsg ? (
            <p className="text-sm text-[#BA1A1A] dark:text-[#FFB4AB]">{errorMsg}</p>
          ) : visibleRecords.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-sm font-medium text-[#151E1A] dark:text-[#E0E4E0]">
                Tidak ada data wajib pajak yang cocok
              </p>
              <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                Periksa kembali ejaan nama wajib pajak, kode blok, atau angka NOP.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5DF] dark:border-[#2F3733] text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                    <th className="py-2.5 px-3 font-medium">No</th>
                    <th className="py-2.5 px-3 font-medium">Nama Wajib Pajak</th>
                    <th className="py-2.5 px-3 font-medium">NOP</th>
                    <th className="py-2.5 px-3 font-medium">Blok</th>
                    <th className="py-2.5 px-3 font-medium">Tahun</th>
                    <th className="py-2.5 px-3 font-medium text-right">SPPT</th>
                    <th className="py-2.5 px-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DF]/60 dark:divide-[#2F3733]/60 text-sm">
                  {visibleRecords.map((rec) => (
                    <tr
                      key={`${rec.no}-${rec.nop}`}
                      className="hover:bg-[#F6F9F7] dark:hover:bg-[#1A221E] transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                        {rec.no}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#151E1A] dark:text-[#E0E4E0]">
                        {rec.taxpayerName}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-[#151E1A] dark:text-[#E0E4E0]">
                        {rec.nop}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                        {rec.blockCode}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-[#3F4944] dark:text-[#BFC9C2]">
                        {rec.taxYear}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-right">
                        {rec.spptCount}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyNop(rec.nop)}
                            title="Salin NOP"
                            className="p-1.5 rounded hover:bg-[#DCE5DF]/60 dark:hover:bg-[#2F3733] text-[#0D5C43] dark:text-[#7ED8B5]"
                          >
                            {copiedNop === rec.nop ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          {isStaff && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditForm(rec)}
                                title="Edit data PBB"
                                className="p-1.5 rounded hover:bg-[#DCE5DF]/60 dark:hover:bg-[#2F3733] text-[#3E6373] dark:text-[#A6CCE0]"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(rec.no, rec.taxpayerName)}
                                title="Hapus data PBB"
                                className="p-1.5 rounded hover:bg-[#FFDAD6] dark:hover:bg-[#93000A]/40 text-[#BA1A1A] dark:text-[#FFB4AB]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredRecords.length > visibleRecords.length && (
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] mt-4">
                  Menampilkan 120 hasil pertama. Ketik kata kunci pencarian atau pilih blok untuk
                  menyaring hasil lebih spesifik.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
