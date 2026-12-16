import React, { useEffect, useState } from 'react';
import { api, STATUSES, kode, rupiah, durasi, tanggalIndo, todayWib, nextStatuses } from './api.js';
import { Brand } from './LandingPage.jsx';
import { Stats, Status } from './CustomerDashboard.jsx';
import BookingForm from './BookingForm.jsx';
import ManageServices from './ManageServices.jsx';
function StatusForm({ booking, onSave, onClose }) {
    const [status, setStatus] = useState(booking.status), [duration, setDuration] = useState(booking.estimasi_durasi_admin ?? ''), [note, setNote] = useState(booking.catatan_admin), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try {
        await api('/booking/' + booking.id, 'PUT', { action: 'status', status, estimasi_durasi_admin: duration, catatan_admin: note });
        onSave();
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    return <form className="panel stack" onSubmit={submit}>
        <div className="split">
        <h3>Perbarui {kode(booking.id)}</h3><button className="link" type="button" onClick={onClose}>Tutup ×</button></div>
        <p>{booking.nama_pelanggan} · {booking.model_kendaraan} · {tanggalIndo(booking.tanggal)} {booking.jam} WIB</p>
        <p>{booking.detail.map(d => d.nama_layanan).join(' · ')}</p>{booking.catatan && <p>Keluhan: {booking.catatan}</p>}<div className="fields">
        <div><small>Estimasi awal</small>
        <h3>{durasi(booking.estimasi_durasi_awal)}</h3></div>
        <div><small>Estimasi biaya</small>
        <h3>{rupiah(booking.total_harga)}</h3></div></div>
        <div className="fields">
        <label>Status<select value={status} onChange={e => setStatus(e.target.value)}>{nextStatuses(booking.status).map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Estimasi durasi terbaru (menit, opsional)<input type="number" min="1" step="1" placeholder={String(booking.estimasi_durasi_awal)} value={duration} onChange={e => setDuration(e.target.value)}/></label></div>
        <label>Catatan untuk pelanggan (opsional)<textarea rows="2" maxLength={1000} value={note} onChange={e => setNote(e.target.value)}/></label>{error && <p className="notice error">{error}</p>}<button disabled={busy} type="submit">{busy ? 'Menyimpan...' : 'Simpan Perubahan'}</button></form>;
}
function Customers() {
    const [items, setItems] = useState([]), [query, setQuery] = useState(''), [error, setError] = useState(''), [loading, setLoading] = useState(true);
    useEffect(() => { api('/pelanggan').then(setItems).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
    const filtered = items.filter(c => `${c.nama} ${c.email} ${c.no_telepon}`.toLowerCase().includes(query.toLowerCase()));
    return <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">ADMIN / DATABASE</div>
        <h1>DATA PELANGGAN</h1>
        <p>Akun pelanggan dan kontak pelanggan walk-in.</p></div></div><Stats items={[["Akun pelanggan", items.filter(c => c.tipe === 'Akun').length], ["Kontak walk-in", items.filter(c => c.tipe === 'Walk-in').length]]}/>{error && <p className="notice error">{error}</p>}<div className="panel table-panel">
        <label>Cari pelanggan<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Nama, email, nomor telepon"/></label>
        <div className="table-scroll">
        <table>
        <thead>
        <tr><th>Nama</th><th>Kontak</th><th>Tipe</th><th>Booking</th></tr></thead>
        <tbody>{filtered.map(c => <tr key={c.tipe + c.id}><td><b>{c.nama}</b></td><td>{c.no_telepon}<small>{c.email || 'Tanpa akun'}</small></td><td>{c.tipe}</td><td>{c.total_booking}</td></tr>)}</tbody></table></div>{loading ? <p className="empty">Memuat pelanggan...</p> : !filtered.length && <p className="empty">Belum ada pelanggan yang sesuai.</p>}</div></>;
}
export default function AdminDashboard({ user, logout }) {
    const [page, setPage] = useState('home'), [bookings, setBookings] = useState([]), [editing, setEditing] = useState(null), [statusBooking, setStatusBooking] = useState(null), [error, setError] = useState(''), [message, setMessage] = useState(''), [loading, setLoading] = useState(true), [filter, setFilter] = useState('Semua'), [date, setDate] = useState(''), [query, setQuery] = useState('');
    async function load() { try {
        setBookings(await api('/booking'));
        setError('');
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setLoading(false);
    } }
    useEffect(() => { if (!['home', 'bookings'].includes(page))
        return; load(); const timer = setInterval(load, 10000); return () => clearInterval(timer); }, [page]);
    function go(p) { setEditing(null); setStatusBooking(null); setMessage(''); setPage(p); }
    function edit(b) { setStatusBooking(null); setEditing(b); setPage('form'); }
    async function remove(b) { if (!window.confirm('Hapus permanen ' + kode(b.id) + '? Riwayat booking akan hilang.'))
        return; setMessage(''); try {
        await api('/booking/' + b.id, 'DELETE');
        setMessage('Booking dihapus.');
        load();
    }
    catch (e) {
        setError(e.message);
    } }
    const today = bookings.filter(b => b.tanggal === todayWib()), pending = bookings.filter(b => b.status === STATUSES[0]);
    const filtered = bookings.filter(b => (filter === 'Semua' || b.status === filter) && (!date || b.tanggal === date) && `${b.nama_pelanggan} ${b.nomor_polisi} ${kode(b.id)}`.toLowerCase().includes(query.toLowerCase()));
    function table(rows, compact = false) { return <div className="panel table-panel">
        <div className="table-scroll">
        <table>
        <thead>
        <tr><th>Booking / Pelanggan</th><th>Kendaraan / Layanan</th><th>Jadwal</th><th>Estimasi</th><th>Status</th>{!compact && <th>Aksi</th>}</tr></thead>
        <tbody>{rows.map(b => <tr key={b.id}><td><b>{kode(b.id)}</b><small>{b.nama_pelanggan} · {b.no_telepon}</small></td><td>{b.model_kendaraan} · {b.nomor_polisi}<small>{b.detail.map(d => d.nama_layanan).join(', ')}</small>{b.catatan && <small>Keluhan: {b.catatan}</small>}</td><td>{tanggalIndo(b.tanggal)}<small>{b.jam} WIB</small></td><td>{rupiah(b.total_harga)}<small>{durasi(b.estimasi_durasi_admin ?? b.estimasi_durasi_awal)}</small></td><td><Status status={b.status}/></td>{!compact && <td>
        <div className="actions">{[STATUSES[0], STATUSES[1]].includes(b.status) && <button className="outline small" onClick={() => edit(b)}>Edit</button>}{![STATUSES[3], STATUSES[4]].includes(b.status) && <button className="outline small" onClick={() => { setStatusBooking(b); setMessage(''); }}>Status</button>}{![STATUSES[1], STATUSES[2]].includes(b.status) && <button className="outline small danger-text" onClick={() => remove(b)}>Hapus</button>}</div></td>}</tr>)}</tbody></table></div>{loading ? <p className="empty">Memuat booking...</p> : !rows.length && <p className="empty">Belum ada booking.</p>}</div>; }
    return <div className="admin-layout">
        <aside className="sidebar"><Brand /><small className="eyebrow">ADMIN PANEL</small>
        <nav>{[['home', '01', 'Dashboard'], ['bookings', '02', 'Kelola Booking'], ['customers', '03', 'Data Pelanggan'], ['services', '04', 'Kelola Layanan']].map(([p, n, label]) => <button className={(page === p || (p === 'bookings' && page === 'form')) ? 'side-link active' : 'side-link'} key={p} onClick={() => go(p)}><span>{n}</span>{label}</button>)}</nav>
        <div className="sidebar-bottom">
        <p>{user.nama}<small>Administrator</small></p><button className="outline" onClick={logout}>Keluar</button></div></aside>
        <main className="workspace admin-workspace">{message && <p className="notice success">{message}</p>}{error && <p className="notice error">{error}</p>}{page === 'home' ? <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">ADMIN / OVERVIEW</div>
        <h1>DASHBOARD</h1>
        <p>{tanggalIndo(todayWib())} · Pembaruan setiap 10 detik</p></div><button onClick={() => go('form')}>+ Booking Manual</button></div><Stats items={[["Booking hari ini", today.length], ["Menunggu konfirmasi (semua)", pending.length], ["Dikerjakan (semua)", bookings.filter(b => b.status === STATUSES[2]).length], ["Selesai hari ini", today.filter(b => b.status === STATUSES[3]).length]]}/>
        <div className="split">
        <h2 className="subheading">Menunggu konfirmasi</h2><button className="link" onClick={() => go('bookings')}>Kelola Booking ↗</button></div>{table(pending, true)}<h2 className="subheading">Jadwal kedatangan hari ini</h2>{table([...today].sort((a, b) => a.jam.localeCompare(b.jam)), true)}</> : page === 'bookings' ? <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">ADMIN / RESERVASI</div>
        <h1>KELOLA BOOKING</h1>
        <p>Konfirmasi jadwal dan perbarui status pelanggan.</p></div><button onClick={() => go('form')}>+ Booking Manual</button></div>{statusBooking && <StatusForm key={statusBooking.id} booking={statusBooking} onClose={() => setStatusBooking(null)} onSave={() => { setStatusBooking(null); setMessage('Status dan estimasi diperbarui.'); load(); }}/>}<div className="panel filters">
        <label>Cari<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Nama / plat / kode"/></label>
        <label>Tanggal<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
        <label>Status<select value={filter} onChange={e => setFilter(e.target.value)}>{['Semua', ...STATUSES].map(s => <option key={s}>{s}</option>)}</select></label><button className="outline" onClick={() => { setDate(''); setQuery(''); setFilter('Semua'); }}>Reset</button></div>{table(filtered)}</> : page === 'form' ? <BookingForm key={editing?.id || 'manual'} user={user} booking={editing} onBack={() => go('bookings')} onDone={b => { setEditing(null); setMessage(kode(b.id) + ' berhasil disimpan.'); setPage('bookings'); }}/> : page === 'customers' ? <Customers /> : <ManageServices />}</main></div>;
}
