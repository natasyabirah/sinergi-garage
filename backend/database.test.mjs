import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, hashPassword, verifyPassword } from './database.mjs';
import { validateSchedule, canCustomerChange, validTransition } from './rules.mjs';
test('delapan layanan, akun admin hash, dan data bertahan setelah restart', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sg-'));
    const path = join(dir, 'test.db');
    try {
        let db = openDatabase(path);
        assert.equal(db.prepare('SELECT count(*) n FROM layanan').get().n, 8);
        const a = db.prepare('SELECT * FROM users WHERE role=?').get('admin');
        assert.notEqual(a.password_hash, 'AdminDemo123!');
        assert(verifyPassword(process.env.ADMIN_PASSWORD || 'AdminDemo123!', a.password_hash));
        db.prepare('UPDATE layanan SET harga=? WHERE id=1').run(900000);
        db.close();
        db = openDatabase(path);
        assert.equal(db.prepare('SELECT harga FROM layanan WHERE id=1').get().harga, 900000);
        assert.equal(db.prepare('SELECT count(*) n FROM layanan').get().n, 8);
        db.close();
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
test('password benar dan salah', () => { const hash = hashPassword('password-demo'); assert(verifyPassword('password-demo', hash)); assert(!verifyPassword('salah', hash)); });
test('jadwal WIB: Minggu, jam lewat, jam di luar dropdown, tanggal tidak valid', () => { const now = Date.parse('2026-12-16T10:15:00+07:00'); assert.equal(validateSchedule('2026-12-16', '10:30', now), ''); assert(validateSchedule('2026-12-16', '10:00', now)); assert(validateSchedule('2026-12-20', '09:00', now)); assert(validateSchedule('2026-12-17', '16:30', now)); assert(validateSchedule('2026-02-31', '09:00', now)); });
test('jeda Jumat 11.00-13.00 ditolak, jam lain tetap boleh', () => {
  const now = Date.parse('2026-12-16T10:15:00+07:00');
  assert(validateSchedule('2026-12-18', '11:30', now));
  assert(validateSchedule('2026-12-18', '12:30', now));
  assert.equal(validateSchedule('2026-12-18', '13:00', now), '');
  assert.equal(validateSchedule('2026-12-18', '10:30', now), '');
});
test('batas 3 jam inklusif, status, dan perubahan status', () => { let b = { tanggal: '2026-12-16', jam: '13:00', status: 'Dikonfirmasi' }; assert(canCustomerChange(b, Date.parse('2026-12-16T10:00:00+07:00'))); assert(!canCustomerChange(b, Date.parse('2026-12-16T10:01:00+07:00'))); assert(!canCustomerChange({ ...b, status: 'Selesai' }, 0)); assert(validTransition('Dikonfirmasi', 'Dalam Pengerjaan')); assert(!validTransition('Selesai', 'Dikonfirmasi')); });
test('foreign key, harga snapshot, larangan hapus layanan, cascade detail', () => { const db = openDatabase(':memory:'); try {
    const r = db.prepare(`INSERT INTO booking (nama_pelanggan,no_telepon,jenis_kendaraan,model_kendaraan,nomor_polisi,tanggal,jam) VALUES (?,?,?,?,?,?,?)`).run('Tes', '081234567890', 'Mobil', 'Civic', 'P 1234 AB', '2026-12-18', '09:00');
    const id = r.lastInsertRowid;
    db.prepare('INSERT INTO detail_booking (booking_id,layanan_id,nama_layanan,harga,durasi_menit) VALUES (?,?,?,?,?)').run(id, 1, 'Custom Suspensi', 850000, 180);
    db.prepare('UPDATE layanan SET harga=900000 WHERE id=1').run();
    assert.equal(db.prepare('SELECT harga FROM detail_booking WHERE booking_id=?').get(id).harga, 850000);
    assert.throws(() => db.prepare('DELETE FROM layanan WHERE id=1').run());
    db.prepare('DELETE FROM booking WHERE id=?').run(id);
    assert.equal(db.prepare('SELECT count(*) n FROM detail_booking').get().n, 0);
    assert.throws(() => db.prepare('INSERT INTO detail_booking (booking_id,layanan_id,nama_layanan,harga,durasi_menit) VALUES (?,?,?,?,?)').run(9999, 1, 'Tes', 1, 1));
}
finally {
    db.close();
} });
