import { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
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
import {
  defaultLetterNumberTemplate,
  downloadOfficialLetterPdf,
  extractRtRwParts,
  formatOfficialPurpose,
} from '../utils/pdfExport';
import { formatDateId } from '../utils/recapCalculator';

interface OfficialLetterPreviewModalProps {
  request: LetterRequest;
  isStaff?: boolean;
  portalSettings?: PortalSettings;
  onSaveMetadata?: (letterNumber: string, signerRole: OfficialSignerRole) => Promise<void>;
  onClose: () => void;
}

export function OfficialLetterPreviewModal({
  request,
  isStaff = false,
  portalSettings,
  onSaveMetadata,
  onClose,
}: OfficialLetterPreviewModalProps) {
  const [letterNumber, setLetterNumber] = useState(
    request.letterNumber?.trim() || defaultLetterNumberTemplate(request.letterType)
  );
  const [signerRole, setSignerRole] = useState<OfficialSignerRole>(
    request.signerRole ?? OfficialSignerRole.LURAH
  );
  const [isDownloading, setIsDownloading] = useState(false);

  const settings = portalSettings ?? DEFAULT_PORTAL_SETTINGS;
  const meta = LETTER_TYPE_META[request.letterType];
  const signer = OFFICIAL_SIGNERS[signerRole];
  const officialName =
    signerRole === OfficialSignerRole.LURAH ? settings.lurahName : settings.kasiName;
  const officialNip =
    signerRole === OfficialSignerRole.LURAH ? settings.lurahNip : settings.kasiNip;
  const resolvedAddress = request.address?.trim() || request.rtRw?.trim() || '-';
  const formattedPurpose = formatOfficialPurpose(request.purpose);
  const { rt, rw } = extractRtRwParts(request.rtRw);
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      if (isStaff && onSaveMetadata) {
        await onSaveMetadata(letterNumber, signerRole);
      }
      await downloadOfficialLetterPdf(request, signerRole, letterNumber, settings);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Dokumen Surat Resmi"
    >
      <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#DCE5DF] dark:border-[#2F3733] no-print">
          <div>
            <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Pratinjau Dokumen Resmi ({request.trackingCode})
            </h3>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
              {meta.title} · Format A4 Kop Kelurahan Mekarsari
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28] whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {isDownloading ? 'Menyiapkan PDF...' : 'Unduh PDF A4'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              aria-label="Tutup pratinjau surat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isStaff && (
          <div className="px-6 py-3 bg-[#F6F9F7] dark:bg-[#1A221E] border-b border-[#DCE5DF] dark:border-[#2F3733] grid grid-cols-1 md:grid-cols-2 gap-4 no-print">
            <div>
              <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                Nomor Surat Resmi
              </label>
              <input
                type="text"
                value={letterNumber}
                onChange={(e) => setLetterNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512] text-[#151E1A] dark:text-[#E0E4E0]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2] mb-1">
                Pejabat Penanda Tangan
              </label>
              <select
                value={signerRole}
                onChange={(e) => setSignerRole(e.target.value as OfficialSignerRole)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#0E1512] text-[#151E1A] dark:text-[#E0E4E0]"
              >
                <option value={OfficialSignerRole.LURAH}>
                  Lurah Mekarsari ({settings.lurahName})
                </option>
                <option value={OfficialSignerRole.KASI_EKBANG}>
                  An. Lurah U.b Kasi Ekbang ({settings.kasiName})
                </option>
              </select>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 bg-[#EAEFE9] dark:bg-[#09100D]">
          <div className="bg-white text-[#111111] max-w-[680px] mx-auto shadow-sm border border-[#DADADA] p-10 sm:p-12 text-[13px] leading-relaxed">
            {/* Kop Surat */}
            <div className="flex items-center gap-4 pb-3 border-b-[3px] border-[#111111] relative">
              <img
                src="/images/logo-kota-banjar.png"
                alt="Logo Pemerintah Kota Banjar"
                referrerPolicy="no-referrer"
                className="w-14 h-[76px] object-contain shrink-0"
              />
              <div className="flex-1 text-center">
                <p className="text-[15px] font-bold tracking-wide">PEMERINTAH KOTA BANJAR</p>
                <p className="text-[13px] font-bold">KECAMATAN BANJAR</p>
                <p className="text-[17px] font-bold">KELURAHAN MEKARSARI</p>
                <p className="text-[10.5px]">
                  {settings.officeAddress} Telepon {settings.officePhone}
                </p>
                <p className="text-[10.5px]">Website : {MEKARSARI_DIRECTORY.OFFICE_WEBSITE}</p>
              </div>
            </div>
            <div className="border-b border-[#111111] mt-[3px] mb-6" />

            {/* Judul Surat */}
            <div className="text-center mb-6">
              <p className="text-[14px] font-bold underline underline-offset-4">
                {meta.officialDocumentTitle}
              </p>
              <p className="text-[12.5px] mt-1 font-mono-tabular">Nomor : {letterNumber}</p>
            </div>

            {/* Isi Surat */}
            {request.letterType === LetterType.SKU && (
              <div className="space-y-4">
                <p className="indent-8">
                  Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar,
                  menerangkan bahwa :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama', request.applicantName, true],
                    ['Tempat/Tgl. Lahir', request.birthPlaceDate || '-'],
                    ['Jenis Kelamin', request.gender || '-'],
                    ['Agama', request.religion || '-'],
                    ['Status Perkawinan', request.maritalStatus || '-'],
                    ['Pekerjaan', request.occupation || '-'],
                    ['Alamat', resolvedAddress],
                  ]}
                  suffixLine="Kelurahan Mekarsari Kecamatan Banjar Kota Banjar."
                />
                <p className="indent-8">
                  Benar yang bersangkutan adalah penduduk/warga sesuai alamat di atas, serta
                  berdasarkan keterangan dari Ketua RT/RW setempat dan keterangan dari yang
                  bersangkutan mempunyai usaha dibidang :{' '}
                  <strong>“{request.businessField || '-'}”</strong>
                </p>
                <p className="indent-8">Surat keterangan ini akan dipergunakan untuk keperluan :</p>
                <p className="text-center font-bold">“{formattedPurpose}”</p>
                <p className="indent-8">
                  Demikian, surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan
                  sebagaimana mestinya.
                </p>
              </div>
            )}

            {request.letterType === LetterType.BELUM_MENIKAH && (
              <div className="space-y-4">
                <p className="indent-8">
                  Yang bertanda tangan di bawah ini Lurah Mekarsari Kecamatan Banjar Kota Banjar
                  menerangkan seseorang di bawah ini :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama', request.applicantName, true],
                    ['Tempat, Tgl. Lahir', request.birthPlaceDate || '-'],
                    ['Jenis Kelamin', request.gender || '-'],
                    ['Agama', request.religion || '-'],
                    ['Status Perkawinan', request.maritalStatus || 'Belum Kawin'],
                    ['Pekerjaan', request.occupation || '-'],
                    ['Alamat', resolvedAddress],
                  ]}
                  suffixLine="Kelurahan Mekarsari Kecamatan Banjar Kota Banjar"
                />
                <p className="indent-8">
                  Benar yang bersangkutan adalah penduduk/warga Kelurahan Mekarsari yang bertempat
                  tinggal di alamat tersebut di atas serta berdasarkan keterangan dari ketua RT/RW
                  setempat, dan menurut pengakuan dari yang bersangkutan sampai dengan saat ini{' '}
                  <strong>belum pernah menikah.</strong>
                </p>
                <p className="indent-8">Surat keterangan ini akan dipergunakan untuk keperluan :</p>
                <p className="text-center font-bold">“{formattedPurpose}”</p>
                <p className="indent-8">
                  Demikian, surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan
                  sebagaimana mestinya.
                </p>
              </div>
            )}

            {request.letterType === LetterType.DOMISILI && (
              <div className="space-y-4">
                <p className="indent-8">
                  Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar,
                  menerangkan seseorang :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama', request.applicantName, true],
                    ['Tempat/Tgl. Lahir', request.birthPlaceDate || '-'],
                    ['Jenis Kelamin', request.gender || '-'],
                    ['Agama', request.religion || '-'],
                    ['Status Perkawinan', request.maritalStatus || '-'],
                    ['Pekerjaan', request.occupation || '-'],
                    ['Alamat', resolvedAddress],
                    ['Alamat Domisili', request.domicileAddress?.trim() || resolvedAddress],
                  ]}
                  suffixLine="Kelurahan Mekarsari Kecamatan Banjar Kota Banjar."
                />
                <p className="indent-8">
                  Bahwa orang tersebut menurut keterangan dari Ketua RT/RW setempat, benar saat ini
                  tinggal/berdomisili di Lingkungan {request.lingkungan || '............'} RT {rt} RW{' '}
                  {rw} Kelurahan Mekarsari Kecamatan Banjar Kota Banjar.
                </p>
                <p className="indent-8">Surat keterangan ini akan dipergunakan untuk keperluan :</p>
                <p className="text-center font-bold">“{formattedPurpose}”</p>
                <p className="indent-8">
                  Demikian surat keterangan ini kami buat dengan sebenarnya untuk dipergunakan
                  sebagaimana mestinya.
                </p>
              </div>
            )}

            {request.letterType === LetterType.SKTM && (
              <div className="space-y-3">
                <p className="indent-8">
                  Yang bertanda tangan di bawah ini Lurah Mekarsari Kecamatan Banjar Kota Banjar,
                  menerangkan dengan sebenarnya bahwa :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama', request.applicantName, true],
                    ['Tempat / Tgl. Lahir', request.birthPlaceDate || '-'],
                    ['Jenis Kelamin', request.gender || '-'],
                    ['Agama', request.religion || '-'],
                    ['Status Perkawinan', request.maritalStatus || '-'],
                    ['Pekerjaan', request.occupation || '-'],
                    ['Alamat', resolvedAddress],
                  ]}
                  suffixLine="Kelurahan Mekarsari Kecamatan Banjar Kota Banjar."
                />
                <p className="indent-8">
                  Berdasarkan surat keterangan yang bersangkutan dan diketahui RT/RW setempat orang
                  tersebut di atas adalah benar warga penduduk Kelurahan Mekarsari Kecamatan Banjar
                  Kota Banjar, dan yang bersangkutan benar pada saat ini merupakan keluarga{' '}
                  <strong>TIDAK MAMPU</strong>, dan merupakan orang tua/wali dari :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama', request.studentName || '-', true],
                    ['NIK', request.studentNik || '-'],
                    ['Tempat Tgl. Lahir', request.studentBirthPlaceDate || '-'],
                    ['Jenis Kelamin', request.studentGender || '-'],
                    ['Alamat', request.studentAddress?.trim() || resolvedAddress],
                  ]}
                  suffixLine="Kelurahan Mekarsari Kecamatan Banjar Kota Banjar."
                />
                <p className="indent-8">Surat keterangan ini untuk dipergunakan untuk :</p>
                <p className="text-center font-bold">“{formattedPurpose}”</p>
                <p className="indent-8">
                  Demikian Surat Keterangan ini kami buat dengan sebenarnya untuk dipergunakan
                  sebagaimana mestinya.
                </p>
              </div>
            )}

            {(request.letterType === LetterType.PENGANTAR_KTP_KK ||
              request.letterType === LetterType.PENGANTAR_SKCK) && (
              <div className="space-y-4">
                <p className="indent-8">
                  Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar,
                  menerangkan bahwa :
                </p>
                <KeyValueGrid
                  rows={[
                    ['Nama Lengkap', request.applicantName, true],
                    ['NIK', request.nik],
                    ['RT / RW', request.rtRw || '-'],
                    ['No. Telepon / WA', request.phone],
                    ['Jenis Layanan', meta.title],
                    ['Keperluan', formattedPurpose],
                    ['Tanggal Pengajuan', formatDateId(request.createdAt)],
                    ['Status Layanan', LETTER_STATUS_LABEL[request.status]],
                  ]}
                />
                <p className="indent-8">
                  Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan
                  sebagaimana mestinya.
                </p>
              </div>
            )}

            {/* Blok Tanda Tangan */}
            <div className="mt-10 flex justify-end">
              <div className="w-[260px]">
                <p>Mekarsari, {todayLabel}</p>
                {signer.headerLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <div className="h-16" />
                <p className="font-bold underline underline-offset-4">{officialName}</p>
                <p className="text-[12px] mt-0.5 font-mono-tabular">NIP. {officialNip}</p>
              </div>
            </div>

            <div className="mt-10 pt-2 border-t border-[#DADADA] text-[10px] text-[#555555] font-mono-tabular">
              Registrasi LANTERA Kelurahan Mekarsari · {request.trackingCode}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KeyValueGrid({
  rows,
  suffixLine,
}: {
  rows: [string, string, boolean?][];
  suffixLine?: string;
}) {
  return (
    <div className="pl-6 space-y-1">
      {rows.map(([label, value, isBold]) => (
        <div key={label} className="grid grid-cols-[140px_14px_1fr] items-start">
          <span>{label}</span>
          <span>:</span>
          <span className={isBold ? 'font-bold' : ''}>{value}</span>
        </div>
      ))}
      {suffixLine && (
        <div className="grid grid-cols-[140px_14px_1fr]">
          <span />
          <span />
          <span>{suffixLine}</span>
        </div>
      )}
    </div>
  );
}
