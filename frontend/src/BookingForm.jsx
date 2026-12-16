import React, { useState, useEffect } from 'react';
import { api, rupiah, durasi, JAM, todayWib, isSunday, timePassed, kode, jedaJumat } from './api.js';
export default function BookingForm({ user, booking = null, chosen = [], onDone, onBack }) {
    const admin = user.role === 'admin', manual = admin && !booking;
    const [services, setServices] = useState([]), [customers, setCustomers] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false), [now, setNow] = useState(Date.now());
    const [selected, setSelected] = useState(booking?.detail.map(d => d.layanan_id) || chosen);
    const [form, setForm] = useState({ jenis_kendaraan: booking?.jenis_kendaraan || '', model_kendaraan: booking?.model_kendaraan || '', nomor_polisi: booking?.nomor_polisi || '', tanggal: booking?.tanggal || '', jam: booking?.jam || '', catatan: booking?.catatan || '', user_id: '', nama_pelanggan: '', no_telepon: '' });
    useEffect(() => { api('/layanan').then(rows => { setServices(rows); if (!booking && chosen.length) {
        const first = rows.find(s => s.id === chosen[0]);
        if (first && first.jenis_kendaraan !== 'Motor & Mobil')
            setForm(old => ({ ...old, jenis_kendaraan: first.jenis_kendaraan }));
    } }).catch(e => setError(e.message)); if (manual)
        api('/pelanggan').then(rows => setCustomers(rows.filter(r => r.tipe === 'Akun'))).catch(e => setError(e.message)); const t = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(t); }, []);
    const oldServices = (booking?.detail || []).map(d => ({ ...d, id: d.layanan_id, nama: d.nama_layanan, jenis_kendaraan: booking.jenis_kendaraan, deskripsi: 'Layanan pada booking sebelumnya', kategori: 'Booking sebelumnya' }));
    const available = [...services, ...oldServices.filter(s => !services.some(a => a.id === s.id))];
    const visible = available.filter(s => form.jenis_kendaraan && (s.jenis_kendaraan === form.jenis_kendaraan || s.jenis_kendaraan === 'Motor & Mobil' || (booking?.jenis_kendaraan === form.jenis_kendaraan && oldServices.some(o => o.id === s.id))));
    const picked = visible.filter(s => selected.includes(s.id)).map(s => oldServices.find(o => o.id === s.id) || s);
    const total = picked.reduce((sum, s) => sum + s.harga, 0), time = picked.reduce((sum, s) => sum + s.durasi_menit, 0);
    const sunday = isSunday(form.tanggal), validTime = !!form.jam && !timePassed(form.tanggal, form.jam, now) && !sunday && form.tanggal >= todayWib();
    function update(e) { const { name, value } = e.target; setForm(old => ({ ...old, [name]: value, ...(name === 'tanggal' ? { jam: '' } : {}) })); if (name === 'jenis_kendaraan')
        setSelected(old => old.filter(id => available.some(s => s.id === id && (s.jenis_kendaraan === value || s.jenis_kendaraan === 'Motor & Mobil')))); }
    function toggle(id) { setSelected(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]); }
    async function submit(e) { e.preventDefault(); setError(''); if (!picked.length || !validTime) {
        setError('Pilih layanan dan jadwal kedatangan yang valid.');
        return;
    } setBusy(true); try {
        const data = await api(booking ? '/booking/' + booking.id : '/booking', booking ? 'PUT' : 'POST', { ...form, layanan_ids: picked.map(s => s.id), ...(booking ? { action: 'edit' } : {}) });
        onDone(data);
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    return <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">RESERVASI / {booking ? kode(booking.id) : 'BARU'}</div>
        <h1>{booking ? 'EDIT BOOKING' : manual ? 'BOOKING MANUAL' : 'BOOKING SERVIS'}</h1>
        <p>Pilih layanan dan ajukan waktu kedatangan Anda.</p></div><button className="outline" onClick={onBack}>← Kembali</button></div>
        <form className="booking-layout" onSubmit={submit}>
        <div className="stack">{manual && <section className="panel">
        <h3>Data pelanggan</h3>
        <label>Akun pelanggan (opsional)<select name="user_id" value={form.user_id} onChange={update}><option value="">Pelanggan walk-in / tanpa akun</option>{customers.map(c => <option value={c.id} key={c.id}>{c.nama} · {c.no_telepon}</option>)}</select></label>{!form.user_id && <div className="fields">
        <label>Nama<input required name="nama_pelanggan" value={form.nama_pelanggan} onChange={update}/></label>
        <label>Nomor telepon<input required name="no_telepon" value={form.no_telepon} onChange={update}/></label></div>}</section>}
  <section className="panel">
        <div className="step-title"><span>01</span>
        <h3>Jenis kendaraan & layanan</h3></div>
        <label>Jenis kendaraan<select name="jenis_kendaraan" required value={form.jenis_kendaraan} onChange={update}><option value="">Pilih kendaraan</option><option>Mobil</option><option>Motor</option></select></label>{!form.jenis_kendaraan ? <p className="muted">Pilih jenis kendaraan untuk melihat layanan yang sesuai.</p> : visible.length === 0 ? <p className="muted">Tidak ada layanan tersedia.</p> : <div className="choices">{visible.map(s => { const shown = oldServices.find(o => o.id === s.id) || s; return <label className={'choice ' + (selected.includes(s.id) ? 'selected' : '')} key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)}/><span><b>{shown.nama}</b><small>{s.deskripsi}</small><small>± {durasi(shown.durasi_menit)}</small></span><strong>{rupiah(shown.harga)}</strong></label>; })}</div>}</section>
  <section className="panel">
        <div className="step-title"><span>02</span>
        <h3>Jadwal kedatangan</h3></div>
        <p className="muted">Senin–Sabtu, 08.00–16.30 WIB. Kedatangan terakhir 16.00.</p>
        <div className="fields">
        <label>Tanggal<input name="tanggal" type="date" min={todayWib()} required value={form.tanggal} onChange={update}/></label>
        <label>Jam kedatangan<select required name="jam" value={form.jam} onChange={update} disabled={!form.tanggal || sunday}><option value="">Pilih jam</option>{JAM.map(j => { const past = timePassed(form.tanggal, j, now); const jeda = jedaJumat(form.tanggal, j); return <option key={j} value={j} disabled={past || jeda}>{j.replace(':', '.')} WIB{past ? ' (Sudah lewat)' : ''}{jeda ? ' (Jeda Jumat)' : ''}</option>; })}</select></label></div>{sunday && <p className="notice error">Bengkel tutup pada hari Minggu. Pilih hari lain.</p>}{form.jam && !validTime && !sunday && <p className="notice error">Jam sudah berlalu. Pilih jam lain.</p>}</section>
  <section className="panel">
        <div className="step-title"><span>03</span>
        <h3>Informasi kendaraan</h3></div>
        <div className="fields">
        <label>Merek dan model<input name="model_kendaraan" placeholder="Contoh: Honda Civic" required value={form.model_kendaraan} onChange={update}/></label>
        <label>Nomor polisi<input name="nomor_polisi" placeholder="Contoh: P 1234 AB" required value={form.nomor_polisi} onChange={update}/></label></div>
        <label>Keluhan / catatan (opsional)<textarea name="catatan" rows="3" maxLength={1000} value={form.catatan} onChange={update}/></label>{!admin && <p className="muted">Pelanggan: {user.nama} · {user.no_telepon}</p>}</section></div>
  <aside className="panel summary">
        <div className="eyebrow">BOOKING SUMMARY</div>
        <h3>Ringkasan</h3>{picked.length ? picked.map(s => <div className="summary-row" key={s.id}><span>{s.nama}</span><b>{rupiah(s.harga)}</b></div>) : <p className="muted">Belum ada layanan dipilih.</p>}<div className="total"><small>Estimasi biaya</small><strong>{rupiah(total)}</strong><small>Estimasi durasi</small><strong>{durasi(time)}</strong></div>
        <p className="muted">Harga dan durasi merupakan estimasi. {admin ? 'Pembayaran langsung di bengkel.' : 'Tunggu konfirmasi admin sebelum datang. Pembayaran langsung di bengkel.'}</p>{error && <p className="notice error" role="alert">{error}</p>}<button type="submit" disabled={busy || !picked.length || !validTime}>{busy ? 'Menyimpan...' : booking ? 'Simpan Perubahan' : admin ? 'Simpan Booking' : 'Ajukan Booking'}</button></aside></form></>;
}
