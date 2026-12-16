import { jsPDF } from 'jspdf';
import {
  DEFAULT_PORTAL_SETTINGS,
  LETTER_STATUS_LABEL,
  LETTER_TYPE_META,
  LetterType,
  MEKARSARI_DIRECTORY,
  OFFICIAL_SIGNERS,
  OfficialSignerRole,
  type LetterRequest,
  type PortalSettings,
} from '../types/lantera';
import { formatDateId, type AdminRecapSummary } from './recapCalculator';

export function defaultLetterNumberTemplate(letterType: LetterType): string {
  const year = new Date().getFullYear();
  switch (letterType) {
    case LetterType.SKU:
      return `B/517/        /Kel.Mks/${year}`;
    case LetterType.BELUM_MENIKAH:
      return `B/138/        /Kel.Mkrs/${year}`;
    case LetterType.DOMISILI:
      return `B/470/        /Kel.Mks/${year}`;
    case LetterType.SKTM:
      return `B/460/        /Kel.Mks/${year}`;
    default:
      return `B/        /Kel.Mks/${year}`;
  }
}

export function formatOfficialPurpose(rawPurpose: string): string {
  const trimmed = rawPurpose.trim();
  if (!trimmed) {
    return 'Melengkapi Persyaratan Administrasi ke ...........................';
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('melengkapi persyaratan administrasi') ||
    lower.startsWith('melengkapi persyarakat administrasi')
  ) {
    return trimmed;
  }
  const target = lower.startsWith('ke ') ? trimmed.slice(3).trimStart() : trimmed;
  return `Melengkapi Persyaratan Administrasi ke ${target}`;
}

export function extractRtRwParts(rawRtRw: string): { rt: string; rw: string } {
  const trimmed = rawRtRw.trim();
  if (!trimmed) return { rt: '...', rw: '...' };
  const rtMatch = trimmed.match(/rt\s*[:.]?\s*([0-9]+)/i);
  const rwMatch = trimmed.match(/rw\s*[:.]?\s*([0-9]+)/i);
  if (rtMatch && rwMatch) {
    return { rt: rtMatch[1], rw: rwMatch[1] };
  }
  const slashMatch = trimmed.match(/([0-9]+)\s*\/\s*([0-9]+)/);
  if (slashMatch) {
    return { rt: slashMatch[1], rw: slashMatch[2] };
  }
  return { rt: trimmed, rw: '...' };
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadOfficialLetterPdf(
  request: LetterRequest,
  signerRole?: OfficialSignerRole,
  overrideLetterNumber?: string,
  portalSettings?: PortalSettings
): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 52;
  const contentWidth = pageWidth - margin * 2;
  const settings = portalSettings ?? DEFAULT_PORTAL_SETTINGS;
  const letterMeta = LETTER_TYPE_META[request.letterType];
  const resolvedRole = signerRole ?? request.signerRole ?? OfficialSignerRole.LURAH;
  const signer = OFFICIAL_SIGNERS[resolvedRole];
  const officialName =
    resolvedRole === OfficialSignerRole.LURAH ? settings.lurahName : settings.kasiName;
  const officialNip =
    resolvedRole === OfficialSignerRole.LURAH ? settings.lurahNip : settings.kasiNip;
  const resolvedNomor =
    overrideLetterNumber?.trim() ||
    request.letterNumber?.trim() ||
    defaultLetterNumberTemplate(request.letterType);

  let y = 38;

  // Kop Surat emblem
  const logoData = await loadImageAsDataUrl('/images/logo-kota-banjar.png');
  if (logoData) {
    doc.addImage(logoData, 'PNG', margin + 4, y, 52, 71);
  }

  const kopCenterX = (margin + 52 + 14 + (pageWidth - margin)) / 2;
  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('PEMERINTAH KOTA BANJAR', kopCenterX, y + 15, { align: 'center' });
  doc.setFontSize(12.5);
  doc.text('KECAMATAN BANJAR', kopCenterX, y + 30, { align: 'center' });
  doc.setFontSize(15.5);
  doc.text('KELURAHAN MEKARSARI', kopCenterX, y + 46, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(
    `${settings.officeAddress} Telepon ${settings.officePhone}`,
    kopCenterX,
    y + 59,
    { align: 'center' }
  );
  doc.text(`Website : ${MEKARSARI_DIRECTORY.OFFICE_WEBSITE}`, kopCenterX, y + 70, {
    align: 'center',
  });

  y += 79;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(2.6);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.8);
  doc.line(margin, y + 3.5, pageWidth - margin, y + 3.5);
  y += 28;

  // Document Title & Nomor
  const centerX = pageWidth / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  const titleText = letterMeta.officialDocumentTitle;
  doc.text(titleText, centerX, y, { align: 'center' });
  const titleWidth = doc.getTextWidth(titleText);
  doc.setLineWidth(0.9);
  doc.line(centerX - titleWidth / 2, y + 2.5, centerX + titleWidth / 2, y + 2.5);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Nomor : ${resolvedNomor}`, centerX, y, { align: 'center' });
  y += request.letterType === LetterType.SKTM ? 20 : 26;

  const drawParagraph = (text: string, bold = false, indent = 28, alignCenter = false): void => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(10.8);
    if (alignCenter) {
      const lines = doc.splitTextToSize(text, contentWidth);
      doc.text(lines, centerX, y, { align: 'center' });
      y += lines.length * 14.5 + 8;
      return;
    }
    const padded = indent > 0 ? `      ${text}` : text;
    const lines = doc.splitTextToSize(padded, contentWidth);
    doc.text(lines, margin, y);
    y += lines.length * 14.5 + 7;
  };

  const drawFields = (fields: [string, string][], rowGap = 4): void => {
    const labelX = margin + 28;
    const colonX = margin + 148;
    const valueX = colonX + 12;
    const valueWidth = pageWidth - margin - valueX;

    for (const [label, val] of fields) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.8);
      doc.text(label, labelX, y);
      doc.text(':', colonX, y);

      doc.setFont('helvetica', label === 'Nama' ? 'bold' : 'normal');
      const lines = doc.splitTextToSize(val || '-', valueWidth);
      doc.text(lines, valueX, y);
      y += Math.max(15, lines.length * 14) + rowGap;
    }
  };

  const resolvedAddress =
    request.address?.trim() || request.rtRw?.trim() || '-';
  const formattedPurpose = formatOfficialPurpose(request.purpose);

  if (request.letterType === LetterType.SKU) {
    drawParagraph(
      'Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar, menerangkan bahwa :'
    );
    drawFields([
      ['Nama', request.applicantName],
      ['Tempat/Tgl. Lahir', request.birthPlaceDate || '-'],
      ['Jenis Kelamin', request.gender || '-'],
      ['Agama', request.religion || '-'],
      ['Status Perkawinan', request.maritalStatus || '-'],
      ['Pekerjaan', request.occupation || '-'],
      ['Alamat', resolvedAddress],
    ]);
    doc.setFont('helvetica', 'normal');
    doc.text('Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.', margin + 160, y);
    y += 22;
    drawParagraph(
      `Benar yang bersangkutan adalah penduduk/warga sesuai alamat di atas, serta berdasarkan keterangan dari Ketua RT/RW setempat dan keterangan dari yang bersangkutan mempunyai usaha dibidang : "${request.businessField || '-'}"`
    );
    drawParagraph('Surat keterangan ini akan dipergunakan untuk keperluan :');
    drawParagraph(`“${formattedPurpose}”`, true, 0, true);
    drawParagraph(
      'Demikian, surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.'
    );
  } else if (request.letterType === LetterType.BELUM_MENIKAH) {
    drawParagraph(
      'Yang bertanda tangan di bawah ini Lurah Mekarsari Kecamatan Banjar Kota Banjar menerangkan seseorang di bawah ini :'
    );
    drawFields([
      ['Nama', request.applicantName],
      ['Tempat, Tgl. Lahir', request.birthPlaceDate || '-'],
      ['Jenis Kelamin', request.gender || '-'],
      ['Agama', request.religion || '-'],
      ['Status Perkawinan', request.maritalStatus || 'Belum Kawin'],
      ['Pekerjaan', request.occupation || '-'],
      ['Alamat', resolvedAddress],
    ]);
    doc.setFont('helvetica', 'normal');
    doc.text('Kelurahan Mekarsari Kecamatan Banjar Kota Banjar', margin + 160, y);
    y += 22;
    drawParagraph(
      'Benar yang bersangkutan adalah penduduk/warga Kelurahan Mekarsari yang bertempat tinggal di alamat tersebut di atas serta berdasarkan keterangan dari ketua RT/RW setempat, dan menurut pengakuan dari yang bersangkutan sampai dengan saat ini belum pernah menikah.'
    );
    drawParagraph('Surat keterangan ini akan dipergunakan untuk keperluan :');
    drawParagraph(`“${formattedPurpose}”`, true, 0, true);
    drawParagraph(
      'Demikian surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.'
    );
  } else if (request.letterType === LetterType.DOMISILI) {
    const domAddr = request.domicileAddress?.trim() || resolvedAddress;
    const { rt, rw } = extractRtRwParts(request.rtRw);
    drawParagraph(
      'Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar, menerangkan seseorang :'
    );
    drawFields(
      [
        ['Nama', request.applicantName],
        ['Tempat/Tgl. Lahir', request.birthPlaceDate || '-'],
        ['Jenis Kelamin', request.gender || '-'],
        ['Agama', request.religion || '-'],
        ['Status Perkawinan', request.maritalStatus || '-'],
        ['Pekerjaan', request.occupation || '-'],
        ['Alamat', resolvedAddress],
        ['Alamat Domisili', domAddr],
      ],
      3
    );
    doc.setFont('helvetica', 'normal');
    doc.text('Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.', margin + 160, y);
    y += 20;
    drawParagraph(
      `Bahwa orang tersebut menurut keterangan dari Ketua RT/RW setempat, benar saat ini tinggal/berdomisili di Lingkungan ${request.lingkungan || '............'} RT ${rt} RW ${rw} Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.`
    );
    drawParagraph('Surat keterangan ini akan dipergunakan untuk keperluan :');
    drawParagraph(`“${formattedPurpose}”`, true, 0, true);
    drawParagraph(
      'Demikian surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.'
    );
  } else if (request.letterType === LetterType.SKTM) {
    drawParagraph(
      'Yang bertanda tangan di bawah ini Lurah Mekarsari Kecamatan Banjar Kota Banjar, menerangkan dengan sebenarnya bahwa :'
    );
    drawFields(
      [
        ['Nama', request.applicantName],
        ['Tempat / Tgl. Lahir', request.birthPlaceDate || '-'],
        ['Jenis Kelamin', request.gender || '-'],
        ['Agama', request.religion || '-'],
        ['Status Perkawinan', request.maritalStatus || '-'],
        ['Pekerjaan', request.occupation || '-'],
        ['Alamat', resolvedAddress],
      ],
      2
    );
    doc.setFont('helvetica', 'normal');
    doc.text('Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.', margin + 160, y);
    y += 16;
    drawParagraph(
      'Berdasarkan surat keterangan yang bersangkutan dan diketahui RT/RW setempat orang tersebut di atas adalah benar warga penduduk Kelurahan Mekarsari Kecamatan Banjar Kota Banjar, dan yang bersangkutan benar pada saat ini merupakan keluarga TIDAK MAMPU, dan merupakan orang tua/wali dari :'
    );
    drawFields(
      [
        ['Nama', request.studentName || '-'],
        ['NIK', request.studentNik || '-'],
        ['Tempat Tgl. Lahir', request.studentBirthPlaceDate || '-'],
        ['Jenis Kelamin', request.studentGender || '-'],
        ['Alamat', request.studentAddress?.trim() || resolvedAddress],
      ],
      2
    );
    doc.setFont('helvetica', 'normal');
    doc.text('Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.', margin + 160, y);
    y += 16;
    drawParagraph('Surat keterangan ini untuk dipergunakan untuk :');
    drawParagraph(`“${formattedPurpose}”`, true, 0, true);
    drawParagraph(
      'Demikian Surat Keterangan ini kami buat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.'
    );
  } else {
    drawParagraph(
      'Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar, menerangkan bahwa :'
    );
    drawFields([
      ['Nama Lengkap', request.applicantName],
      ['NIK', request.nik],
      ['RT / RW', request.rtRw || '-'],
      ['No. Telepon / WA', request.phone],
      ['Jenis Layanan', letterMeta.title],
      ['Keperluan', formattedPurpose],
      ['Tanggal Pengajuan', formatDateId(request.createdAt)],
      ['Status Layanan', LETTER_STATUS_LABEL[request.status]],
    ]);
    y += 8;
    drawParagraph(
      'Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.'
    );
  }

  // Signature block
  const dateFormatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  let sigY = Math.min(pageHeight - 150, y + 18);
  const sigLeftX = pageWidth - margin - 210;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Mekarsari, ${dateFormatted}`, sigLeftX, sigY);
  sigY += 15;
  for (const line of signer.headerLines) {
    doc.text(line, sigLeftX, sigY);
    sigY += 14;
  }
  sigY += 42;
  doc.setFont('helvetica', 'bold');
  doc.text(officialName, sigLeftX, sigY);
  const nameWidth = doc.getTextWidth(officialName);
  doc.setLineWidth(0.9);
  doc.line(sigLeftX, sigY + 2.5, sigLeftX + nameWidth, sigY + 2.5);
  sigY += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`NIP. ${officialNip}`, sigLeftX, sigY);

  // Footer
  const footerY = pageHeight - 36;
  doc.setDrawColor(218, 218, 218);
  doc.setLineWidth(0.7);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  doc.setFontSize(8);
  doc.setTextColor(85, 85, 85);
  doc.text(`Registrasi LANTERA Kelurahan Mekarsari · ${request.trackingCode}`, margin, footerY + 13);

  doc.save(`LANTERA_${request.trackingCode}.pdf`);
}

export async function downloadAdminRecapPdf(
  recap: AdminRecapSummary,
  staffEmail: string
): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = 595;
  const margin = 48;
  let y = 42;

  const logoData = await loadImageAsDataUrl('/images/logo-kota-banjar.png');
  if (logoData) {
    doc.addImage(logoData, 'PNG', margin, y, 42, 57);
  }

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PEMERINTAH KOTA BANJAR — KELURAHAN MEKARSARI', margin + 56, y + 18);
  doc.setFontSize(11);
  doc.text(`REKAPITULASI LAYANAN TERPADU (${recap.mode})`, margin + 56, y + 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Periode: ${recap.periodTitle} · Petugas: ${staffEmail}`, margin + 56, y + 48);

  y += 70;
  doc.setLineWidth(1.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Ringkasan Volume Layanan', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Permohonan Surat: ${recap.totalLetters} total (${recap.completedLetters} selesai, ${recap.activeLetters} aktif, ${recap.cancelledLetters} dibatalkan)`,
    margin,
    y
  );
  y += 15;
  doc.text(
    `Pengaduan Warga: ${recap.totalReports} total (${recap.completedReports} selesai, ${recap.activeReports} aktif, ${recap.cancelledReports} dibatalkan)`,
    margin,
    y
  );
  y += 26;

  doc.setFont('helvetica', 'bold');
  doc.text('Rincian Jenis Surat', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const row of recap.letterRows) {
    doc.text(
      `${row.label}: ${row.totalCount} berkas (Diajukan ${row.pendingCount}, Diproses ${row.inProgressCount}, Selesai ${row.completedCount}, Batal ${row.cancelledCount})`,
      margin + 8,
      y
    );
    y += 14;
  }

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Rincian Kategori Pengaduan', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const row of recap.reportRows) {
    doc.text(
      `${row.label}: ${row.totalCount} laporan (Terkirim ${row.pendingCount}, Tindak Lanjut ${row.inProgressCount}, Selesai ${row.completedCount}, Batal ${row.cancelledCount})`,
      margin + 8,
      y
    );
    y += 14;
  }

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(recap.timeBreakdownTitle, margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (recap.timeBuckets.length === 0) {
    doc.text('Belum ada transaksi layanan pada periode ini.', margin + 8, y);
  } else {
    for (const bucket of recap.timeBuckets) {
      if (y > 780) {
        doc.addPage();
        y = 48;
      }
      doc.text(
        `${bucket.label}: ${bucket.letterCount} surat · ${bucket.reportCount} pengaduan`,
        margin + 8,
        y
      );
      y += 13;
    }
  }

  doc.save(`LANTERA_Rekap_${recap.mode}_${recap.year}.pdf`);
}
