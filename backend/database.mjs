import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
// Password disimpan sebagai salt dan hash, bukan teks asli.
export function hashPassword(password) {
    const salt = randomBytes(16).toString('hex');
    return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
export function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    const a = Buffer.from(hash, 'hex');
    const b = scryptSync(password, salt, 64);
    return a.length === b.length && timingSafeEqual(a, b);
}
export const services = [
    ['Custom Suspensi & Fitting Velg', 'Custom', 'Mobil', 'Penyetelan ketinggian suspensi, camber, dan fitting agar tampilan lebih presisi.', 850000, 180],
    ['Custom Knalpot & Body Fitting', 'Custom', 'Motor & Mobil', 'Konsultasi dan pengerjaan kustomisasi knalpot atau pemasangan body kit/part custom.', 750000, 150],
    ['Ganti Oli Mesin & Filter', 'Servis', 'Mobil', 'Penggantian oli mesin berkala, filter oli, dan pengecekan cairan dasar.', 450000, 45],
    ['Tune Up & Pengecekan Rem', 'Servis', 'Mobil', 'Pembersihan throttle body, pengecekan busi, kampas rem, dan kaki-kaki.', 550000, 90],
    ['Servis Ringan & Ganti Oli Motor', 'Servis', 'Motor', 'Ganti oli mesin, setel rantai/CVT, pembersihan filter udara, dan cek rem.', 150000, 45],
    ['Powder Coating Velg Mobil (1 Set)', 'Powder Coating', 'Mobil', 'Pelapisan cat bubuk oven tahan panas dan gores untuk 4 velg (glossy/matte/candy).', 1400000, 240],
    ['Powder Coating Velg Motor (Sepasang)', 'Powder Coating', 'Motor', 'Pelapisan cat bubuk oven untuk sepasang velg motor lengkap dengan sandblasting.', 550000, 180],
    ['Powder Coating Kaliper Rem / Cover Mesin', 'Powder Coating', 'Motor & Mobil', 'Pelapisan cat bubuk khusus komponen tahan suhu tinggi pada kaliper atau cover mesin.', 350000, 120]
];
export function openDatabase(path = fileURLToPath(new URL('./bengkel.db', import.meta.url))) {
    const db = new DatabaseSync(path);
    db.exec(`PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      no_telepon TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','customer'))
    );
    CREATE TABLE IF NOT EXISTS layanan (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, kategori TEXT NOT NULL,
      jenis_kendaraan TEXT NOT NULL CHECK(jenis_kendaraan IN ('Mobil','Motor','Motor & Mobil')),
      deskripsi TEXT NOT NULL, harga INTEGER NOT NULL CHECK(harga > 0),
      durasi_menit INTEGER NOT NULL CHECK(durasi_menit > 0), status_aktif INTEGER NOT NULL DEFAULT 1 CHECK(status_aktif IN (0,1))
    );
    CREATE TABLE IF NOT EXISTS booking (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id),
      nama_pelanggan TEXT NOT NULL, no_telepon TEXT NOT NULL, jenis_kendaraan TEXT NOT NULL CHECK(jenis_kendaraan IN ('Mobil','Motor')),
      model_kendaraan TEXT NOT NULL, nomor_polisi TEXT NOT NULL, tanggal TEXT NOT NULL, jam TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi' CHECK(status IN ('Menunggu Konfirmasi','Dikonfirmasi','Dalam Pengerjaan','Selesai','Dibatalkan')),
      estimasi_durasi_admin INTEGER CHECK(estimasi_durasi_admin > 0), catatan TEXT NOT NULL DEFAULT '', catatan_admin TEXT NOT NULL DEFAULT '',
      dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS detail_booking (
      id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL REFERENCES booking(id) ON DELETE CASCADE,
      layanan_id INTEGER NOT NULL REFERENCES layanan(id) ON DELETE RESTRICT, nama_layanan TEXT NOT NULL,
      harga INTEGER NOT NULL CHECK(harga > 0), durasi_menit INTEGER NOT NULL CHECK(durasi_menit > 0), UNIQUE(booking_id,layanan_id)
    );`);
    // user_version memastikan seed hanya dilakukan sekali, termasuk jika semua layanan dihapus.
    if (db.prepare('PRAGMA user_version').get().user_version === 0) {
        db.exec('BEGIN');
        try {
            const insert = db.prepare('INSERT INTO layanan (nama,kategori,jenis_kendaraan,deskripsi,harga,durasi_menit) VALUES (?,?,?,?,?,?)');
            for (const service of services)
                insert.run(...service);
            db.prepare('INSERT INTO users (nama,email,no_telepon,password_hash,role) VALUES (?,?,?,?,?)').run('Administrator', 'admin@sinergi.test', '-', hashPassword(process.env.ADMIN_PASSWORD || 'AdminDemo123!'), 'admin');
            db.exec('PRAGMA user_version = 1; COMMIT');
        }
        catch (e) {
            db.exec('ROLLBACK');
            throw e;
        }
    }
    return db;
}
