import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_PORTAL_SETTINGS,
  LETTER_TYPE_META,
  LetterStatus,
  LetterType,
  MEKARSARI_DIRECTORY,
  OfficialSignerRole,
  ReportCategory,
  ReportStatus,
  ReportUrgency,
  type CitizenProfile,
  type CitizenReport,
  type LetterRequest,
  type PortalSettings,
  type VillageAnnouncement,
} from '../types/lantera';

function requireUserId(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Pengguna harus masuk dengan akun Google sebelum mengakses layanan LANTERA.');
  }
  return uid;
}

function generateTrackingCode(prefix: 'LTR' | 'ADU'): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${suffix}`;
}

export async function checkIsStaffUser(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean
): Promise<boolean> {
  if (
    email &&
    email.toLowerCase() === MEKARSARI_DIRECTORY.OFFICE_EMAIL.toLowerCase() &&
    emailVerified
  ) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export function subscribeCitizenProfile(
  userId: string,
  onData: (profile: CitizenProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `citizen_profiles/${userId}`;
  return onSnapshot(
    doc(db, 'citizen_profiles', userId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      onData({
        id: snapshot.id,
        userId: String(data.userId ?? userId),
        fullName: String(data.fullName ?? ''),
        nik: String(data.nik ?? ''),
        rtRw: String(data.rtRw ?? ''),
        address: String(data.address ?? ''),
        phone: String(data.phone ?? ''),
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeUserLetterRequests(
  userId: string,
  onData: (items: LetterRequest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'letter_requests';
  const q = query(
    collection(db, 'letter_requests'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LetterRequest[] = snapshot.docs.map((d) => mapLetterDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAllLetterRequests(
  onData: (items: LetterRequest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'letter_requests';
  const q = query(collection(db, 'letter_requests'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LetterRequest[] = snapshot.docs.map((d) => mapLetterDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeUserCitizenReports(
  userId: string,
  onData: (items: CitizenReport[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'citizen_reports';
  const q = query(
    collection(db, 'citizen_reports'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CitizenReport[] = snapshot.docs.map((d) => mapReportDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAllCitizenReports(
  onData: (items: CitizenReport[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'citizen_reports';
  const q = query(collection(db, 'citizen_reports'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CitizenReport[] = snapshot.docs.map((d) => mapReportDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

function mapLetterDoc(id: string, data: Record<string, unknown>): LetterRequest {
  return {
    id,
    userId: String(data.userId ?? ''),
    trackingCode: String(data.trackingCode ?? ''),
    letterType: (data.letterType as LetterType) ?? LetterType.DOMISILI,
    applicantName: String(data.applicantName ?? ''),
    nik: String(data.nik ?? ''),
    rtRw: String(data.rtRw ?? ''),
    phone: String(data.phone ?? ''),
    purpose: String(data.purpose ?? ''),
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    birthPlaceDate: typeof data.birthPlaceDate === 'string' ? data.birthPlaceDate : undefined,
    gender: typeof data.gender === 'string' ? data.gender : undefined,
    religion: typeof data.religion === 'string' ? data.religion : undefined,
    maritalStatus: typeof data.maritalStatus === 'string' ? data.maritalStatus : undefined,
    occupation: typeof data.occupation === 'string' ? data.occupation : undefined,
    address: typeof data.address === 'string' ? data.address : undefined,
    domicileAddress: typeof data.domicileAddress === 'string' ? data.domicileAddress : undefined,
    lingkungan: typeof data.lingkungan === 'string' ? data.lingkungan : undefined,
    studentName: typeof data.studentName === 'string' ? data.studentName : undefined,
    studentNik: typeof data.studentNik === 'string' ? data.studentNik : undefined,
    studentBirthPlaceDate:
      typeof data.studentBirthPlaceDate === 'string' ? data.studentBirthPlaceDate : undefined,
    studentGender: typeof data.studentGender === 'string' ? data.studentGender : undefined,
    studentAddress: typeof data.studentAddress === 'string' ? data.studentAddress : undefined,
    businessField: typeof data.businessField === 'string' ? data.businessField : undefined,
    letterNumber: typeof data.letterNumber === 'string' ? data.letterNumber : undefined,
    signerRole:
      data.signerRole === OfficialSignerRole.KASI_EKBANG
        ? OfficialSignerRole.KASI_EKBANG
        : data.signerRole === OfficialSignerRole.LURAH
          ? OfficialSignerRole.LURAH
          : undefined,
    ktpPhotoBase64: String(data.ktpPhotoBase64 ?? ''),
    pengantarPhotoBase64: String(data.pengantarPhotoBase64 ?? ''),
    usahaPhotoBase64:
      typeof data.usahaPhotoBase64 === 'string' ? data.usahaPhotoBase64 : undefined,
    optionalPhotoBase64:
      typeof data.optionalPhotoBase64 === 'string' ? data.optionalPhotoBase64 : undefined,
    status: (data.status as LetterStatus) ?? LetterStatus.DIAJUKAN,
    createdAt: (data.createdAt as LetterRequest['createdAt']) ?? null,
    updatedAt: (data.updatedAt as LetterRequest['updatedAt']) ?? null,
  };
}

function mapReportDoc(id: string, data: Record<string, unknown>): CitizenReport {
  return {
    id,
    userId: String(data.userId ?? ''),
    ticketCode: String(data.ticketCode ?? ''),
    category: (data.category as ReportCategory) ?? ReportCategory.INFRASTRUKTUR,
    title: String(data.title ?? ''),
    location: String(data.location ?? ''),
    description: String(data.description ?? ''),
    urgency: (data.urgency as ReportUrgency) ?? ReportUrgency.BIASA,
    status: (data.status as ReportStatus) ?? ReportStatus.TERKIRIM,
    adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : undefined,
    createdAt: (data.createdAt as CitizenReport['createdAt']) ?? null,
    updatedAt: (data.updatedAt as CitizenReport['updatedAt']) ?? null,
  };
}

export async function saveCitizenProfile(input: {
  fullName: string;
  nik: string;
  rtRw: string;
  address: string;
  phone: string;
  hasExistingProfile: boolean;
}): Promise<void> {
  const cleanName = input.fullName.trim();
  const cleanNik = input.nik.trim();
  const cleanRtRw = input.rtRw.trim();
  const cleanAddress = input.address.trim();
  const cleanPhone = input.phone.trim();

  if (cleanName.length < 2 || cleanName.length > 100) {
    throw new Error('Nama lengkap harus 2–100 karakter.');
  }
  if (cleanNik.length > 0 && !/^[0-9]{16}$/.test(cleanNik)) {
    throw new Error('NIK harus tepat 16 digit angka jika diisi.');
  }
  if (cleanRtRw.length > 30) throw new Error('RT/RW maksimal 30 karakter.');
  if (cleanAddress.length > 200) throw new Error('Alamat maksimal 200 karakter.');
  if (cleanPhone.length > 25) throw new Error('Nomor telepon maksimal 25 karakter.');

  const uid = requireUserId();
  const docRef = doc(db, 'citizen_profiles', uid);
  try {
    if (input.hasExistingProfile) {
      await updateDoc(docRef, {
        fullName: cleanName,
        nik: cleanNik,
        rtRw: cleanRtRw,
        address: cleanAddress,
        phone: cleanPhone,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        userId: uid,
        fullName: cleanName,
        nik: cleanNik,
        rtRw: cleanRtRw,
        address: cleanAddress,
        phone: cleanPhone,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.hasExistingProfile ? OperationType.UPDATE : OperationType.CREATE,
      docRef.path
    );
  }
}

export interface LetterFormInput {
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
  ktpPhotoBase64: string;
  pengantarPhotoBase64: string;
  usahaPhotoBase64?: string;
  optionalPhotoBase64?: string;
}

function validateLetterFields(input: Omit<LetterFormInput, 'ktpPhotoBase64' | 'pengantarPhotoBase64' | 'usahaPhotoBase64' | 'optionalPhotoBase64'>) {
  const cleanName = input.applicantName.trim();
  const cleanNik = input.nik.trim();
  const cleanRtRw = input.rtRw.trim();
  const cleanPhone = input.phone.trim();
  const cleanPurpose = input.purpose.trim();
  const cleanNotes = (input.notes ?? '').trim();

  if (cleanName.length < 2 || cleanName.length > 100) {
    throw new Error('Nama pemohon harus 2–100 karakter.');
  }
  if (!/^[0-9]{16}$/.test(cleanNik)) {
    throw new Error('NIK pemohon harus tepat 16 digit angka.');
  }
  if (cleanRtRw.length > 30) {
    throw new Error('RT/RW maksimal 30 karakter.');
  }
  if (cleanPhone.length < 6 || cleanPhone.length > 25) {
    throw new Error('Nomor telepon harus 6–25 karakter.');
  }
  if (cleanPurpose.length < 2 || cleanPurpose.length > 500) {
    throw new Error('Keperluan pengajuan surat harus 2–500 karakter.');
  }
  if (cleanNotes.length > 300) {
    throw new Error('Catatan tambahan maksimal 300 karakter.');
  }

  const meta = LETTER_TYPE_META[input.letterType];
  if (meta.requiresExtendedIdentity) {
    const birth = (input.birthPlaceDate ?? '').trim();
    const gender = (input.gender ?? '').trim();
    const religion = (input.religion ?? '').trim();
    const marital = (input.maritalStatus ?? '').trim();
    const occupation = (input.occupation ?? '').trim();
    const address = (input.address ?? '').trim();

    if (birth.length < 3 || birth.length > 80)
      throw new Error('Tempat/Tgl. Lahir wajib diisi (3–80 karakter).');
    if (gender.length < 3 || gender.length > 25) throw new Error('Jenis Kelamin wajib diisi.');
    if (religion.length < 3 || religion.length > 30) throw new Error('Agama wajib diisi.');
    if (marital.length < 3 || marital.length > 30)
      throw new Error('Status Perkawinan wajib diisi.');
    if (occupation.length < 2 || occupation.length > 80)
      throw new Error('Pekerjaan wajib diisi (2–80 karakter).');
    if (address.length < 5 || address.length > 200)
      throw new Error('Alamat wajib diisi (5–200 karakter).');
  }

  if (input.letterType === LetterType.SKU) {
    const biz = (input.businessField ?? '').trim();
    if (biz.length < 2 || biz.length > 150) {
      throw new Error('Bidang usaha wajib diisi (2–150 karakter).');
    }
  }

  if (input.letterType === LetterType.DOMISILI) {
    const dom = (input.domicileAddress ?? '').trim();
    const ling = (input.lingkungan ?? '').trim();
    if (dom.length < 5 || dom.length > 200)
      throw new Error('Alamat domisili wajib diisi (5–200 karakter).');
    if (ling.length < 2 || ling.length > 80)
      throw new Error('Lingkungan domisili wajib diisi.');
    if (cleanRtRw.length < 2 || cleanRtRw.length > 30)
      throw new Error('RT / RW domisili wajib diisi.');
  }

  if (input.letterType === LetterType.SKTM) {
    const sName = (input.studentName ?? '').trim();
    const sNik = (input.studentNik ?? '').trim();
    const sBirth = (input.studentBirthPlaceDate ?? '').trim();
    const sGender = (input.studentGender ?? '').trim();
    const sAddr = (input.studentAddress ?? '').trim();
    if (sName.length < 2 || sName.length > 100) throw new Error('Nama siswa/anak wajib diisi.');
    if (!/^[0-9]{16}$/.test(sNik)) throw new Error('NIK siswa/anak harus tepat 16 digit angka.');
    if (sBirth.length < 3 || sBirth.length > 80)
      throw new Error('Tempat/Tgl. Lahir siswa wajib diisi.');
    if (sGender.length < 3 || sGender.length > 25)
      throw new Error('Jenis kelamin siswa wajib diisi.');
    if (sAddr.length < 5 || sAddr.length > 200) throw new Error('Alamat siswa wajib diisi.');
  }
}

export async function submitLetterRequest(input: LetterFormInput): Promise<string> {
  validateLetterFields(input);

  if (input.ktpPhotoBase64.length < 100 || input.ktpPhotoBase64.length > 220000) {
    throw new Error('Foto e-KTP wajib dilampirkan dan berukuran maksimal ~200 KB.');
  }
  if (input.pengantarPhotoBase64.length < 100 || input.pengantarPhotoBase64.length > 220000) {
    throw new Error('Foto Pengantar RT/RW wajib dilampirkan dan berukuran maksimal ~200 KB.');
  }
  if (
    input.letterType === LetterType.SKU &&
    (!input.usahaPhotoBase64 ||
      input.usahaPhotoBase64.length < 100 ||
      input.usahaPhotoBase64.length > 220000)
  ) {
    throw new Error('Foto Tempat/Aktivitas Usaha wajib dilampirkan untuk SKU.');
  }
  if (input.optionalPhotoBase64 && input.optionalPhotoBase64.length > 220000) {
    throw new Error('Foto dokumen pendukung terlalu besar.');
  }

  const uid = requireUserId();
  const trackingCode = generateTrackingCode('LTR');
  const meta = LETTER_TYPE_META[input.letterType];

  const payload: Record<string, unknown> = {
    userId: uid,
    trackingCode,
    letterType: input.letterType,
    applicantName: input.applicantName.trim(),
    nik: input.nik.trim(),
    rtRw: input.rtRw.trim(),
    phone: input.phone.trim(),
    purpose: input.purpose.trim(),
    ktpPhotoBase64: input.ktpPhotoBase64,
    pengantarPhotoBase64: input.pengantarPhotoBase64,
    status: LetterStatus.DIAJUKAN,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.notes?.trim()) payload.notes = input.notes.trim();
  if (input.optionalPhotoBase64) payload.optionalPhotoBase64 = input.optionalPhotoBase64;

  if (meta.requiresExtendedIdentity) {
    payload.birthPlaceDate = input.birthPlaceDate!.trim();
    payload.gender = input.gender!.trim();
    payload.religion = input.religion!.trim();
    payload.maritalStatus = input.maritalStatus!.trim();
    payload.occupation = input.occupation!.trim();
    payload.address = input.address!.trim();
  }
  if (input.letterType === LetterType.SKU) {
    payload.businessField = input.businessField!.trim();
    payload.usahaPhotoBase64 = input.usahaPhotoBase64!;
  }
  if (input.letterType === LetterType.DOMISILI) {
    payload.domicileAddress = input.domicileAddress!.trim();
    payload.lingkungan = input.lingkungan!.trim();
  }
  if (input.letterType === LetterType.SKTM) {
    payload.studentName = input.studentName!.trim();
    payload.studentNik = input.studentNik!.trim();
    payload.studentBirthPlaceDate = input.studentBirthPlaceDate!.trim();
    payload.studentGender = input.studentGender!.trim();
    payload.studentAddress = input.studentAddress!.trim();
  }

  try {
    await addDoc(collection(db, 'letter_requests'), payload);
    return trackingCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'letter_requests');
  }
}

export async function updateLetterRecord(input: {
  requestId: string;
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
  isAdminEdit: boolean;
  letterNumber?: string;
  signerRole?: OfficialSignerRole;
  status?: LetterStatus;
}): Promise<void> {
  validateLetterFields(input);
  requireUserId();

  const meta = LETTER_TYPE_META[input.letterType];
  const updates: Record<string, unknown> = {
    applicantName: input.applicantName.trim(),
    nik: input.nik.trim(),
    rtRw: input.rtRw.trim(),
    phone: input.phone.trim(),
    purpose: input.purpose.trim(),
    notes: (input.notes ?? '').trim(),
    updatedAt: serverTimestamp(),
  };

  if (meta.requiresExtendedIdentity) {
    updates.birthPlaceDate = input.birthPlaceDate!.trim();
    updates.gender = input.gender!.trim();
    updates.religion = input.religion!.trim();
    updates.maritalStatus = input.maritalStatus!.trim();
    updates.occupation = input.occupation!.trim();
    updates.address = input.address!.trim();
  }
  if (input.letterType === LetterType.SKU) {
    updates.businessField = input.businessField!.trim();
  }
  if (input.letterType === LetterType.DOMISILI) {
    updates.domicileAddress = input.domicileAddress!.trim();
    updates.lingkungan = input.lingkungan!.trim();
  }
  if (input.letterType === LetterType.SKTM) {
    updates.studentName = input.studentName!.trim();
    updates.studentNik = input.studentNik!.trim();
    updates.studentBirthPlaceDate = input.studentBirthPlaceDate!.trim();
    updates.studentGender = input.studentGender!.trim();
    updates.studentAddress = input.studentAddress!.trim();
  }
  if (input.isAdminEdit) {
    if (input.letterNumber !== undefined) {
      updates.letterNumber = input.letterNumber.trim().slice(0, 60);
    }
    if (input.signerRole) {
      updates.signerRole = input.signerRole;
    }
    if (input.status) {
      updates.status = input.status;
    }
  }

  const path = `letter_requests/${input.requestId}`;
  try {
    await updateDoc(doc(db, 'letter_requests', input.requestId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function processLetterRequest(input: {
  requestId: string;
  newStatus: LetterStatus;
  notes?: string;
  letterNumber?: string;
  signerRole?: OfficialSignerRole;
}): Promise<void> {
  requireUserId();
  const path = `letter_requests/${input.requestId}`;
  const updates: Record<string, unknown> = {
    status: input.newStatus,
    notes: (input.notes ?? '').trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };
  if (input.letterNumber !== undefined) {
    updates.letterNumber = input.letterNumber.trim().slice(0, 60);
  }
  if (input.signerRole) {
    updates.signerRole = input.signerRole;
  }
  try {
    await updateDoc(doc(db, 'letter_requests', input.requestId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelLetterRequest(requestId: string, reason?: string): Promise<void> {
  requireUserId();
  const path = `letter_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'letter_requests', requestId), {
      status: LetterStatus.DIBATALKAN,
      notes: (reason ?? 'Dibatalkan oleh pemohon').trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLetterRequest(requestId: string): Promise<void> {
  requireUserId();
  const path = `letter_requests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'letter_requests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitCitizenReport(input: {
  category: ReportCategory;
  title: string;
  location: string;
  description: string;
  urgency: ReportUrgency;
}): Promise<string> {
  const cleanTitle = input.title.trim();
  const cleanLocation = input.location.trim();
  const cleanDescription = input.description.trim();

  if (cleanTitle.length < 4 || cleanTitle.length > 120) {
    throw new Error('Judul laporan harus 4–120 karakter.');
  }
  if (cleanLocation.length < 3 || cleanLocation.length > 150) {
    throw new Error('Lokasi kejadian minimal 3 karakter.');
  }
  if (cleanDescription.length < 10 || cleanDescription.length > 800) {
    throw new Error('Uraian laporan harus 10–800 karakter.');
  }

  const uid = requireUserId();
  const ticketCode = generateTrackingCode('ADU');

  try {
    await addDoc(collection(db, 'citizen_reports'), {
      userId: uid,
      ticketCode,
      category: input.category,
      title: cleanTitle,
      location: cleanLocation,
      description: cleanDescription,
      urgency: input.urgency,
      status: ReportStatus.TERKIRIM,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ticketCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'citizen_reports');
  }
}

export async function updateCitizenReportRecord(input: {
  reportId: string;
  category: ReportCategory;
  title: string;
  location: string;
  description: string;
  urgency: ReportUrgency;
  isAdminEdit: boolean;
  status?: ReportStatus;
  adminNotes?: string;
}): Promise<void> {
  const cleanTitle = input.title.trim();
  const cleanLocation = input.location.trim();
  const cleanDescription = input.description.trim();

  if (cleanTitle.length < 4 || cleanTitle.length > 120) {
    throw new Error('Judul laporan harus 4–120 karakter.');
  }
  if (cleanLocation.length < 3 || cleanLocation.length > 150) {
    throw new Error('Lokasi kejadian minimal 3 karakter.');
  }
  if (cleanDescription.length < 10 || cleanDescription.length > 800) {
    throw new Error('Deskripsi laporan harus 10–800 karakter.');
  }

  requireUserId();
  const updates: Record<string, unknown> = {
    category: input.category,
    title: cleanTitle,
    location: cleanLocation,
    description: cleanDescription,
    urgency: input.urgency,
    updatedAt: serverTimestamp(),
  };
  if (input.isAdminEdit) {
    if (input.status) updates.status = input.status;
    updates.adminNotes = (input.adminNotes ?? '').trim().slice(0, 300);
  }

  const path = `citizen_reports/${input.reportId}`;
  try {
    await updateDoc(doc(db, 'citizen_reports', input.reportId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function processCitizenReport(input: {
  reportId: string;
  newStatus: ReportStatus;
  adminNotes?: string;
}): Promise<void> {
  requireUserId();
  const path = `citizen_reports/${input.reportId}`;
  try {
    await updateDoc(doc(db, 'citizen_reports', input.reportId), {
      status: input.newStatus,
      adminNotes: (input.adminNotes ?? '').trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelCitizenReport(reportId: string): Promise<void> {
  requireUserId();
  const path = `citizen_reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'citizen_reports', reportId), {
      status: ReportStatus.DIBATALKAN,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCitizenReport(reportId: string): Promise<void> {
  requireUserId();
  const path = `citizen_reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'citizen_reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePortalSettings(
  onData: (settings: PortalSettings) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'portal_settings/main';
  return onSnapshot(
    doc(db, 'portal_settings', 'main'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_PORTAL_SETTINGS);
        return;
      }
      const d = snapshot.data();
      onData({
        officeAddress: String(d.officeAddress ?? DEFAULT_PORTAL_SETTINGS.officeAddress),
        officePhone: String(d.officePhone ?? DEFAULT_PORTAL_SETTINGS.officePhone),
        officeHours: String(d.officeHours ?? DEFAULT_PORTAL_SETTINGS.officeHours),
        motto: String(d.motto ?? DEFAULT_PORTAL_SETTINGS.motto),
        lurahName: String(d.lurahName ?? DEFAULT_PORTAL_SETTINGS.lurahName),
        lurahNip: String(d.lurahNip ?? DEFAULT_PORTAL_SETTINGS.lurahNip),
        kasiName: String(d.kasiName ?? DEFAULT_PORTAL_SETTINGS.kasiName),
        kasiNip: String(d.kasiNip ?? DEFAULT_PORTAL_SETTINGS.kasiNip),
        updatedAt: d.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function savePortalSettings(input: PortalSettings): Promise<void> {
  requireUserId();
  const payload = {
    officeAddress: input.officeAddress.trim().slice(0, 200),
    officePhone: input.officePhone.trim().slice(0, 40),
    officeHours: input.officeHours.trim().slice(0, 100),
    motto: input.motto.trim().slice(0, 200),
    lurahName: input.lurahName.trim().slice(0, 100),
    lurahNip: input.lurahNip.trim().slice(0, 40),
    kasiName: input.kasiName.trim().slice(0, 100),
    kasiNip: input.kasiNip.trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (
    payload.officeAddress.length < 5 ||
    payload.officePhone.length < 5 ||
    payload.officeHours.length < 5 ||
    payload.motto.length < 5 ||
    payload.lurahName.length < 3 ||
    payload.lurahNip.length < 5 ||
    payload.kasiName.length < 3 ||
    payload.kasiNip.length < 5
  ) {
    throw new Error('Semua kolom pengaturan kantor dan pejabat wajib diisi dengan benar.');
  }
  const docRef = doc(db, 'portal_settings', 'main');
  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docRef.path);
  }
}

export function subscribeAnnouncements(
  isAdmin: boolean,
  onData: (items: VillageAnnouncement[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'announcements';
  const q = isAdmin
    ? query(collection(db, 'announcements'), limit(20))
    : query(
        collection(db, 'announcements'),
        where('isActive', '==', true),
        limit(20)
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VillageAnnouncement[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          tag: String(data.tag ?? 'Info'),
          title: String(data.title ?? ''),
          dateLabel: String(data.dateLabel ?? ''),
          summary: String(data.summary ?? ''),
          fullContent: String(data.fullContent ?? ''),
          location: String(data.location ?? ''),
          isActive: data.isActive !== false,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort(
        (a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function saveAnnouncement(input: {
  id?: string;
  tag: string;
  title: string;
  dateLabel: string;
  summary: string;
  fullContent: string;
  location: string;
  isActive: boolean;
}): Promise<void> {
  requireUserId();
  const cleanTag = input.tag.trim().slice(0, 40);
  const cleanTitle = input.title.trim().slice(0, 140);
  const cleanDate = input.dateLabel.trim().slice(0, 80);
  const cleanSummary = input.summary.trim().slice(0, 300);
  const cleanFull = input.fullContent.trim().slice(0, 1500);
  const cleanLocation = input.location.trim().slice(0, 140);

  if (cleanTag.length < 2 || cleanTitle.length < 4 || cleanDate.length < 3) {
    throw new Error('Kategori, judul, dan jadwal pengumuman wajib diisi.');
  }
  if (cleanSummary.length < 5 || cleanFull.length < 10 || cleanLocation.length < 3) {
    throw new Error('Ringkasan, isi lengkap, dan lokasi wajib diisi.');
  }

  try {
    if (input.id) {
      await updateDoc(doc(db, 'announcements', input.id), {
        tag: cleanTag,
        title: cleanTitle,
        dateLabel: cleanDate,
        summary: cleanSummary,
        fullContent: cleanFull,
        location: cleanLocation,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(collection(db, 'announcements'), {
        tag: cleanTag,
        title: cleanTitle,
        dateLabel: cleanDate,
        summary: cleanSummary,
        fullContent: cleanFull,
        location: cleanLocation,
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.id ? OperationType.UPDATE : OperationType.CREATE,
      input.id ? `announcements/${input.id}` : 'announcements'
    );
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  requireUserId();
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultAnnouncements(): Promise<void> {
  requireUserId();
  for (const item of MEKARSARI_DIRECTORY.announcements) {
    await saveAnnouncement({
      tag: item.tag,
      title: item.title,
      dateLabel: item.dateLabel,
      summary: item.summary,
      fullContent: item.fullContent,
      location: item.location,
      isActive: true,
    });
  }
}

