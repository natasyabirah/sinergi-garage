# Skenario pengujian manual / demo dosen

Jalankan backend dan frontend. Gunakan data uji, bukan informasi pribadi asli. Gunakan tanggal Senin–Sabtu di masa depan agar dapat menjalankan seluruh alur.

| No | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Buka landing page | Delapan layanan aktif, harga, durasi, logo dan kontak tampil |
| 2 | Daftar akun pelanggan | Akun tersimpan; login berhasil, role customer |
| 3 | Daftar email yang sama | Backend menolak (409) |
| 4 | Login password salah | Backend menolak (401) |
| 5 | Pilih mobil, oli + tune up | Rp1.000.000 dan 135 menit |
| 6 | Pilih motor | Layanan khusus mobil tidak muncul |
| 7 | Pilih hari Minggu / jam lewat | Tidak dapat mengajukan; opsi jam lewat nonaktif |
| 8 | Booking valid | Status menunggu; kode SG muncul pada Booking Saya |
| 9 | Login admin pada browser/incognito terpisah | Booking pelanggan terlihat; tidak tercampur sesi |
| 10 | Admin konfirmasi dan isi estimasi 180 menit | Pelanggan melihat perubahan dalam sekitar 10 detik saat halaman terbuka |
| 11 | Pelanggan edit jadwal >= 3 jam sebelum kedatangan | Status kembali menunggu |
| 12 | Pelanggan membatalkan booking terkonfirmasi kurang dari 3 jam | Tidak boleh; hubungi admin |
| 13 | Admin mengubah status menjadi Dikerjakan lalu Selesai | Riwayat pelanggan memperlihatkan status terbaru |
| 14 | Admin tambah layanan baru, ubah harga, hapus | CRUD katalog bekerja; layanan aktif muncul ketika katalog dibuka kembali |
| 15 | Admin mencoba menghapus layanan yang masih terkait booking | Ditolak; nonaktifkan layanan sebagai alternatif |
| 16 | Ubah harga layanan yang sudah dipesan | Total booking lama tetap |
| 17 | Admin membuat booking manual dan mencari pelanggan | Booking dan kontak pelanggan terlihat |
| 18 | Restart backend, login kembali | Akun, booking, status, dan layanan tetap tersimpan |
| 19 | Admin menghapus booking menunggu/selesai/dibatalkan | Data hilang; admin diberi konfirmasi sebelum aksi |
| 20 | Pelanggan mencoba akses GET /api/pelanggan | Backend merespons 403 |

Untuk membuktikan backend menolak input meskipun frontend dilewati, dari DevTools Console pada akun pelanggan yang sudah login, gunakan contoh berikut (tanggal Minggu):
```js
fetch('/api/booking', {
  method: 'POST', headers: {'Content-Type':'application/json'},
  body: JSON.stringify({jenis_kendaraan:'Mobil', model_kendaraan:'Civic',
    nomor_polisi:'P 1234 XX', tanggal:'2030-01-06', jam:'09:00', layanan_ids:[3]})
}).then(async r => console.log(r.status, await r.json()));
```
Harapkan status 400. Buka tab Network untuk melihat request/response. Ini contoh pengujian aplikasi lokal saja.

Pengujian otomatis saat paket dibuat: 5 test lulus (seed, hash, persistensi, jadwal, batas pembatalan, status, foreign key, snapshot dan cascade); sintaks JS/JSX lulus. Pengujian browser/API nyata masih harus dilakukan setelah npm install berhasil.
