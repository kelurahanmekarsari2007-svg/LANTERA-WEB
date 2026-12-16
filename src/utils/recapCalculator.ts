import type { Timestamp } from 'firebase/firestore';
import {
  LETTER_TYPE_META,
  LetterStatus,
  LetterType,
  REPORT_CATEGORY_META,
  ReportCategory,
  ReportStatus,
  type CitizenReport,
  type LetterRequest,
} from '../types/lantera';

export enum RecapPeriodMode {
  HARIAN = 'HARIAN',
  BULANAN = 'BULANAN',
  TAHUNAN = 'TAHUNAN',
}

export enum RecapServiceScope {
  SEMUA = 'SEMUA',
  SURAT = 'SURAT',
  PENGADUAN = 'PENGADUAN',
}

export interface RecapCategoryRow {
  key: string;
  label: string;
  totalCount: number;
  pendingCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface RecapTimeBucketRow {
  key: number;
  label: string;
  letterCount: number;
  reportCount: number;
}

export interface AdminRecapSummary {
  mode: RecapPeriodMode;
  scope: RecapServiceScope;
  year: number;
  monthZeroBased: number;
  dayOfMonth: number;
  periodTitle: string;
  totalLetters: number;
  totalReports: number;
  completedLetters: number;
  completedReports: number;
  activeLetters: number;
  activeReports: number;
  cancelledLetters: number;
  cancelledReports: number;
  letterRows: RecapCategoryRow[];
  reportRows: RecapCategoryRow[];
  timeBreakdownTitle: string;
  timeBuckets: RecapTimeBucketRow[];
  filteredLetters: LetterRequest[];
  filteredReports: CitizenReport[];
}

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function timestampToDate(ts?: Timestamp | null): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  return null;
}

export function formatDateId(ts?: Timestamp | null, withTime = true): string {
  const date = timestampToDate(ts);
  if (!date) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function getWibParts(date: Date): { year: number; month: number; day: number; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => Number.parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10);
  return {
    year: get('year'),
    month: get('month') - 1,
    day: get('day'),
    hour: get('hour') % 24,
  };
}

export function currentWibDateTriple(): { year: number; month: number; day: number } {
  const p = getWibParts(new Date());
  return { year: p.year, month: p.month, day: p.day };
}

export function getAvailableYears(
  letters: LetterRequest[],
  reports: CitizenReport[],
  currentYear: number
): number[] {
  const set = new Set<number>([currentYear]);
  for (const l of letters) {
    const d = timestampToDate(l.createdAt ?? l.updatedAt);
    if (d) set.add(getWibParts(d).year);
  }
  for (const r of reports) {
    const d = timestampToDate(r.createdAt ?? r.updatedAt);
    if (d) set.add(getWibParts(d).year);
  }
  return Array.from(set).sort((a, b) => b - a);
}

function matchesPeriod(
  date: Date,
  mode: RecapPeriodMode,
  year: number,
  month: number,
  day: number
): boolean {
  const p = getWibParts(date);
  if (mode === RecapPeriodMode.HARIAN) {
    return p.year === year && p.month === month && p.day === day;
  }
  if (mode === RecapPeriodMode.BULANAN) {
    return p.year === year && p.month === month;
  }
  return p.year === year;
}

export function calculateAdminRecap(params: {
  letters: LetterRequest[];
  reports: CitizenReport[];
  mode: RecapPeriodMode;
  scope: RecapServiceScope;
  year: number;
  monthZeroBased: number;
  dayOfMonth: number;
}): AdminRecapSummary {
  const safeMonth = Math.max(0, Math.min(11, params.monthZeroBased));
  const daysInMonth = new Date(params.year, safeMonth + 1, 0).getDate();
  const safeDay = Math.max(1, Math.min(daysInMonth, params.dayOfMonth));

  const matchingLetters =
    params.scope === RecapServiceScope.PENGADUAN
      ? []
      : params.letters.filter((item) => {
          const d = timestampToDate(item.createdAt ?? item.updatedAt);
          return d ? matchesPeriod(d, params.mode, params.year, safeMonth, safeDay) : false;
        });

  const matchingReports =
    params.scope === RecapServiceScope.SURAT
      ? []
      : params.reports.filter((item) => {
          const d = timestampToDate(item.createdAt ?? item.updatedAt);
          return d ? matchesPeriod(d, params.mode, params.year, safeMonth, safeDay) : false;
        });

  const letterRows: RecapCategoryRow[] = Object.values(LetterType).map((type) => {
    const group = matchingLetters.filter((l) => l.letterType === type);
    return {
      key: type,
      label: LETTER_TYPE_META[type].shortCode,
      totalCount: group.length,
      pendingCount: group.filter((l) => l.status === LetterStatus.DIAJUKAN).length,
      inProgressCount: group.filter((l) => l.status === LetterStatus.DIPROSES).length,
      completedCount: group.filter((l) => l.status === LetterStatus.SELESAI).length,
      cancelledCount: group.filter((l) => l.status === LetterStatus.DIBATALKAN).length,
    };
  });

  const reportRows: RecapCategoryRow[] = Object.values(ReportCategory).map((cat) => {
    const group = matchingReports.filter((r) => r.category === cat);
    return {
      key: cat,
      label: REPORT_CATEGORY_META[cat].label,
      totalCount: group.length,
      pendingCount: group.filter((r) => r.status === ReportStatus.TERKIRIM).length,
      inProgressCount: group.filter((r) => r.status === ReportStatus.DITINDAKLANJUTI).length,
      completedCount: group.filter((r) => r.status === ReportStatus.SELESAI).length,
      cancelledCount: group.filter((r) => r.status === ReportStatus.DIBATALKAN).length,
    };
  });

  let timeBreakdownTitle = '';
  let timeBuckets: RecapTimeBucketRow[] = [];

  if (params.mode === RecapPeriodMode.HARIAN) {
    const slots = [
      '00.00 – 05.59',
      '06.00 – 11.59',
      '12.00 – 17.59',
      '18.00 – 23.59',
    ];
    const lCounts = [0, 0, 0, 0];
    const rCounts = [0, 0, 0, 0];
    matchingLetters.forEach((l) => {
      const d = timestampToDate(l.createdAt ?? l.updatedAt);
      if (d) lCounts[Math.min(3, Math.floor(getWibParts(d).hour / 6))]++;
    });
    matchingReports.forEach((r) => {
      const d = timestampToDate(r.createdAt ?? r.updatedAt);
      if (d) rCounts[Math.min(3, Math.floor(getWibParts(d).hour / 6))]++;
    });
    timeBreakdownTitle = 'Distribusi Waktu Harian (WIB)';
    timeBuckets = slots.map((label, key) => ({
      key,
      label,
      letterCount: lCounts[key],
      reportCount: rCounts[key],
    }));
  } else if (params.mode === RecapPeriodMode.BULANAN) {
    const lByDay = new Array<number>(daysInMonth + 1).fill(0);
    const rByDay = new Array<number>(daysInMonth + 1).fill(0);
    matchingLetters.forEach((l) => {
      const d = timestampToDate(l.createdAt ?? l.updatedAt);
      if (d) lByDay[Math.min(daysInMonth, Math.max(1, getWibParts(d).day))]++;
    });
    matchingReports.forEach((r) => {
      const d = timestampToDate(r.createdAt ?? r.updatedAt);
      if (d) rByDay[Math.min(daysInMonth, Math.max(1, getWibParts(d).day))]++;
    });
    timeBreakdownTitle = `Rincian Tanggal Aktif (${MONTH_NAMES_ID[safeMonth]} ${params.year})`;
    for (let day = 1; day <= daysInMonth; day++) {
      if (lByDay[day] + rByDay[day] > 0) {
        timeBuckets.push({
          key: day,
          label: `${day} ${MONTH_SHORT_ID[safeMonth]} ${params.year}`,
          letterCount: lByDay[day],
          reportCount: rByDay[day],
        });
      }
    }
  } else {
    const lByMonth = new Array<number>(12).fill(0);
    const rByMonth = new Array<number>(12).fill(0);
    matchingLetters.forEach((l) => {
      const d = timestampToDate(l.createdAt ?? l.updatedAt);
      if (d) lByMonth[getWibParts(d).month]++;
    });
    matchingReports.forEach((r) => {
      const d = timestampToDate(r.createdAt ?? r.updatedAt);
      if (d) rByMonth[getWibParts(d).month]++;
    });
    timeBreakdownTitle = `Rekap Bulanan Tahun ${params.year} (Jan – Des)`;
    timeBuckets = MONTH_NAMES_ID.map((label, key) => ({
      key,
      label,
      letterCount: lByMonth[key],
      reportCount: rByMonth[key],
    }));
  }

  let periodTitle = `${MONTH_NAMES_ID[safeMonth]} ${params.year}`;
  if (params.mode === RecapPeriodMode.HARIAN) {
    periodTitle = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(params.year, safeMonth, safeDay));
  } else if (params.mode === RecapPeriodMode.TAHUNAN) {
    periodTitle = `Tahun ${params.year}`;
  }

  return {
    mode: params.mode,
    scope: params.scope,
    year: params.year,
    monthZeroBased: safeMonth,
    dayOfMonth: safeDay,
    periodTitle,
    totalLetters: matchingLetters.length,
    totalReports: matchingReports.length,
    completedLetters: matchingLetters.filter((l) => l.status === LetterStatus.SELESAI).length,
    completedReports: matchingReports.filter((r) => r.status === ReportStatus.SELESAI).length,
    activeLetters: matchingLetters.filter(
      (l) => l.status === LetterStatus.DIAJUKAN || l.status === LetterStatus.DIPROSES
    ).length,
    activeReports: matchingReports.filter(
      (r) => r.status === ReportStatus.TERKIRIM || r.status === ReportStatus.DITINDAKLANJUTI
    ).length,
    cancelledLetters: matchingLetters.filter((l) => l.status === LetterStatus.DIBATALKAN).length,
    cancelledReports: matchingReports.filter((r) => r.status === ReportStatus.DIBATALKAN).length,
    letterRows,
    reportRows,
    timeBreakdownTitle,
    timeBuckets,
    filteredLetters: matchingLetters,
    filteredReports: matchingReports,
  };
}
