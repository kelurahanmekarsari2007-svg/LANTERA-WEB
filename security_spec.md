# Security Specification — LANTERA Kelurahan Mekarsari

## 1. Data Invariants
1. **CitizenProfile (`/citizen_profiles/{userId}`)**:
   - Document ID `{userId}` must equal `request.auth.uid` and `userId` field must match `request.auth.uid`.
   - `fullName` is required (2–100 chars); optional `nik` must match `^[0-9]{16}$` or empty; `createdAt` and `updatedAt` must equal server `request.time` on create, and `createdAt`/`userId` are immutable on update.
2. **LetterRequest (`/letter_requests/{requestId}`)**:
   - Creator must be authenticated with verified email and set `userId == request.auth.uid` and initial `status == 'DIAJUKAN'`.
   - Required attachment photos (`ktpPhotoBase64`, `pengantarPhotoBase64`, and `usahaPhotoBase64` for `SKU`) are strictly bounded (`100..220000` bytes).
   - Type-specific fields are strictly validated (`DOMISILI` requires `domicileAddress`, `lingkungan`, `rtRw`; `SKTM` requires `studentName`, `studentNik`, `studentBirthPlaceDate`, `studentGender`, `studentAddress`; `SKU` requires `businessField` & `usahaPhotoBase64`; extended identity types require `birthPlaceDate`, `gender`, `religion`, `maritalStatus`, `occupation`, `address`).
   - Citizens can only edit/cancel while `status == 'DIAJUKAN'`; only verified admins (`isAdmin()`) can transition to `DIPROSES` / `SELESAI`, set `letterNumber`, `signerRole`, or modify records after submission.
3. **CitizenReport (`/citizen_reports/{reportId}`)**:
   - Creator must set `userId == request.auth.uid` and initial `status == 'TERKIRIM'`.
   - Citizens can only edit/cancel while `status == 'TERKIRIM'`; only verified admins (`isAdmin()`) can set `DITINDAKLANJUTI` / `SELESAI` and `adminNotes`.
4. **Admins (`/admins/{adminId}`)**:
   - Read-only `get` by `request.auth.uid == adminId`; `list` and `write` are denied (`false`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create** on `/letter_requests/req_1`: `request.auth == null`.
2. **Identity Spoofing** on `/citizen_profiles/victim_uid`: `auth.uid == 'attacker'` writing to `/citizen_profiles/victim_uid`.
3. **Self-Assigned Admin Escalation** on `/admins/attacker_uid`: `create` `{ role: 'admin' }`.
4. **Shadow Field Injection** on `/letter_requests/req_2`: valid payload + extra `{ isApproved: true }`.
5. **Status Skipping on Create** on `/letter_requests/req_3`: `status: 'SELESAI'` at creation time.
6. **Privilege Escalation on Update** on `/letter_requests/req_4`: citizen owner trying to update `status: 'SELESAI'` or `letterNumber: 'B/001'`.
7. **Terminal State Tampering** on `/letter_requests/req_5`: citizen trying to edit `purpose` after admin set `status: 'DIPROSES'` or `'SELESAI'`.
8. **Email Spoofing Admin Bypass**: token has `email: 'kelurahan.mekarsari2007@gmail.com'` with `email_verified: false`.
9. **PII Blanket List** on `/citizen_profiles`: `list` query by any user.
10. **Cross-Tenant List/Get** on `/letter_requests` or `/citizen_reports`: non-admin reading another user's `userId` document.
11. **Resource Poisoning** on `/letter_requests/req_6`: 1MB string in `purpose` or `ktpPhotoBase64`, or invalid `nik: '123'`, or >128 char document ID.
12. **Timestamp Tampering** on `/citizen_reports/rep_1`: client supplying `createdAt` different from `request.time`, or changing `createdAt` / `ticketCode` on update.
