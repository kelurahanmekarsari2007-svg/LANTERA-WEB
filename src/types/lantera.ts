import type { Timestamp } from 'firebase/firestore';

export enum LetterType {
  SKTM = 'SKTM',
  DOMISILI = 'DOMISILI',
  SKU = 'SKU',
  PENGANTAR_KTP_KK = 'PENGANTAR_KTP_KK',
  BELUM_MENIKAH = 'BELUM_MENIKAH',
  PENGANTAR_SKCK = 'PENGANTAR_SKCK',
}

export interface LetterTypeMeta {
  value: LetterType;
  title: string;
  shortCode: string;
  estimatedDays: string;
  summary: string;
  requirements: string[];
  officialDocumentTitle: string;
  requiresExtendedIdentity: boolean;
}

export const LETTER_TYPE_META: Record<LetterType, LetterTypeMeta> = {
  [LetterType.SKTM]: {
    value: LetterType.SKTM,
    title: 'Surat Keterangan Tidak Mampu (SKTM Sekolah)',
    shortCode: 'SKTM Sekolah',
    estimatedDays: '1 Hari Kerja',
    summary:
      'Untuk melengkapi persyaratan administrasi sekolah, pengajuan beasiswa, atau keringanan biaya pendidikan.',
    requirements: [
      'Fotokopi e-KTP Orang Tua/Wali & Kartu Keluarga (KK)',
      'Surat Pengantar dari Ketua RT & RW setempat',
      'Data lengkap siswa/anak (Nama, NIK, Tempat/Tgl. Lahir, dan Alamat)',
    ],
    officialDocumentTitle: 'SURAT KETERANGAN TIDAK MAMPU',
    requiresExtendedIdentity: true,
  },
  [LetterType.DOMISILI]: {
    value: LetterType.DOMISILI,
    title: 'Surat Keterangan Domisili Penduduk',
    shortCode: 'Domisili',
    estimatedDays: '1 Hari Kerja',
    summary:
      'Keterangan resmi tempat tinggal penduduk di wilayah Kelurahan Mekarsari sesuai pengantar RT/RW.',
    requirements: [
      'Fotokopi e-KTP & Kartu Keluarga (KK)',
      'Surat Pengantar RT & RW Kelurahan Mekarsari',
      'Alamat domisili saat ini & nama lingkungan di Kelurahan Mekarsari',
    ],
    officialDocumentTitle: 'SURAT KETERANGAN DOMISILI',
    requiresExtendedIdentity: true,
  },
  [LetterType.SKU]: {
    value: LetterType.SKU,
    title: 'Surat Keterangan Usaha',
    shortCode: 'SKU',
    estimatedDays: '1–2 Hari Kerja',
    summary:
      'Dokumen pendukung legalitas UMKM, pengajuan KUR perbankan, atau pembuatan NIB.',
    requirements: [
      'Fotokopi e-KTP & Kartu Keluarga (KK)',
      'Surat Pengantar RT & RW sesuai lokasi usaha',
      'Foto tempat usaha atau bukti aktivitas usaha',
    ],
    officialDocumentTitle: 'SURAT KETERANGAN USAHA',
    requiresExtendedIdentity: true,
  },
  [LetterType.PENGANTAR_KTP_KK]: {
    value: LetterType.PENGANTAR_KTP_KK,
    title: 'Pengantar e-KTP / Kartu Keluarga',
    shortCode: 'KTP / KK',
    estimatedDays: '1 Hari Kerja',
    summary:
      'Surat pengantar perekaman e-KTP baru, pembaruan KK, atau pergantian dokumen hilang/rusak.',
    requirements: [
      'Surat Pengantar RT & RW',
      'Kartu Keluarga (KK) asli / fotokopi',
      'Surat Kehilangan Kepolisian (khusus dokumen hilang)',
    ],
    officialDocumentTitle: 'PENGANTAR E-KTP / KARTU KELUARGA',
    requiresExtendedIdentity: false,
  },
  [LetterType.BELUM_MENIKAH]: {
    value: LetterType.BELUM_MENIKAH,
    title: 'Surat Keterangan Belum Menikah',
    shortCode: 'Belum Nikah',
    estimatedDays: '1 Hari Kerja',
    summary:
      'Untuk keperluan administrasi pernikahan (KUA/Catatan Sipil) atau persyaratan melamar pekerjaan.',
    requirements: [
      'Fotokopi e-KTP & Kartu Keluarga (KK)',
      'Surat Pengantar RT & RW setempat',
      'Surat Pernyataan Belum Pernah Menikah bermaterai Rp10.000',
    ],
    officialDocumentTitle: 'SURAT KETERANGAN BELUM MENIKAH',
    requiresExtendedIdentity: true,
  },
  [LetterType.PENGANTAR_SKCK]: {
    value: LetterType.PENGANTAR_SKCK,
    title: 'Surat Pengantar SKCK',
    shortCode: 'SKCK',
    estimatedDays: '1 Hari Kerja',
    summary: 'Pengantar kelurahan untuk penerbitan SKCK di Polsek/Polres setempat.',
    requirements: [
      'Fotokopi e-KTP & Kartu Keluarga (KK)',
      'Surat Pengantar RT & RW setempat',
      'Pas foto berwarna latar merah ukuran 4x6 (untuk dibawa ke Polsek)',
    ],
    officialDocumentTitle: 'SURAT PENGANTAR SKCK',
    requiresExtendedIdentity: false,
  },
};

export const LETTER_TYPES_LIST = Object.values(LETTER_TYPE_META);

export enum LetterStatus {
  DIAJUKAN = 'DIAJUKAN',
  DIPROSES = 'DIPROSES',
  SELESAI = 'SELESAI',
  DIBATALKAN = 'DIBATALKAN',
}

export const LETTER_STATUS_LABEL: Record<LetterStatus, string> = {
  [LetterStatus.DIAJUKAN]: 'Diajukan',
  [LetterStatus.DIPROSES]: 'Diproses',
  [LetterStatus.SELESAI]: 'Selesai',
  [LetterStatus.DIBATALKAN]: 'Dibatalkan',
};

export enum ReportCategory {
  INFRASTRUKTUR = 'INFRASTRUKTUR',
  KEBERSIHAN = 'KEBERSIHAN',
  PENERANGAN = 'PENERANGAN',
  KEAMANAN = 'KEAMANAN',
  SOSIAL = 'SOSIAL',
  ADMINISTRASI = 'ADMINISTRASI',
}

export const REPORT_CATEGORY_META: Record<
  ReportCategory,
  { value: ReportCategory; label: string; hint: string }
> = {
  [ReportCategory.INFRASTRUKTUR]: {
    value: ReportCategory.INFRASTRUKTUR,
    label: 'Infrastruktur & Jalan',
    hint: 'Jalan berlubang, drainase tersumbat, jembatan rusak',
  },
  [ReportCategory.KEBERSIHAN]: {
    value: ReportCategory.KEBERSIHAN,
    label: 'Kebersihan & Sampah',
    hint: 'Penumpukan sampah, TPS penuh, saluran kotor',
  },
  [ReportCategory.PENERANGAN]: {
    value: ReportCategory.PENERANGAN,
    label: 'Penerangan Jalan',
    hint: 'Lampu jalan (PJU) padam atau tiang miring',
  },
  [ReportCategory.KEAMANAN]: {
    value: ReportCategory.KEAMANAN,
    label: 'Keamanan & Ketertiban',
    hint: 'Gangguan ketertiban, pos kamling, rawan lalu lintas',
  },
  [ReportCategory.SOSIAL]: {
    value: ReportCategory.SOSIAL,
    label: 'Sosial & Kesehatan',
    hint: 'Posyandu, layanan lansia, warga membutuhkan bantuan',
  },
  [ReportCategory.ADMINISTRASI]: {
    value: ReportCategory.ADMINISTRASI,
    label: 'Administrasi Layanan',
    hint: 'Saran atau kendala pelayanan loket kelurahan',
  },
};

export const REPORT_CATEGORIES_LIST = Object.values(REPORT_CATEGORY_META);

export enum ReportUrgency {
  BIASA = 'BIASA',
  MENDESAK = 'MENDESAK',
}

export const REPORT_URGENCY_LABEL: Record<ReportUrgency, string> = {
  [ReportUrgency.BIASA]: 'Normal',
  [ReportUrgency.MENDESAK]: 'Mendesak',
};

export enum ReportStatus {
  TERKIRIM = 'TERKIRIM',
  DITINDAKLANJUTI = 'DITINDAKLANJUTI',
  SELESAI = 'SELESAI',
  DIBATALKAN = 'DIBATALKAN',
}

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  [ReportStatus.TERKIRIM]: 'Terkirim',
  [ReportStatus.DITINDAKLANJUTI]: 'Ditindaklanjuti',
  [ReportStatus.SELESAI]: 'Selesai',
  [ReportStatus.DIBATALKAN]: 'Dibatalkan',
};

export enum OfficialSignerRole {
  LURAH = 'LURAH',
  KASI_EKBANG = 'KASI_EKBANG',
}

export interface OfficialSignerMeta {
  role: OfficialSignerRole;
  displayTitle: string;
  headerLines: string[];
  officialName: string;
  nip: string;
}

export const OFFICIAL_SIGNERS: Record<OfficialSignerRole, OfficialSignerMeta> = {
  [OfficialSignerRole.LURAH]: {
    role: OfficialSignerRole.LURAH,
    displayTitle: 'Lurah Mekarsari',
    headerLines: ['an. Camat Banjar', 'Lurah Mekarsari'],
    officialName: 'ASEP INTAN YULIANA, S.STP., M.A.P',
    nip: '199207292015071003',
  },
  [OfficialSignerRole.KASI_EKBANG]: {
    role: OfficialSignerRole.KASI_EKBANG,
    displayTitle: 'An. Lurah Mekarsari U.b Kasi Ekbang',
    headerLines: ['An. Lurah Mekarsari', 'U.b', 'Kasi Ekbang'],
    officialName: 'BUDIAMAN PRACITA, A.Md',
    nip: '198210112009011007',
  },
};

export interface CitizenProfile {
  id: string;
  userId: string;
  fullName: string;
  nik: string;
  rtRw: string;
  address: string;
  phone: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LetterRequest {
  id: string;
  userId: string;
  trackingCode: string;
  letterType: LetterType;
  applicantName: string;
  nik: string;
  rtRw: string;
  phone: string;
  purpose: string;
  notes?: string;
  birthPlaceDate?: string;
  gender?: string;
  religion?: string;
  maritalStatus?: string;
  occupation?: string;
  address?: string;
  domicileAddress?: string;
  lingkungan?: string;
  studentName?: string;
  studentNik?: string;
  studentBirthPlaceDate?: string;
  studentGender?: string;
  studentAddress?: string;
  businessField?: string;
  letterNumber?: string;
  signerRole?: OfficialSignerRole;
  ktpPhotoBase64: string;
  pengantarPhotoBase64: string;
  usahaPhotoBase64?: string;
  optionalPhotoBase64?: string;
  status: LetterStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CitizenReport {
  id: string;
  userId: string;
  ticketCode: string;
  category: ReportCategory;
  title: string;
  location: string;
  description: string;
  urgency: ReportUrgency;
  status: ReportStatus;
  adminNotes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VillageAnnouncement {
  id: string;
  tag: string;
  title: string;
  dateLabel: string;
  summary: string;
  fullContent: string;
  location: string;
  isActive?: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PortalSettings {
  officeAddress: string;
  officePhone: string;
  officeHours: string;
  motto: string;
  lurahName: string;
  lurahNip: string;
  kasiName: string;
  kasiNip: string;
  updatedAt?: Timestamp | null;
}

export interface EmergencyContact {
  name: string;
  role: string;
  phone: string;
}

export interface PbbReceivableRecord {
  no: number;
  nop: string;
  normalizedNop: string;
  blockCode: string;
  taxYear: string;
  taxpayerName: string;
  spptCount: number;
}

export interface ActivityNotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'SURAT' | 'PENGADUAN' | 'PETUGAS' | 'PROFIL' | 'PBB';
  createdAtMs: number;
  isRead: boolean;
  isError?: boolean;
  targetTab?: string;
  openStaffDesk?: boolean;
}

export const MEKARSARI_DIRECTORY = {
  OFFICE_NAME: 'Kantor Kelurahan Mekarsari',
  OFFICE_ADDRESS: 'Jalan Tentara Pelajar No. 12. Banjar 46321 Jawa Barat',
  OFFICE_PHONE: '(0265) 744323',
  OFFICE_WEBSITE: 'www.kelurahanmekarsari.banjarkota.go.id',
  OFFICE_HOURS: 'Senin – Jumat, 08.00 – 15.30 WIB',
  OFFICE_EMAIL: 'kelurahan.mekarsari2007@gmail.com',
  MOTTO: 'Cepat, Transparan, Melayani dengan Cahaya Kepedulian',
  genderOptions: ['Laki-laki', 'Perempuan'],
  religionOptions: ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'],
  maritalStatusOptions: ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'],
  rtRwPresets: [
    'RT 001 / RW 001',
    'RT 002 / RW 001',
    'RT 003 / RW 002',
    'RT 004 / RW 002',
    'RT 001 / RW 003',
    'RT 002 / RW 003',
    'RT 001 / RW 004',
    'RT 002 / RW 004',
  ],
  announcements: [
    {
      id: 'ann_1',
      tag: 'Pelayanan',
      title: 'Layanan Jemput Bola Perekaman e-KTP & KIA Warga',
      dateLabel: 'Sabtu, 20 Des 2026 · 08.30 WIB',
      summary:
        'Disdukcapil bersama Kelurahan Mekarsari membuka layanan rekam e-KTP dan Kartu Identitas Anak di Aula Kelurahan.',
      fullContent:
        'Warga Kelurahan Mekarsari yang belum melakukan perekaman e-KTP atau pembuatan Kartu Identitas Anak (KIA) dapat hadir langsung ke Aula Kantor Kelurahan Mekarsari pada hari Sabtu mulai pukul 08.30 hingga 13.00 WIB. Harap membawa fotokopi Kartu Keluarga dan akta kelahiran asli/salinan.',
      location: 'Aula Kantor Kelurahan Mekarsari',
    },
    {
      id: 'ann_2',
      tag: 'Kesehatan',
      title: 'Posyandu Balita, Lansia & Pemeriksaan Gizi RW 01–04',
      dateLabel: 'Selasa, 16 Des 2026 · 09.00 WIB',
      summary:
        'Penimbangan balita, pemberian vitamin, serta cek tekanan darah dan gula darah gratis bagi lansia.',
      fullContent:
        'Kader Posyandu Mekarsari bekerja sama dengan Puskesmas setempat mengadakan pemeriksaan kesehatan terpadu untuk balita dan warga lanjut usia. Warga diimbau membawa buku KIA dan kartu identitas saat hadir di Balai Warga masing-masing RW.',
      location: 'Balai Warga RW 01 – RW 04',
    },
    {
      id: 'ann_3',
      tag: 'Gotong Royong',
      title: 'Kerja Bakti Bersih Saluran & Antisipasi Musim Hujan',
      dateLabel: 'Minggu, 21 Des 2026 · 07.00 WIB',
      summary:
        'Gerakan serentak pembersihan selokan dan pemangkasan dahan rawan tumbang di lingkungan Mekarsari.',
      fullContent:
        'Seluruh Ketua RT/RW bersama warga diajak berpartisipasi dalam kerja bakti lingkungan guna memastikan saluran air lancar selama puncak musim penghujan. Kantong sampah organik dan armada angkut kebersihan akan disiagakan di tiap sudut RW.',
      location: 'Seluruh Wilayah RW 01 – RW 08',
    },
    {
      id: 'ann_4',
      tag: 'UMKM',
      title: 'Pendampingan Pembuatan NIB & Sertifikasi Halal UMKM',
      dateLabel: 'Rabu, 24 Des 2026 · 10.00 WIB',
      summary:
        'Klinik pendampingan gratis bagi pelaku usaha rumahan Mekarsari untuk memiliki Nomor Induk Berusaha.',
      fullContent:
        'Pelaku usaha mikro dan kecil di Kelurahan Mekarsari dapat memanfaatkan fasilitas pendampingan OSS-RBA untuk penerbitan NIB secara gratis. Siapkan KTP, alamat email aktif, dan Surat Keterangan Usaha (SKU) yang dapat diajukan langsung lewat menu Layanan Surat di aplikasi LANTERA.',
      location: 'Ruang Pelayanan Terpadu Lt. 1',
    },
  ] as VillageAnnouncement[],
  contacts: [
    {
      name: 'Sekretariat Pelayanan LANTERA',
      role: 'Loket Administrasi & Surat',
      phone: '(0265) 744323',
    },
    {
      name: 'Bhabinkamtibmas Mekarsari',
      role: 'Keamanan & Ketertiban Wilayah',
      phone: '0812-8890-1102',
    },
    {
      name: 'Babinsa Kelurahan Mekarsari',
      role: 'Pembinaan Teritorial & Kebencanaan',
      phone: '0813-8401-2204',
    },
    {
      name: 'Puskesmas Kelurahan Mekarsari',
      role: 'Layanan Kesehatan & Ambulans',
      phone: '(0265) 742310',
    },
    {
      name: 'Posko Damkar & Kedaruratan',
      role: 'Penanggulangan Bencana 24 Jam',
      phone: '112',
    },
  ] as EmergencyContact[],
};

export const DEFAULT_PORTAL_SETTINGS: PortalSettings = {
  officeAddress: MEKARSARI_DIRECTORY.OFFICE_ADDRESS,
  officePhone: MEKARSARI_DIRECTORY.OFFICE_PHONE,
  officeHours: MEKARSARI_DIRECTORY.OFFICE_HOURS,
  motto: MEKARSARI_DIRECTORY.MOTTO,
  lurahName: OFFICIAL_SIGNERS[OfficialSignerRole.LURAH].officialName,
  lurahNip: OFFICIAL_SIGNERS[OfficialSignerRole.LURAH].nip,
  kasiName: OFFICIAL_SIGNERS[OfficialSignerRole.KASI_EKBANG].officialName,
  kasiNip: OFFICIAL_SIGNERS[OfficialSignerRole.KASI_EKBANG].nip,
};

