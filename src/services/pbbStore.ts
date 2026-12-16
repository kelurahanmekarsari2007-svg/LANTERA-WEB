import type { PbbReceivableRecord } from '../types/lantera';

const TSV_PATH = '/data/piutang_pbb_mekarsari_2026.tsv';
const CUSTOM_STORAGE_KEY = 'lantera_pbb_custom_records_v1';

let memoryCache: PbbReceivableRecord[] | null = null;

export function extractBlockCode(nop: string): string {
  const digits = nop.replace(/\D/g, '');
  if (digits.length >= 13) {
    return digits.slice(10, 13);
  }
  const match = nop.match(/-([0-9]{3})\./);
  return match?.[1] ?? '000';
}

function parseTsvText(raw: string): PbbReceivableRecord[] {
  const records: PbbReceivableRecord[] = [];
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (cols.length < 4) continue;
    const no = Number.parseInt(cols[0].trim(), 10);
    const nop = cols[1].trim();
    const taxYear = cols[2].trim() || '2026';
    const taxpayerName = cols[3].trim();
    const spptCount = cols[4] ? Number.parseInt(cols[4].trim(), 10) || 1 : 1;
    if (Number.isNaN(no) || !nop || !taxpayerName) continue;
    records.push({
      no,
      nop,
      normalizedNop: nop.replace(/\D/g, ''),
      blockCode: extractBlockCode(nop),
      taxYear,
      taxpayerName,
      spptCount,
    });
  }
  return records;
}

function serializeTsv(records: PbbReceivableRecord[]): string {
  return records
    .map((r) => `${r.no}\t${r.nop}\t${r.taxYear}\t${r.taxpayerName}\t${r.spptCount}`)
    .join('\n');
}

export function hasCustomPbbEdits(): boolean {
  try {
    return Boolean(localStorage.getItem(CUSTOM_STORAGE_KEY));
  } catch {
    return false;
  }
}

export async function loadPbbRecords(forceReload = false): Promise<PbbReceivableRecord[]> {
  if (memoryCache && !forceReload) {
    return memoryCache;
  }
  try {
    const customRaw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (customRaw) {
      const parsed = JSON.parse(customRaw) as PbbReceivableRecord[];
      if (Array.isArray(parsed)) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to bundled TSV
  }

  const response = await fetch(TSV_PATH);
  if (!response.ok) {
    throw new Error('Gagal memuat data Piutang PBB Kelurahan Mekarsari.');
  }
  const text = await response.text();
  const parsed = parseTsvText(text);
  memoryCache = parsed;
  return parsed;
}

export async function upsertPbbRecord(input: {
  nop: string;
  taxYear: string;
  taxpayerName: string;
  spptCount: number;
  editingNo?: number;
}): Promise<PbbReceivableRecord[]> {
  const cleanNop = input.nop.trim();
  const cleanYear = input.taxYear.trim() || '2026';
  const cleanName = input.taxpayerName.trim().toUpperCase();
  const cleanSppt = Math.max(1, Math.floor(input.spptCount || 1));

  if (cleanNop.replace(/\D/g, '').length < 10) {
    throw new Error('NOP harus diisi minimal 10 digit angka (format PBB).');
  }
  if (cleanName.length < 2) {
    throw new Error('Nama Wajib Pajak minimal 2 karakter.');
  }
  if (!/^[0-9]{4}$/.test(cleanYear)) {
    throw new Error('Tahun Pajak harus 4 digit angka.');
  }

  const current = [...(await loadPbbRecords())];
  const assignedNo =
    input.editingNo ?? current.reduce((max, item) => Math.max(max, item.no), 0) + 1;

  const updatedRecord: PbbReceivableRecord = {
    no: assignedNo,
    nop: cleanNop,
    normalizedNop: cleanNop.replace(/\D/g, ''),
    blockCode: extractBlockCode(cleanNop),
    taxYear: cleanYear,
    taxpayerName: cleanName,
    spptCount: cleanSppt,
  };

  const existingIndex =
    input.editingNo !== undefined ? current.findIndex((r) => r.no === input.editingNo) : -1;

  if (existingIndex >= 0) {
    current[existingIndex] = updatedRecord;
  } else {
    current.unshift(updatedRecord);
  }

  memoryCache = current;
  localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(current));
  return current;
}

export async function deletePbbRecord(recordNo: number): Promise<PbbReceivableRecord[]> {
  const current = (await loadPbbRecords()).filter((r) => r.no !== recordNo);
  memoryCache = current;
  localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(current));
  return current;
}

export async function resetPbbRecordsToDefault(): Promise<PbbReceivableRecord[]> {
  localStorage.removeItem(CUSTOM_STORAGE_KEY);
  memoryCache = null;
  return loadPbbRecords(true);
}

export function downloadPbbCsv(records: PbbReceivableRecord[]): void {
  const tsv = `NO\tNOP\tTAHUN_PAJAK\tNAMA_WP\tSPPT\n${serializeTsv(records)}`;
  const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'piutang_pbb_mekarsari_2026.tsv';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
