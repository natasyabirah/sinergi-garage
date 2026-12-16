import React, { useEffect, useState } from 'react';
import { api, rupiah, durasi, kode, tanggalIndo, canChange, STATUSES } from './api.js';
import { Brand, WA } from './LandingPage.jsx';
import BookingForm from './BookingForm.jsx';
export function Status({ status }) { return <span className={'status s' + STATUSES.indexOf(status)}>{status}</span>; }
export function Stats({ items }) { return <div className="stats">{items.map(([label, n]) => <div className="stat" key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>; }
export function BookingCard({ b, now, onEdit, onCancel }) {
    const allowed = canChange(b, now), active = [STATUSES[0], STATUSES[1], STATUSES[2]].includes(b.status), step = STATUSES.indexOf(b.status);
    return <article className="panel booking-card">
        <div className="split"><span className="mono">{kode(b.id)}</span><Status status={b.status}/></div>
        <h3>{b.model_kendaraan} <small>{b.nomor_polisi}</small></h3>
        <p className="muted">{tanggalIndo(b.tanggal)} · {b.jam.replace(':', '.')} WIB</p>
        <p>{b.detail.map(d => d.nama_layanan).join(' · ')}</p>
        <div className="fields booking-figures">
        <div><small>Estimasi biaya</small><strong>{rupiah(b.total_harga)}</strong></div>
        <div><small>{b.estimasi_durasi_admin ? 'Estimasi terbaru dari bengkel' : 'Estimasi durasi awal'}</small><strong>{durasi(b.estimasi_durasi_admin ?? b.estimasi_durasi_awal)}</strong></div></div>{b.status !== STATUSES[4] && <div className="tracking">{STATUSES.slice(0, 4).map((s, i) => <div className={i <= step ? 'reached' : ''} key={s}><span>{i < step ? '✓' : i + 1}</span><small>{['Diajukan', 'Dikonfirmasi', 'Dikerjakan', 'Selesai'][i]}</small></div>)}</div>}{b.catatan_admin && <p className="notice">Catatan bengkel: {b.catatan_admin}</p>}{b.status === STATUSES[0] && <p className="muted">Tunggu konfirmasi admin sebelum datang.</p>}{active && <div className="actions"><button className="outline small" disabled={!allowed} onClick={() => onEdit(b)}>Edit</button><button className="outline small" disabled={!allowed} onClick={() => onCancel(b)}>Batalkan Booking</button></div>}{active && !allowed && <p className="muted">Perubahan mandiri tidak tersedia. <a href={WA} target="_blank" rel="noreferrer">Hubungi admin.</a></p>}</article>;
}
export default function CustomerDashboard({ user, logout, startBooking, chosen }) {
    const [page, setPage] = useState(startBooking ? 'form' : 'home'), [bookings, setBookings] = useState([]), [editing, setEditing] = useState(null), [initial, setInitial] = useState(chosen), [error, setError] = useState(''), [message, setMessage] = useState(''), [loading, setLoading] = useState(true), [now, setNow] = useState(Date.now()), [filter, setFilter] = useState('Semua');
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
    useEffect(() => { if (page === 'form')
        return; load(); const timer = setInterval(() => { setNow(Date.now()); load(); }, 10000); return () => clearInterval(timer); }, [page]);
    function go(p) { setEditing(null); setInitial([]); setMessage(''); setPage(p); }
    function edit(b) { setEditing(b); setMessage(''); setPage('form'); }
    async function cancel(b) { if (!window.confirm('Batalkan ' + kode(b.id) + '?'))
        return; try {
        await api('/booking/' + b.id, 'PUT', { action: 'cancel' });
        setMessage('Booking dibatalkan.');
        load();
    }
    catch (e) {
        setError(e.message);
    } }
    function saved(b) { setMessage((editing ? 'Perubahan tersimpan. ' : 'Booking berhasil diajukan. ') + kode(b.id) + ' · Tunggu konfirmasi admin sebelum datang.'); setEditing(null); setInitial([]); setPage('history'); }
    const active = bookings.filter(b => b.status === STATUSES[0] || b.status === STATUSES[1]).length;
    const recent = [...bookings].sort((a, b) => b.id - a.id).slice(0, 1);
    return <div className="customer">
        <header className="public-nav"><button className="brand-button" onClick={() => go('home')}><Brand /></button>
        <nav>{[['home', 'Beranda'], ['form', 'Booking Servis'], ['history', 'Booking Saya']].map(([p, label]) => <button className={page === p ? 'nav-button active' : 'nav-button'} key={p} onClick={() => go(p)}>{label}</button>)}</nav>
        <div className="user-nav"><span>{user.nama}</span><button className="outline small" onClick={logout}>Keluar</button></div></header>
        <main className="workspace">{message && <p className="notice success" role="status">{message}</p>}{error && <p className="notice error">{error}</p>}{page === 'form' ? <BookingForm key={editing?.id || 'new'} user={user} booking={editing} chosen={initial} onDone={saved} onBack={() => go('history')}/> : page === 'home' ? <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">CUSTOMER AREA</div>
        <h1>HALO, {user.nama.toUpperCase()}.</h1>
        <p>Kelola reservasi dan perawatan kendaraan Anda.</p></div></div>
        <section className="customer-banner">
        <div>
        <div className="eyebrow">BOOK YOUR SERVICE</div>
        <h2>SERVIS LEBIH TERENCANA.</h2>
        <p>Ketahui biaya dan estimasi durasi sebelum berkunjung.</p><button onClick={() => go('form')}>+ Booking Sekarang</button></div><img src="/logo.webp" alt=""/></section><Stats items={[["Menunggu / Dikonfirmasi", active], ["Dalam pengerjaan", bookings.filter(b => b.status === STATUSES[2]).length], ["Selesai", bookings.filter(b => b.status === STATUSES[3]).length]]}/>
        <div className="split">
        <h2 className="subheading">Booking terbaru</h2><button className="link" onClick={() => go('history')}>Lihat semua ↗</button></div>{loading ? <p>Memuat booking...</p> : recent.length ? recent.map(b => <BookingCard key={b.id} b={b} now={now} onEdit={edit} onCancel={cancel}/>) : <div className="panel empty">Belum ada booking. <button className="link" onClick={() => go('form')}>Buat booking pertama.</button></div>}</> : <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">CUSTOMER AREA / TRACKING</div>
        <h1>BOOKING SAYA</h1>
        <p>Status diperbarui otomatis setiap 10 detik.</p></div><button onClick={() => go('form')}>+ Booking Baru</button></div>
        <label className="filter-label">Status<select value={filter} onChange={e => setFilter(e.target.value)}>{['Semua', ...STATUSES].map(s => <option key={s}>{s}</option>)}</select></label>
        <div className="stack">{loading ? <p>Memuat booking...</p> : bookings.filter(b => filter === 'Semua' || b.status === filter).length ? bookings.filter(b => filter === 'Semua' || b.status === filter).map(b => <BookingCard key={b.id} b={b} now={now} onEdit={edit} onCancel={cancel}/>) : <div className="panel empty">Belum ada booking pada kategori ini.</div>}</div></>}</main>
        <footer className="workspace-footer">Sinergi Garage · <a href={WA} target="_blank" rel="noreferrer">Butuh bantuan? Hubungi WhatsApp ↗</a></footer></div>;
}
