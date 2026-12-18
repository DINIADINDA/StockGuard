# Hashbound Stock Keeper

Bangun aplikasi web modern bernama **StokGuard: Inventaris Anti-Manipulasi** menggunakan React, Tailwind CSS, dan Lucide Icons.
**Aturan penyimpanan data:** Jangan gunakan Supabase, Firebase, atau backend eksternal apa pun. Seluruh state, data dummy awal, pengajuan, blok ledger, dan preferensi tema harus disimpan serta disinkronkan otomatis menggunakan **React state** dan **`localStorage`**. Phantom Wallet terhubung di browser dan menandatangani payload; data inventaris tetap lokal.

### 1. Tujuan & Konsep Utama
Aplikasi ini mencegah stok hilang atau pencatatan palsu di gudang. Setiap pengajuan perubahan stok dari Karyawan harus melalui persetujuan Admin. Setiap persetujuan akan mencatat blok baru pada **Blockchain Ledger** secara berantai (`hash` dan `previousHash`) lengkap dengan tanda tangan kriptografi asli dari Phantom Wallet.

### 2. Target Pengguna (Role) & Navigasi
- **Admin (Manajer Gudang):** Memantau ringkasan statistik stok, melihat grafik pergerakan stok, menyetujui/menolak pengajuan stok masuk/keluar, melihat panel **AI Anomaly Detection (Groq AI)**, dan memeriksa tabel **Blockchain Ledger**.
- **Karyawan (Staf Gudang):** Melihat stok barang saat ini, mengisi form pengajuan barang masuk/keluar, dan memantau riwayat pengajuan miliknya.
- **Auditor / Publik:** Mencari dan memverifikasi keaslian catatan transaksi stok menggunakan kode `hash` transaksi.
- **Role Demo & Log Out:** Sediakan tombol **Log Out** di header/sidebar agar pengguna bisa kembali ke Landing Page atau berpindah role kapan saja, serta indikasi role aktif dan status koneksi wallet.

### 3. Struktur Halaman
1. **Landing Page**
   - Penjelasan singkat nilai utama **StokGuard** (anti-manipulasi, persetujuan berjenjang, jejak hash berantai).
   - Alur singkat cara kerja pencatatan berantai (3–4 langkah visual yang jelas).
   - Tombol akses cepat untuk mencoba demo berdasarkan role: **Masuk sebagai Admin**, **Masuk sebagai Karyawan**, atau **Buka Verifikasi Publik**.
2. **Dashboard Admin** (dengan navigasi sidebar responsif di desktop & drawer/menu di mobile)
   - **Stat Card:** Total SKU/Jenis Barang, Total Unit Stok, Pengajuan Pending, dan Total Blok Terverifikasi di Ledger.
   - **Grafik Pergerakan Stok:** Grafik sederhana yang responsif menggunakan library charting (seperti Recharts) untuk menampilkan barang masuk/keluar atau distribusi stok per kategori.
   - **Antrean Persetujuan (Pending Requests):** Daftar pengajuan dari Karyawan dengan detail barang, tipe (Masuk/Keluar), jumlah, pengaju, waktu, dan tombol **Approve** serta **Reject** (tolak pengajuan dengan alasan opsional).
   - **Panel AI Anomaly Detection (Groq AI):** Menampilkan deteksi pola janggal (contoh: *"Peringatan: Pengajuan pengurangan stok Elektronik sebanyak 45 unit di luar jam operasional gudang"*) dan ringkasan laporan inventaris mingguan otomatis. Sertakan tombol **"Analisis Ulang dengan Groq AI"** yang men-generate ulang narasi ringkasan dan temuan berdasarkan data terbaru di state.
   - **Tabel Blockchain Ledger:** Menampilkan urutan blok terbaru di paling atas dengan kolom Block #, Timestamp, Barang & Perubahan Qty, Actor/Signer, Wallet Address, Signature asli, Hash SHA-256, dan Previous Hash.
3. **Dashboard Karyawan** (dengan navigasi sidebar responsif)
   - Daftar stok barang gudang saat ini (dengan indikator stok rendah/aman).
   - Form pengajuan barang masuk/keluar (pilih barang, tipe Masuk/Keluar, jumlah, catatan). Validasi agar stok keluar tidak melebihi stok tersedia.
   - Riwayat status pengajuan milik karyawan tersebut (`Pending`, `Approved`, `Rejected`) beserta kode hash jika sudah disetujui.
4. **Halaman Audit / Verifikasi Publik**
   - Kolom pencarian input kode `hash` transaksi (serta tombol contoh cepat untuk menguji hash valid dari ledger atau mencoba hash palsu/tidak dikenal).
   - Hasil verifikasi menampilkan badge **Valid** (lengkap dengan detail barang, perubahan jumlah, pelaku, waktu pengajuan & persetujuan, wallet address, signature asli, hash, dan tautan/info previous hash) atau **Tidak Valid / Tidak Ditemukan** jika kode tidak cocok.

### 4. Logika Interaktif Wajib
- **Koneksi & Tanda Tangan Phantom Wallet:**
  - Tombol **"Connect Phantom Wallet"** mengambil public key asli dari ekstensi Phantom. Jika ekstensi tidak ada, arahkan pengguna ke halaman instalasi.
  - Karyawan dan Admin **wajib** menghubungkan Phantom sebelum menandatangani payload aksi.
- **Alur Persetujuan & Hash Berantai Dinamis:**
  - Saat Karyawan klik **Sign & Submit**, item masuk ke daftar `Pending` di Dashboard Admin.
  - Saat Admin klik **Approve**:
    1. Jumlah stok barang otomatis bertambah (jika Masuk) atau berkurang (jika Keluar).
    2. Status pengajuan berubah menjadi `Approved`.
    3. Sistem otomatis membuat blok baru dengan hash SHA-256, signature asli Phantom, dan `previousHash` yang merujuk tepat ke `hash` dari blok sebelumnya.
    4. Blok baru muncul di **baris paling atas** tabel Blockchain Ledger dan tersimpan ke `localStorage`.

### 5. Desain, UI & Keamanan
- **Tema & Tampilan:** Modern, bersih, dan profesional bertema teknologi keamanan logistik/blockchain. Sediakan tombol pengalih **Light Mode / Dark Mode** yang tersimpan di `localStorage`.
- **Data Demo Awal:** Isi dengan data demo masuk akal (misalnya barang gudang seperti *Scanner Barcode Handheld*, *Pallet Plastik Industri*, *Sensor Suhu IoT*, *Karton Kemasan Tebal*) dan **3–4 blok transaksi awal** yang sudah saling terhubung `previousHash`-nya di Ledger. Blok demo lama tidak memiliki signature wallet asli.
- **Keamanan:** Jangan pernah meminta *private key* atau *seed phrase*. Phantom menandatangani pesan melalui `signMessage`; aplikasi tidak mengirim transaksi on-chain.
- **Reset Data Demo (Opsional di Pengaturan/Header):** Sediakan tombol *Reset Demo Data* agar mudah mengembalikan data dummy awal kapan saja saat pengujian.

menggunakan react dan typescript dan Tambahkan Tombol Connect Wallet menggunakan Phantom Wallet supaya saat verifikasi langsung terhubung dengan wallet dalam mode Dev Net dan tambahkan chatbot untuk projek ku RAG pakai groq @secret:GROQ_API_KEY

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1547a887-b842-40ea-826b-5d1e33d6ddf9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Phantom Wallet

Salin [`src/.env.example`](src/.env.example) ke `.env` di root proyek untuk mengubah jaringan/RPC atau mengunci alamat wallet role:

```env
VITE_SOLANA_NETWORK=devnet
VITE_SOLANA_RPC_URL=https://api.devnet.solana.com
VITE_ADMIN_WALLET=
VITE_KARYAWAN_WALLET=
```

Default aplikasi adalah Solana Devnet. RPC URL disediakan sebagai konfigurasi jaringan; penandatanganan pesan dilakukan oleh Phantom di browser dan tidak mengirim transaksi ke jaringan. `VITE_ADMIN_WALLET` dan `VITE_KARYAWAN_WALLET` bersifat opsional; jika diisi, nilainya mengungguli fallback alamat role di Pengaturan Wallet Demo halaman Admin. Tanpa env tersebut, alamat fallback disimpan di localStorage browser. Alamat Admin dan Karyawan wajib berbeda, aksi ditandatangani hanya oleh akun yang diizinkan, dan ledger menyimpan kedua role, wallet, serta signature. Karena validasi role berjalan di browser tanpa backend, allowlist localStorage adalah pembatas alur aplikasi, bukan otorisasi server.
