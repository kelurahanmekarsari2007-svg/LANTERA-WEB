import { useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, Upload, UserCheck } from 'lucide-react';
import { submitLetterRequest } from '../services/lanteraRepository';
import {
  LETTER_TYPE_META,
  LETTER_TYPES_LIST,
  LetterType,
  MEKARSARI_DIRECTORY,
  type CitizenProfile,
} from '../types/lantera';
import { compressImageToBase64, estimateBase64Kb, toImageDataUrl } from '../utils/imageCompression';

interface LayananSuratViewProps {
  initialLetterType?: LetterType;
  profile: CitizenProfile | null;
  onSubmitted: (trackingCode: string, letterType: LetterType) => void;
  onNotify: (title: string, message: string, isError?: boolean) => void;
}

export function LayananSuratView({
  initialLetterType = LetterType.DOMISILI,
  profile,
  onSubmitted,
  onNotify,
}: LayananSuratViewProps) {
  const [letterType, setLetterType] = useState<LetterType>(initialLetterType);
  const [applicantName, setApplicantName] = useState('');
  const [nik, setNik] = useState('');
  const [rtRw, setRtRw] = useState(MEKARSARI_DIRECTORY.rtRwPresets[0]);
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');

  // Extended identity fields
  const [birthPlaceDate, setBirthPlaceDate] = useState('');
  const [gender, setGender] = useState(MEKARSARI_DIRECTORY.genderOptions[0]);
  const [religion, setReligion] = useState(MEKARSARI_DIRECTORY.religionOptions[0]);
  const [maritalStatus, setMaritalStatus] = useState(MEKARSARI_DIRECTORY.maritalStatusOptions[0]);
  const [occupation, setOccupation] = useState('');
  const [address, setAddress] = useState('');

  // Domisili specific
  const [domicileAddress, setDomicileAddress] = useState('');
  const [lingkungan, setLingkungan] = useState('');

  // SKU specific
  const [businessField, setBusinessField] = useState('');

  // SKTM Sekolah specific
  const [studentName, setStudentName] = useState('');
  const [studentNik, setStudentNik] = useState('');
  const [studentBirthPlaceDate, setStudentBirthPlaceDate] = useState('');
  const [studentGender, setStudentGender] = useState(MEKARSARI_DIRECTORY.genderOptions[0]);
  const [studentAddress, setStudentAddress] = useState('');

  // Photo attachments
  const [ktpPhoto, setKtpPhoto] = useState('');
  const [pengantarPhoto, setPengantarPhoto] = useState('');
  const [usahaPhoto, setUsahaPhoto] = useState('');
  const [optionalPhoto, setOptionalPhoto] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  useEffect(() => {
    setLetterType(initialLetterType);
  }, [initialLetterType]);

  const meta = LETTER_TYPE_META[letterType];

  const handleAutofillProfile = () => {
    if (!profile) {
      onNotify('Profil Belum Tersimpan', 'Lengkapi biodata Anda di menu Profil terlebih dahulu.', true);
      return;
    }
    if (profile.fullName) setApplicantName(profile.fullName);
    if (profile.nik) setNik(profile.nik);
    if (profile.rtRw) setRtRw(profile.rtRw);
    if (profile.phone) setPhone(profile.phone);
    if (profile.address) {
      setAddress(profile.address);
      if (!domicileAddress) setDomicileAddress(profile.address);
    }
    onNotify('Biodata Diterapkan', 'Data dari profil warga telah diisi ke formulir surat.');
  };

  const handlePhotoUpload = async (
    file: File | undefined,
    setter: (val: string) => void
  ) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressImageToBase64(file);
      setter(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessCode(null);
    setIsSubmitting(true);
    try {
      const code = await submitLetterRequest({
        letterType,
        applicantName,
        nik,
        rtRw,
        phone,
        purpose,
        notes,
        birthPlaceDate,
        gender,
        religion,
        maritalStatus,
        occupation,
        address,
        domicileAddress,
        lingkungan,
        studentName,
        studentNik,
        studentBirthPlaceDate,
        studentGender,
        studentAddress,
        businessField,
        ktpPhotoBase64: ktpPhoto,
        pengantarPhotoBase64: pengantarPhoto,
        usahaPhotoBase64: usahaPhoto || undefined,
        optionalPhotoBase64: optionalPhoto || undefined,
      });
      setSuccessCode(code);
      onSubmitted(code, letterType);
      setPurpose('');
      setNotes('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim permohonan surat.';
      setErrorMsg(msg);
      onNotify('Gagal Mengajukan Surat', msg, true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#151E1A] dark:text-[#E0E4E0]">
            Pengajuan Layanan Surat Kelurahan
          </h2>
          <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2]">
            Pilih jenis surat keterangan dan unggah lampiran dokumen persyaratan.
          </p>
        </div>
        {profile && (
          <button
            type="button"
            onClick={handleAutofillProfile}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#0D5C43] dark:border-[#7ED8B5] text-xs font-semibold text-[#0D5C43] dark:text-[#7ED8B5] hover:bg-[#0D5C43]/5 whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-4 h-4" />
            Isi Otomatis dari Profil
          </button>
        )}
      </div>

      {/* Letter Type Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {LETTER_TYPES_LIST.map((item) => {
          const active = item.value === letterType;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setLetterType(item.value)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                active
                  ? 'bg-[#0D5C43] border-[#0D5C43] text-white'
                  : 'bg-white dark:bg-[#161D1A] border-[#DCE5DF] dark:border-[#2F3733] text-[#151E1A] dark:text-[#E0E4E0] hover:border-[#0D5C43]'
              }`}
            >
              <p className="text-xs font-semibold truncate">{item.shortCode}</p>
              <p
                className={`text-[11px] mt-0.5 truncate ${
                  active ? 'text-white/80' : 'text-[#3F4944] dark:text-[#BFC9C2]'
                }`}
              >
                {item.estimatedDays}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-6"
        >
          <div className="pb-4 border-b border-[#DCE5DF] dark:border-[#2F3733]">
            <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              {meta.title}
            </h3>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] mt-1">{meta.summary}</p>
          </div>

          {successCode && (
            <div className="p-4 rounded-lg bg-[#D6F5E3] dark:bg-[#0B5D38]/30 text-[#0B5D38] dark:text-[#7ED8B5] flex items-center gap-3 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Pengajuan berhasil dikirim! Kode pelacakan:{' '}
                  <span className="font-mono-tabular">{successCode}</span>
                </p>
                <p className="text-xs opacity-90">
                  Pantau status berkas di tab Riwayat.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-[#FFDAD6] dark:bg-[#93000A]/40 text-[#410002] dark:text-[#FFDAD6] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* Core Applicant Fields */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
              01. DATA PEMOHON
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Nama Lengkap sesuai KTP *</label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">NIK (16 Digit) *</label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  value={nik}
                  onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                  placeholder="327901xxxxxxxxxx"
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  RT / RW {letterType === LetterType.DOMISILI ? '*' : ''}
                </label>
                <input
                  type="text"
                  list="rt-rw-presets"
                  required={letterType === LetterType.DOMISILI}
                  value={rtRw}
                  onChange={(e) => setRtRw(e.target.value)}
                  placeholder="RT 001 / RW 001"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
                <datalist id="rt-rw-presets">
                  {MEKARSARI_DIRECTORY.rtRwPresets.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">No. Telepon / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
            </div>
          </div>

          {/* Extended Identity */}
          {meta.requiresExtendedIdentity && (
            <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
              <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
                02. IDENTITAS LENGKAP SURAT
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Tempat / Tgl. Lahir *</label>
                  <input
                    type="text"
                    required
                    value={birthPlaceDate}
                    onChange={(e) => setBirthPlaceDate(e.target.value)}
                    placeholder="Banjar, 14 Mei 1990"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Jenis Kelamin *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  >
                    {MEKARSARI_DIRECTORY.genderOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Agama *</label>
                  <select
                    value={religion}
                    onChange={(e) => setReligion(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  >
                    {MEKARSARI_DIRECTORY.religionOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Status Perkawinan *</label>
                  <select
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  >
                    {MEKARSARI_DIRECTORY.maritalStatusOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Pekerjaan *</label>
                  <input
                    type="text"
                    required
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="Wiraswasta / Karyawan Swasta / Pelajar"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Alamat sesuai KTP *</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Tentara Pelajar No. 15"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Domisili Specific */}
          {letterType === LetterType.DOMISILI && (
            <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
              <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
                DETAIL DOMISILI SAAT INI
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Alamat Domisili Saat Ini *</label>
                  <input
                    type="text"
                    required
                    value={domicileAddress}
                    onChange={(e) => setDomicileAddress(e.target.value)}
                    placeholder="Alamat tinggal saat ini di Mekarsari"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Lingkungan *</label>
                  <input
                    type="text"
                    required
                    value={lingkungan}
                    onChange={(e) => setLingkungan(e.target.value)}
                    placeholder="Contoh: Mekarsari / Babakansari"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SKU Specific */}
          {letterType === LetterType.SKU && (
            <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
              <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
                INFORMASI USAHA (SKU)
              </h4>
              <div>
                <label className="block text-xs font-medium mb-1">Bidang / Jenis Usaha *</label>
                <input
                  type="text"
                  required
                  value={businessField}
                  onChange={(e) => setBusinessField(e.target.value)}
                  placeholder="Contoh: Warung Sembako / Kuliner Rumahan / Jasa Jahit"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                />
              </div>
            </div>
          )}

          {/* SKTM Student Specific */}
          {letterType === LetterType.SKTM && (
            <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
              <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
                DATA SISWA / ANAK (SKTM SEKOLAH)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Nama Siswa / Anak *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">NIK Siswa (16 Digit) *</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={studentNik}
                    onChange={(e) =>
                      setStudentNik(e.target.value.replace(/\D/g, '').slice(0, 16))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Tempat / Tgl. Lahir Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentBirthPlaceDate}
                    onChange={(e) => setStudentBirthPlaceDate(e.target.value)}
                    placeholder="Banjar, 10 Agustus 2012"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Jenis Kelamin Siswa *</label>
                  <select
                    value={studentGender}
                    onChange={(e) => setStudentGender(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  >
                    {MEKARSARI_DIRECTORY.genderOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Alamat Siswa *</label>
                  <input
                    type="text"
                    required
                    value={studentAddress}
                    onChange={(e) => setStudentAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Purpose & Notes */}
          <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
            <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
              KEPERLUAN & CATATAN
            </h4>
            <div>
              <label className="block text-xs font-medium mb-1">Keperluan Surat *</label>
              <input
                type="text"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Pengajuan Beasiswa Pendidikan / Pengajuan KUR Bank BRI"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Catatan Tambahan (Opsional)</label>
              <textarea
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informasi tambahan untuk petugas loket kelurahan..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] bg-[#F6F9F7] dark:bg-[#0E1512]"
              />
            </div>
          </div>

          {/* Photo Uploads */}
          <div className="space-y-4 pt-2 border-t border-[#DCE5DF] dark:border-[#2F3733]">
            <h4 className="text-xs font-semibold tracking-wide text-[#0D5C43] dark:text-[#7ED8B5]">
              LAMPIRAN FOTO DOKUMEN (DIKOMPRESI OTOMATIS)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PhotoUploadField
                label="Foto e-KTP Pemohon *"
                value={ktpPhoto}
                onSelect={(f) => handlePhotoUpload(f, setKtpPhoto)}
                onClear={() => setKtpPhoto('')}
              />
              <PhotoUploadField
                label="Foto Surat Pengantar RT/RW *"
                value={pengantarPhoto}
                onSelect={(f) => handlePhotoUpload(f, setPengantarPhoto)}
                onClear={() => setPengantarPhoto('')}
              />
              {letterType === LetterType.SKU && (
                <PhotoUploadField
                  label="Foto Tempat / Aktivitas Usaha *"
                  value={usahaPhoto}
                  onSelect={(f) => handlePhotoUpload(f, setUsahaPhoto)}
                  onClear={() => setUsahaPhoto('')}
                />
              )}
              <PhotoUploadField
                label="Dokumen Pendukung Lainnya (Opsional)"
                value={optionalPhoto}
                onSelect={(f) => handlePhotoUpload(f, setOptionalPhoto)}
                onClear={() => setOptionalPhoto('')}
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <FileCheck2 className="w-4 h-4" />
              {isSubmitting ? 'Mengirim Permohonan...' : 'Kirim Permohonan Surat'}
            </button>
          </div>
        </form>

        {/* Requirements Panel */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
            Persyaratan Dokumen
          </h3>
          <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">
            Estimasi penyelesaian: <strong className="text-[#151E1A] dark:text-[#E0E4E0]">{meta.estimatedDays}</strong>
          </p>
          <ul className="space-y-2.5 text-sm text-[#3F4944] dark:text-[#BFC9C2]">
            {meta.requirements.map((req, idx) => (
              <li key={req} className="flex items-start gap-2.5">
                <span className="font-mono-tabular text-xs font-semibold text-[#0D5C43] dark:text-[#7ED8B5] pt-0.5">
                  0{idx + 1}.
                </span>
                <span>{req}</span>
              </li>
            ))}
          </ul>
          <div className="pt-4 border-t border-[#DCE5DF] dark:border-[#2F3733] text-xs text-[#3F4944] dark:text-[#BFC9C2] space-y-1">
            <p className="font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
              Catatan Pelayanan Loket
            </p>
            <p>
              Foto yang diunggah otomatis dikompresi ke format JPEG ringan (&le; 180 KB) agar
              proses verifikasi petugas berjalan cepat.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PhotoUploadField({
  label,
  value,
  onSelect,
  onClear,
}: {
  label: string;
  value: string;
  onSelect: (file: File | undefined) => void;
  onClear: () => void;
}) {
  const previewSrc = toImageDataUrl(value);
  return (
    <div className="border border-[#DCE5DF] dark:border-[#2F3733] rounded-lg p-3 bg-[#F6F9F7] dark:bg-[#0E1512] space-y-2">
      <p className="text-xs font-medium text-[#151E1A] dark:text-[#E0E4E0]">{label}</p>
      {previewSrc ? (
        <div className="flex items-center gap-3">
          <img
            src={previewSrc}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded object-cover border border-[#DCE5DF] dark:border-[#2F3733]"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[#0B5D38] dark:text-[#7ED8B5]">
              Siap diunggah ({estimateBase64Kb(value)} KB)
            </p>
            <button
              type="button"
              onClick={onClear}
              className="text-xs text-[#BA1A1A] dark:text-[#FFB4AB] hover:underline mt-0.5"
            >
              Ganti foto
            </button>
          </div>
        </div>
      ) : (
        <label className="flex items-center justify-center gap-2 py-3 px-3 rounded-lg border border-dashed border-[#707973] dark:border-[#3F4944] cursor-pointer hover:border-[#0D5C43] dark:hover:border-[#7ED8B5] text-xs font-medium text-[#3F4944] dark:text-[#BFC9C2]">
          <Upload className="w-4 h-4" />
          Pilih Berkas Gambar
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onSelect(e.target.files?.[0])}
          />
        </label>
      )}
    </div>
  );
}
