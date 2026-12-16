# ERD Sinergi Garage

```mermaid
erDiagram
    users o|--o{ booking : membuat
    booking ||--|{ detail_booking : berisi
    layanan ||--o{ detail_booking : dipilih
    users {
      INTEGER id PK
      TEXT nama
      TEXT email UK
      TEXT no_telepon
      TEXT password_hash
      TEXT role
    }
    booking {
      INTEGER id PK
      INTEGER user_id FK
      TEXT nama_pelanggan
      TEXT no_telepon
      TEXT jenis_kendaraan
      TEXT model_kendaraan
      TEXT nomor_polisi
      TEXT tanggal
      TEXT jam
      TEXT status
      INTEGER estimasi_durasi_admin
      TEXT catatan
      TEXT catatan_admin
      TEXT dibuat_pada
    }
    layanan {
      INTEGER id PK
      TEXT nama
      TEXT kategori
      TEXT jenis_kendaraan
      TEXT deskripsi
      INTEGER harga
      INTEGER durasi_menit
      INTEGER status_aktif
    }
    detail_booking {
      INTEGER id PK
      INTEGER booking_id FK
      INTEGER layanan_id FK
      TEXT nama_layanan
      INTEGER harga
      INTEGER durasi_menit
    }
```
Satu akun pelanggan dapat memiliki banyak booking. Booking walk-in dapat tidak memiliki user_id. Satu booking berisi minimal satu detail; satu layanan dapat muncul pada banyak detail booking. Detail menyimpan nama, harga, dan durasi saat reservasi. Total harga dan estimasi awal dihitung dari detail, tidak disimpan ganda. SQLite memeriksa foreign key; backend memeriksa jumlah minimal layanan. Admin dan pelanggan berada di tabel users, dibedakan oleh role.
