export async function api(path, method = 'GET', data) {
    const response = await fetch('/api' + path, { method, credentials: 'same-origin', ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }) });
    if (response.status === 204)
        return null;
    const result = await response.json().catch(() => ({ pesan: 'Backend belum berjalan atau respons tidak valid.' }));
    if (!response.ok)
        throw Error(result.pesan || 'Permintaan gagal.');
    return result;
}
export const rupiah = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
export const durasi = n => `${Math.floor(n / 60) ? Math.floor(n / 60) + ' jam ' : ''}${n % 60 ? n % 60 + ' menit' : ''}`.trim() || '0 menit';
export const kode = id => 'SG-' + String(id).padStart(4, '0');
export const tanggalIndo = t => new Date(t + 'T12:00:00+07:00').toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });
export const STATUSES = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Dalam Pengerjaan', 'Selesai', 'Dibatalkan'];
export const JAM = Array.from({ length: 17 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
export const todayWib = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
export const isSunday = t => !!t && new Date(t + 'T00:00:00Z').getUTCDay() === 0;
export const jedaJumat = (t, j) => !!t && new Date(t + 'T00:00:00Z').getUTCDay() === 5 && j >= '11:00' && j < '13:00';
export const timePassed = (t, j, now = Date.now()) => new Date(`${t}T${j}:00+07:00`).getTime() <= now;
export function canChange(b, now = Date.now()) {
    const ms = new Date(`${b.tanggal}T${b.jam}:00+07:00`).getTime() - now;
    return (b.status === STATUSES[0] && ms > 0) || (b.status === STATUSES[1] && ms >= 3 * 3600000);
}
export function nextStatuses(status) { return [status, ...({ 'Menunggu Konfirmasi': ['Dikonfirmasi', 'Dibatalkan'], 'Dikonfirmasi': ['Dalam Pengerjaan', 'Dibatalkan'], 'Dalam Pengerjaan': ['Selesai'] }[status] || [])]; }
