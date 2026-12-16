# SINERGI GARAGE
Aplikasi booking servis, custom, dan powder coating motor/mobil untuk proyek akhir DG234507. React + Vite, Express + Node.js, SQLite bawaan Node.js. CSS biasa, Fetch API, empat tabel berelasi.

## 1. Menjalankan website di Windows (VS Code)
1. Ekstrak ZIP ke folder, misalnya `D:\Sinergi-Garage`.
2. Instal Node.js versi 22.13 atau lebih baru (disarankan Node.js 24 LTS) jika belum terpasang. Buka terminal dan cek `node -v` serta `npm -v`.
3. Buka **folder Sinergi-Garage yang berisi package.json** melalui File > Open Folder pada VS Code.
4. Pada terminal pertama, jalankan perintah berikut satu per satu:
   ```sh
   npm run install:all
   npm run backend
   ```
   Instalasi paket memerlukan internet. Backend menggunakan port 3000. Jangan tutup terminal ini.
5. Buka terminal kedua (klik + pada panel Terminal). Dari folder Sinergi-Garage, jalankan:
   ```sh
   npm run frontend
   ```
6. Buka http://127.0.0.1:5173 di browser. Untuk berhenti, tekan Ctrl+C pada masing-masing terminal.

Alternatif: di folder `backend` jalankan `npm install` dan `npm start`; di folder `frontend` jalankan `npm install` dan `npm run dev`.
Jika PowerShell menolak npm karena execution policy, pilih terminal Command Prompt atau gunakan `npm.cmd` untuk menggantikan `npm` pada perintah di atas. Jika muncul ENOENT package.json, periksa kembali folder aktif. Jika port 3000 atau 5173 sudah dipakai, hentikan proses sebelumnya.

## 2. Akun demo
Login menggunakan halaman yang sama untuk kedua role.
- Admin: `admin@sinergi.test` / `AdminDemo123!` (akun khusus demo lokal).
- Pelanggan: klik Daftar, buat akun sendiri, kemudian login.

Tidak ada data pelanggan atau booking fiktif yang disisipkan otomatis. SQLite membuat `backend/bengkel.db` saat backend pertama berjalan, mengisi 8 layanan dari informasi UMKM dan satu admin. Data tersimpan setelah restart. Sesi login berakhir saat backend restart; pengguna cukup login kembali. Jangan unggah berkas database yang berisi data pelanggan ke GitHub. Untuk demo ulang dari nol, hentikan backend, lalu hapus `backend/bengkel.db` **hanya jika data tersebut boleh hilang**. File database tidak disertakan dalam ZIP karena database awal dibentuk dari kode.

## 3. Fitur
- Landing page dengan katalog aktif, informasi operasional, Google Maps, WhatsApp, dan Instagram. Lokasi ditulis Banyuwangi; tautan Maps menggunakan pencarian nama bengkel. Nomor WhatsApp dan tautan lokasi mengikuti informasi yang diperoleh dalam diskusi; periksa kembali sebelum penggunaan publik.
- Pelanggan dapat memilih motor atau mobil, memilih beberapa layanan, mendapatkan estimasi otomatis, memilih tanggal dan jam, serta memantau booking.
- Admin dapat mengonfirmasi, mengubah status dan estimasi durasi, mengelola booking dan layanan, mencatat booking manual, serta melihat akun dan kontak walk-in.
- Auto-refresh daftar booking/status setiap 10 detik. Tidak melakukan reload halaman dan tidak menggunakan WebSocket. Pengambilan katalog saat halaman dibuka.
- Jam operasional Senin–Sabtu 08.00–16.30 WIB; dropdown 08.00–16.00 tiap 30 menit. Pilihan yang telah lewat nonaktif; hari Minggu ditolak. Jam dropdown adalah jam kedatangan, bukan slot pengerjaan. Tidak ada kuota otomatis. Konfirmasi admin menentukan ketersediaan bengkel.
- Pembatalan/edit booking pelanggan: status menunggu sebelum jadwal; status dikonfirmasi minimal 3 jam sebelum jadwal. Edit oleh pelanggan mengembalikan status ke Menunggu Konfirmasi. Admin dapat mengonfirmasi atau membatalkan sebelum pengerjaan. Status mengikuti urutan Menunggu Konfirmasi → Dikonfirmasi → Dalam Pengerjaan → Selesai, atau Dibatalkan sebelum pengerjaan.
- Booking manual menerima jadwal kedatangan mendatang dan dapat dikaitkan dengan akun yang sudah ada atau dicatat tanpa akun (walk-in). Tidak ada pencatatan waktu lampau. Untuk pelanggan walk-in yang datang sekarang, pilih jam kedatangan berikutnya. Data walk-in berasal dari booking yang tersimpan, bukan akun baru.
- Admin boleh menghapus booking menunggu, selesai, atau dibatalkan dengan konfirmasi. Penghapusan permanen menghilangkan riwayat tersebut; utamakan pembatalan jika ingin mempertahankan catatan. Booking terkonfirmasi dan sedang dikerjakan tidak dapat dihapus.
- Admin dapat menambah/edit layanan, menghapus layanan tanpa referensi booking, atau menonaktifkan layanan yang masih terkait dengan riwayat. Harga, nama, dan durasi pada detail booking merupakan snapshot sehingga perubahan katalog tidak mengubah booking sebelumnya.
- Estimasi admin opsional, dalam menit; apabila kosong, tampilkan total durasi katalog saat booking. Durasi bukan waktu selesai yang dijamin. Pembayaran langsung di bengkel.

## 4. Struktur kode
```
Sinergi-Garage/
  package.json           # Perintah instalasi, start, build, test dari root
  frontend/
    public/logo.webp     # Logo asli; CSS mix-blend-mode menyatu dengan background
    index.html
    vite.config.js       # Proxy /api ke port 3000
    package.json
    src/
      main.jsx          # Titik masuk React
      App.jsx           # Navigasi dan pengalihan berdasarkan role
      LandingPage.jsx   # Informasi bengkel, katalog publik, kontak
      Auth.jsx          # Login dan registrasi
      CustomerDashboard.jsx # Beranda, riwayat, tracking pelanggan
      BookingForm.jsx   # Form booking baru/edit, perhitungan, validasi jam
      AdminDashboard.jsx # Dashboard, data pelanggan, pengelolaan booking
      ManageServices.jsx # CRUD layanan
      api.js            # fetch, format Rupiah, tanggal, status dan jam
      index.css         # Seluruh desain responsif monokrom
  backend/
    package.json
    database.mjs        # DatabaseSync, schema, seed, hashing
    rules.mjs           # Aturan jadwal WIB dan pembatalan
    server.mjs          # Express, endpoint, autentikasi, otorisasi, CRUD
    database.test.mjs   # Pengujian otomatis SQLite dan aturan dasar
    bengkel.db          # Dibuat otomatis saat server berjalan
  docs/ERD.md
  docs/TESTING.md
  .gitignore
```

## 5. API (semua path memakai awalan /api)
| Method | Path | Hak akses |
|---|---|---|
| POST | /register, /login | Publik |
| POST | /logout | Pengguna |
| GET | /me | Pengguna |
| GET | /layanan | Publik, layanan aktif |
| GET | /admin/layanan | Admin, seluruh layanan |
| POST | /layanan | Admin |
| PUT, DELETE | /layanan/:id | Admin |
| GET, POST | /booking | Pengguna (pelanggan hanya miliknya) |
| PUT | /booking/:id | Pemilik atau admin, berdasarkan aksi edit/cancel/status |
| DELETE | /booking/:id | Admin |
| GET | /pelanggan | Admin |

## 6. Pengujian
Jalankan `npm test` dari root untuk pengujian otomatis (tidak memerlukan paket npm tambahan). Lihat `docs/TESTING.md` untuk skenario demo browser. Pada saat paket ini dibuat, pengujian SQLite dan aturan dasar serta pemeriksaan sintaks JS/JSX berhasil. Instalasi dependensi dan pengujian integrasi browser belum dapat dilakukan karena lingkungan pembuatan tidak dapat mengakses registry npm. Jangan menganggap aplikasi sudah teruji penuh sebelum menjalankan skenario di laptop.

## 7. Batasan dan keamanan
Proyek ini prototipe lokal untuk perkuliahan, bukan sistem produksi. Password memakai scrypt dan salt; cookie sesi HttpOnly/SameSite, hak akses diverifikasi backend. Session disimpan di memori server. Untuk deployment publik perlu HTTPS, cookie Secure, secret akun admin yang kuat, rate limiting, backup, kebijakan privasi, dan pengujian keamanan. Teko/Inter dimuat dari Google Fonts bila tersedia; tanpa koneksi, font fallback tetap berfungsi. Tidak menggunakan foto stok, gambar generatif, atau logo modifikasi. Logo asli menyatu dengan latar gelap melalui CSS. Kebijakan pembatalan, interval refresh, dan kedatangan terakhir merupakan rancangan proyek yang perlu dikonfirmasi kepada pemilik bengkel.
