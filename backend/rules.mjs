// Semua jadwal menggunakan WIB, tidak tergantung zona waktu komputer server.
export const STATUS = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Dalam Pengerjaan', 'Selesai', 'Dibatalkan'];
export const JAM = Array.from({ length: 17 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
export function clean(v) { return typeof v === 'string' ? v.trim() : ''; }
export function positive(v) { return Number.isSafeInteger(Number(v)) && Number(v) > 0; }
export function bookingTime(tanggal, jam) { return new Date(`${tanggal}T${jam}:00+07:00`).getTime(); }
export function validateSchedule(tanggal, jam, now = Date.now()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !JAM.includes(jam))
        return 'Pilih tanggal dan jam operasional yang valid.';
    const day = new Date(`${tanggal}T00:00:00Z`);
    if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== tanggal)
        return 'Tanggal tidak valid.';
    if (day.getUTCDay() === 0)
        return 'Bengkel tutup pada hari Minggu.';
    if (day.getUTCDay() === 5 && jam >= '11:00' && jam < '13:00')
        return 'Bengkel jeda pada hari Jumat pukul 11.00–13.00 WIB.';
    if (bookingTime(tanggal, jam) <= now)
        return 'Tanggal atau jam kedatangan sudah berlalu.';
    return '';
}
export function canCustomerChange(b, now = Date.now()) {
    const remaining = bookingTime(b.tanggal, b.jam) - now;
    return (b.status === STATUS[0] && remaining > 0) || (b.status === STATUS[1] && remaining >= 3 * 60 * 60 * 1000);
}
export function validTransition(from, to) {
    return from === to || ({ 'Menunggu Konfirmasi': ['Dikonfirmasi', 'Dibatalkan'], 'Dikonfirmasi': ['Dalam Pengerjaan', 'Dibatalkan'], 'Dalam Pengerjaan': ['Selesai'], 'Selesai': [], 'Dibatalkan': [] }[from] || []).includes(to);
}
