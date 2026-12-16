# LANTERA Mekarsari — Portal Web Pelayanan Terpadu

Aplikasi web resmi **LANTERA (Layanan Terpadu Kelurahan Mekarsari, Kota Banjar)** berbasis React, Vite, Tailwind CSS, dan Firebase (Auth & Firestore). Aplikasi dibangun sebagai *Static Single-Page Application* (`dist/`) sehingga dapat dijalankan di **hosting gratis tanpa biaya server bulanan**.

## Pilihan Web Hosting Gratis & Nama Domain

1. **Firebase Hosting (Direkomendasikan — 1 Dasbor dengan Database & Login)**
   - File `firebase.json` dan `.firebaserc` sudah tersedia.
   - Jalankan di terminal:
     ```bash
     npm install
     npm run build
     npx firebase-tools login
     npx firebase-tools deploy --only hosting
     ```
   - Domain gratis bawaan: `https://orbital-cumulus-j5zxv.web.app`
   - Anda juga bisa membuat **site tambahan gratis** dengan nama cantik di Firebase Hosting, misalnya `https://lantera-mekarsari.web.app`, atau menautkan domain resmi kelurahan seperti `lantera.kelurahanmekarsari.banjarkota.go.id` melalui menu **Hosting → Add custom domain**.
   - **Penting:** Setelah deploy, tambahkan domain hosting ke **Firebase Console → Authentication → Settings → Authorized domains** agar Login Google berfungsi di domain baru.

2. **Cloudflare Pages / Vercel / Netlify (Gratis + Auto-Deploy dari GitHub)**
   - Hubungkan repositori GitHub ini ke Cloudflare Pages, Vercel, atau Netlify.
   - Install command: `npm install --legacy-peer-deps` (sudah otomatis lewat `.npmrc` dan `vercel.json` — pastikan di pengaturan proyek Vercel bagian *Install Command* tidak dikosongkan / tidak dimatikan).
   - Build command: `npm run build`
   - Output directory: `dist`
   - Anda bisa memilih subdomain gratis yang mudah diingat warga, misalnya `https://lantera-mekarsari.pages.dev` atau `https://lantera-mekarsari.vercel.app`.
   - File konfigurasi routing (`vercel.json` & `public/_redirects`) sudah disiapkan.

## Cara Agar Mudah Ditemukan di Mesin Pencarian Google

Aplikasi ini sudah dilengkapi metadata SEO (`<title>`, `<meta description>`, `robots.txt`, OpenGraph, dan data terstruktur Schema.org `GovernmentOrganization`). Agar muncul di pencarian Google saat warga mencari **"LANTERA Mekarsari"** atau **"Pelayanan Kelurahan Mekarsari Banjar"**:

1. **Terbitkan ke Domain Tetap (Bukan Link Preview Sementara):** Deploy terlebih dahulu ke Firebase Hosting (`*.web.app`), Cloudflare Pages (`*.pages.dev`), Vercel (`*.vercel.app`), atau hubungkan ke subdomain `.go.id` Kelurahan.
2. **Daftarkan ke Google Search Console (Gratis):**
   - Buka [search.google.com/search-console](https://search.google.com/search-console) dengan akun Google Kelurahan (`kelurahan.mekarsari2007@gmail.com`).
   - Tambahkan URL domain publik Anda, lalu verifikasi kepemilikan (paling cepat lewat *Google Analytics* / *HTML tag* / *DNS*).
   - Buka menu **Inspeksi URL**, masukkan alamat web Anda, lalu klik **Minta Pengindeksan (Request Indexing)**.
3. **Cantumkan Tautan di Kanal Resmi Kelurahan:**
   - Pasang alamat portal di **Google Maps / Google Business Profile** ("Kantor Kelurahan Mekarsari Kota Banjar" → kolom Situs Web).
   - Bagikan di bio Instagram, status WhatsApp perangkat/RT/RW, dan website resmi `www.kelurahanmekarsari.banjarkota.go.id` agar Google segera mengenali dan menempatkannya di peringkat atas.

## Cara Maintenance Mudah (Tanpa Ubah Kode)

Petugas kelurahan (`kelurahan.mekarsari2007@gmail.com`) dapat melakukan pemeliharaan langsung dari menu **Loket Petugas → Kelola & Maintenance**:
- **Pengumuman & Agenda:** Tambah, ubah, sembunyikan, atau hapus pengumuman warga secara real-time.
- **Informasi Kantor & Penanda Tangan PDF:** Ubah jam layanan, nomor telepon, motto, serta nama/NIP Lurah & Kasi Ekbang yang otomatis tercetak pada PDF surat resmi.
- **Piutang PBB 2026:** Tambah/edit/hapus data objek pajak atau ekspor ke berkas `.tsv`.
- **Cadangan Data (Backup):** Unduh seluruh arsip Surat, Pengaduan, dan Pengumuman dalam format `.json` kapan saja dengan 1 klik.
