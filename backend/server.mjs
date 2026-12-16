import express from 'express';
import { randomBytes } from 'node:crypto';
import { openDatabase, hashPassword, verifyPassword } from './database.mjs';
import { STATUS, clean, positive, validateSchedule, canCustomerChange, validTransition } from './rules.mjs';
const db = openDatabase();
const app = express();
const sessions = new Map(); // Sesi lokal berakhir saat server restart; data SQLite tetap ada.
const SESSION_MS = 8 * 60 * 60 * 1000;
app.use(express.json({ limit: '100kb' }));
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const fail = (res, message, status = 400) => res.status(status).json({ pesan: message });
const publicUser = id => db.prepare('SELECT id,nama,email,no_telepon,role FROM users WHERE id=?').get(id);
function sessionToken(req) { return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('sg_session='))?.slice(11); }
function requireUser(req, res, next) {
    const token = sessionToken(req);
    const session = sessions.get(token);
    if (!session || session.expires <= Date.now()) {
        sessions.delete(token);
        return fail(res, 'Silakan login terlebih dahulu.', 401);
    }
    req.user = publicUser(session.id);
    if (!req.user)
        return fail(res, 'Akun tidak ditemukan.', 401);
    next();
}
function requireAdmin(req, res, next) { if (req.user.role !== 'admin')
    return fail(res, 'Akses khusus admin.', 403); next(); }
app.post('/api/register', (req, res) => {
    const nama = clean(req.body.nama), email = clean(req.body.email).toLowerCase(), tel = clean(req.body.no_telepon), password = req.body.password;
    if (nama.length < 3|| nama.length > 100 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 150 || !/^\+?[\d\s-]{8,20}$/.test(tel) || tel.replace(/\D/g, '').length < 8 || typeof password !== 'string' || password.length < 8 || password.length > 128)
        return fail(res, 'Isi nama, email, nomor telepon valid, dan password 8–128 karakter.');
    if (db.prepare('SELECT id FROM users WHERE email=?').get(email))
        return fail(res, 'Email sudah terdaftar.', 409);
    db.prepare('INSERT INTO users (nama,email,no_telepon,password_hash,role) VALUES (?,?,?,?,?)').run(nama, email, tel, hashPassword(password), 'customer');
    res.status(201).json({ pesan: 'Registrasi berhasil. Silakan login.' });
});
app.post('/api/login', (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(clean(req.body.email));
    if (!user || typeof req.body.password !== 'string' || req.body.password.length > 128 || !verifyPassword(req.body.password, user.password_hash))
        return fail(res, 'Email atau password salah.', 401);
    sessions.delete(sessionToken(req));
    for (const [token, s] of sessions)
        if (s.expires <= Date.now())
            sessions.delete(token);
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { id: user.id, expires: Date.now() + SESSION_MS });
    res.cookie('sg_session', token, { httpOnly: true, sameSite: 'strict', maxAge: SESSION_MS, path: '/' }).json(publicUser(user.id));
});
app.post('/api/logout', (req, res) => { sessions.delete(sessionToken(req)); res.clearCookie('sg_session', { path: '/' }).status(204).end(); });
app.get('/api/me', requireUser, (req, res) => res.json(req.user));
// Katalog publik hanya berisi layanan aktif. Admin dapat melihat semua.
app.get('/api/layanan', (req, res) => res.json(db.prepare('SELECT * FROM layanan WHERE status_aktif=1 ORDER BY id').all()));
app.get('/api/admin/layanan', requireUser, requireAdmin, (req, res) => res.json(db.prepare('SELECT * FROM layanan ORDER BY id').all()));
function serviceInput(body) {
    const { nama, kategori, jenis_kendaraan, deskripsi } = Object.fromEntries(['nama', 'kategori', 'jenis_kendaraan', 'deskripsi'].map(k => [k, clean(body[k])]));
    if (!nama || nama.length > 150 || !['Servis', 'Custom', 'Powder Coating'].includes(kategori) || !['Mobil', 'Motor', 'Motor & Mobil'].includes(jenis_kendaraan) || !deskripsi || deskripsi.length > 1000 || !positive(body.harga) || !positive(body.durasi_menit) || ![0, 1].includes(Number(body.status_aktif ?? 1)))
        throw Error('Lengkapi layanan dengan harga dan durasi bilangan bulat positif.');
    return [nama, kategori, jenis_kendaraan, deskripsi, Number(body.harga), Number(body.durasi_menit), Number(body.status_aktif ?? 1)];
}
app.post('/api/layanan', requireUser, requireAdmin, (req, res) => {
    let values;
    try {
        values = serviceInput(req.body);
    }
    catch (e) {
        return fail(res, e.message);
    }
    const r = db.prepare('INSERT INTO layanan (nama,kategori,jenis_kendaraan,deskripsi,harga,durasi_menit,status_aktif) VALUES (?,?,?,?,?,?,?)').run(...values);
    res.status(201).json(db.prepare('SELECT * FROM layanan WHERE id=?').get(r.lastInsertRowid));
});
app.put('/api/layanan/:id', requireUser, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM layanan WHERE id=?').get(id))
        return fail(res, 'Layanan tidak ditemukan.', 404);
    let values;
    try {
        values = serviceInput(req.body);
    }
    catch (e) {
        return fail(res, e.message);
    }
    db.prepare('UPDATE layanan SET nama=?,kategori=?,jenis_kendaraan=?,deskripsi=?,harga=?,durasi_menit=?,status_aktif=? WHERE id=?').run(...values, id);
    res.json(db.prepare('SELECT * FROM layanan WHERE id=?').get(id));
});
app.delete('/api/layanan/:id', requireUser, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM layanan WHERE id=?').get(id))
        return fail(res, 'Layanan tidak ditemukan.', 404);
    if (db.prepare('SELECT id FROM detail_booking WHERE layanan_id=? LIMIT 1').get(id))
        return fail(res, 'Layanan pernah dipesan. Nonaktifkan layanan agar riwayat tetap utuh.');
    db.prepare('DELETE FROM layanan WHERE id=?').run(id);
    res.status(204).end();
});
function readBooking(id) {
    const b = db.prepare('SELECT * FROM booking WHERE id=?').get(id);
    if (!b)
        return null;
    const detail = db.prepare('SELECT * FROM detail_booking WHERE booking_id=? ORDER BY id').all(id);
    return { ...b, detail, total_harga: detail.reduce((sum, d) => sum + d.harga, 0), estimasi_durasi_awal: detail.reduce((sum, d) => sum + d.durasi_menit, 0) };
}
app.get('/api/booking', requireUser, (req, res) => {
    const rows = req.user.role === 'admin' ? db.prepare('SELECT id FROM booking ORDER BY tanggal DESC,jam DESC,id DESC').all() : db.prepare('SELECT id FROM booking WHERE user_id=? ORDER BY tanggal DESC,jam DESC,id DESC').all(req.user.id);
    res.json(rows.map(row => readBooking(row.id)));
});
function bookingInput(body, previous = null) {
    const b = Object.fromEntries(['jenis_kendaraan', 'model_kendaraan', 'nomor_polisi', 'tanggal', 'jam', 'catatan'].map(k => [k, clean(body[k])]));
    if (!['Mobil', 'Motor'].includes(b.jenis_kendaraan) || !b.model_kendaraan || b.model_kendaraan.length > 100 || !b.nomor_polisi || b.nomor_polisi.length > 25 || b.catatan.length > 1000)
        throw Error('Lengkapi informasi kendaraan dengan benar.');
    const sameSchedule = previous && b.tanggal === previous.tanggal && b.jam === previous.jam;
    if (!sameSchedule) {
        const error = validateSchedule(b.tanggal, b.jam);
        if (error)
            throw Error(error);
    }
    if (!Array.isArray(body.layanan_ids) || body.layanan_ids.length === 0)
        throw Error('Pilih minimal satu layanan.');
    const ids = [...new Set(body.layanan_ids.map(Number))];
    if (ids.some(id => !positive(id)))
        throw Error('Pilihan layanan tidak valid.');
    const detail = ids.map(id => {
        // Layanan yang tidak berubah mempertahankan harga/durasi pada pemesanan awal.
        const old = previous?.detail.find(d => d.layanan_id === id);
        const s = db.prepare('SELECT * FROM layanan WHERE id=?').get(id);
        if (!s || (!old && !s.status_aktif) || ((!old || b.jenis_kendaraan !== previous?.jenis_kendaraan) && s.jenis_kendaraan !== b.jenis_kendaraan && s.jenis_kendaraan !== 'Motor & Mobil'))
            throw Error('Layanan tidak tersedia untuk jenis kendaraan ini.');
        return old || { layanan_id: s.id, nama_layanan: s.nama, harga: s.harga, durasi_menit: s.durasi_menit };
    });
    return { ...b, detail };
}
function saveDetails(id, detail) { const stmt = db.prepare('INSERT INTO detail_booking (booking_id,layanan_id,nama_layanan,harga,durasi_menit) VALUES (?,?,?,?,?)'); for (const d of detail)
    stmt.run(id, d.layanan_id, d.nama_layanan, d.harga, d.durasi_menit); }
function transaction(fn) { db.exec('BEGIN'); try {
    const result = fn();
    db.exec('COMMIT');
    return result;
}
catch (e) {
    db.exec('ROLLBACK');
    throw e;
} }
app.post('/api/booking', requireUser, (req, res) => {
    let b;
    try {
        b = bookingInput(req.body);
    }
    catch (e) {
        return fail(res, e.message);
    }
    const admin = req.user.role === 'admin';
    let customer = admin ? null : req.user;
    if (admin && req.body.user_id) {
        customer = publicUser(Number(req.body.user_id));
        if (!customer || customer.role !== 'customer')
            return fail(res, 'Akun pelanggan tidak valid.');
    }
    const nama = customer?.nama || clean(req.body.nama_pelanggan), tel = customer?.no_telepon || clean(req.body.no_telepon);
    if (!nama || nama.length > 100 || !/^\+?[\d\s-]{8,20}$/.test(tel))
        return fail(res, 'Nama dan nomor telepon pelanggan wajib diisi.');
    const id = transaction(() => { const r = db.prepare('INSERT INTO booking (user_id,nama_pelanggan,no_telepon,jenis_kendaraan,model_kendaraan,nomor_polisi,tanggal,jam,status,catatan) VALUES (?,?,?,?,?,?,?,?,?,?)').run(customer?.id ?? null, nama, tel, b.jenis_kendaraan, b.model_kendaraan, b.nomor_polisi, b.tanggal, b.jam, admin ? STATUS[1] : STATUS[0], b.catatan); saveDetails(r.lastInsertRowid, b.detail); return r.lastInsertRowid; });
    res.status(201).json(readBooking(id));
});
app.put('/api/booking/:id', requireUser, (req, res) => {
    const id = Number(req.params.id), old = readBooking(id);
    if (!old)
        return fail(res, 'Booking tidak ditemukan.', 404);
    const admin = req.user.role === 'admin';
    if (!admin && old.user_id !== req.user.id)
        return fail(res, 'Anda tidak memiliki akses booking ini.', 403);
    const body = req.body;
    const action = body.action;
    if (action === 'cancel') {
        if (!admin && !canCustomerChange(old))
            return fail(res, 'Batas pembatalan telah berakhir. Hubungi admin.');
        if (!validTransition(old.status, STATUS[4]) || old.status === STATUS[4])
            return fail(res, 'Status booking tidak dapat dibatalkan.');
        db.prepare('UPDATE booking SET status=? WHERE id=?').run(STATUS[4], id);
        return res.json(readBooking(id));
    }
    if (action === 'status') {
        if (!admin)
            return fail(res, 'Akses khusus admin.', 403);
        const status = body.status;
        if (!STATUS.includes(status) || !validTransition(old.status, status))
            return fail(res, 'Perubahan status tidak diizinkan.');
        if (old.status === STATUS[0] && status === STATUS[1]) {
            const error = validateSchedule(old.tanggal, old.jam);
            if (error)
                return fail(res, 'Jadwal sudah lewat. Edit jadwal atau batalkan booking.');
        }
        const duration = body.estimasi_durasi_admin === '' || body.estimasi_durasi_admin == null ? null : Number(body.estimasi_durasi_admin);
        if (duration !== null && !positive(duration))
            return fail(res, 'Estimasi admin harus berupa menit positif.');
        if ([STATUS[3], STATUS[4]].includes(old.status))
            return fail(res, 'Booking sudah ditutup.');
        const note = clean(body.catatan_admin);
        if (note.length > 1000)
            return fail(res, 'Catatan terlalu panjang.');
        db.prepare('UPDATE booking SET status=?,estimasi_durasi_admin=?,catatan_admin=? WHERE id=?').run(status, duration, note, id);
        return res.json(readBooking(id));
    }
    if (action !== 'edit')
        return fail(res, 'Aksi tidak valid.');
    if (![STATUS[0], STATUS[1]].includes(old.status) || (!admin && !canCustomerChange(old)))
        return fail(res, 'Booking tidak dapat diubah.');
    let b;
    try {
        b = bookingInput(body, old);
    }
    catch (e) {
        return fail(res, e.message);
    }
    const err = validateSchedule(b.tanggal, b.jam);
    if (err)
        return fail(res, err);
    const status = admin ? old.status : STATUS[0];
    transaction(() => { db.prepare('UPDATE booking SET jenis_kendaraan=?,model_kendaraan=?,nomor_polisi=?,tanggal=?,jam=?,catatan=?,status=?,estimasi_durasi_admin=NULL,catatan_admin=? WHERE id=?').run(b.jenis_kendaraan, b.model_kendaraan, b.nomor_polisi, b.tanggal, b.jam, b.catatan, status, '', id); db.prepare('DELETE FROM detail_booking WHERE booking_id=?').run(id); saveDetails(id, b.detail); });
    res.json(readBooking(id));
});
app.delete('/api/booking/:id', requireUser, requireAdmin, (req, res) => {
    const id = Number(req.params.id), b = readBooking(id);
    if (!b)
        return fail(res, 'Booking tidak ditemukan.', 404);
    if ([STATUS[1], STATUS[2]].includes(b.status))
        return fail(res, 'Booking terkonfirmasi atau sedang dikerjakan tidak dapat dihapus.');
    db.prepare('DELETE FROM booking WHERE id=?').run(id);
    res.status(204).end();
});
app.get('/api/pelanggan', requireUser, requireAdmin, (req, res) => {
    // Akun dan pelanggan walk-in; data walk-in dikelompokkan berdasarkan telepon.
    const accounts = db.prepare(`SELECT u.id,u.nama,u.email,u.no_telepon,COUNT(b.id) AS total_booking,'Akun' AS tipe FROM users u LEFT JOIN booking b ON b.user_id=u.id WHERE u.role='customer' GROUP BY u.id ORDER BY u.nama`).all();
    const walkins = db.prepare(`SELECT MIN(id) AS id,nama_pelanggan AS nama,'' AS email,no_telepon,COUNT(*) AS total_booking,'Walk-in' AS tipe FROM booking WHERE user_id IS NULL GROUP BY no_telepon ORDER BY nama_pelanggan`).all();
    res.json([...accounts, ...walkins]);
});
app.use('/api', (req, res) => fail(res, 'Endpoint tidak ditemukan.', 404));
app.use((err, req, res, next) => { console.error(err.message); if (err.status === 400)
    return fail(res, 'Format data tidak valid.'); fail(res, 'Terjadi kesalahan pada server.', 500); });
app.listen(3000, '127.0.0.1', () => console.log('Backend Sinergi Garage: http://127.0.0.1:3000'));
