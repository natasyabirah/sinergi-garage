import React, { useState, useEffect } from 'react';
import { api, rupiah, durasi } from './api.js';
const blank = { nama: '', kategori: 'Servis', jenis_kendaraan: 'Mobil', deskripsi: '', harga: '', durasi_menit: '', status_aktif: 1 };
export default function ManageServices() {
    const [items, setItems] = useState([]), [form, setForm] = useState(null), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
    async function load() { try {
        setItems(await api('/admin/layanan'));
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setLoading(false);
    } }
    useEffect(() => { load(); }, []);
    function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
    async function save(e) { e.preventDefault(); setBusy(true); setError(''); setMessage(''); try {
        const result = await api(form.id ? '/layanan/' + form.id : '/layanan', form.id ? 'PUT' : 'POST', form);
        setItems(old => form.id ? old.map(s => s.id === result.id ? result : s) : [...old, result]);
        setForm(null);
        setMessage('Layanan berhasil disimpan.');
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    async function toggle(s) { setError(''); setMessage(''); try {
        const result = await api('/layanan/' + s.id, 'PUT', { ...s, status_aktif: s.status_aktif ? 0 : 1 });
        setItems(old => old.map(x => x.id === result.id ? result : x));
        setMessage('Status layanan diperbarui.');
    }
    catch (e) {
        setError(e.message);
    } }
    async function remove(s) { if (!window.confirm('Hapus layanan ' + s.nama + '?'))
        return; setError(''); setMessage(''); try {
        await api('/layanan/' + s.id, 'DELETE');
        setItems(old => old.filter(x => x.id !== s.id));
        setMessage('Layanan dihapus.');
    }
    catch (e) {
        setError(e.message);
    } }
    return <>
        <div className="page-heading">
        <div>
        <div className="eyebrow">ADMIN / KATALOG</div>
        <h1>KELOLA LAYANAN</h1>
        <p>Atur katalog, harga, durasi dan ketersediaan layanan.</p></div><button onClick={() => { setForm({ ...blank }); setError(''); setMessage(''); }}>+ Tambah Layanan</button></div>{message && <p className="notice success">{message}</p>}{error && <p className="notice error">{error}</p>}{form && <form className="panel stack" onSubmit={save}>
        <div className="split">
        <h3>{form.id ? 'Edit layanan' : 'Tambah layanan'}</h3><button type="button" className="link" onClick={() => setForm(null)}>Tutup ×</button></div>
        <label>Nama layanan<input name="nama" value={form.nama} onChange={update} required maxLength={150}/></label>
        <div className="fields">
        <label>Kategori<select name="kategori" value={form.kategori} onChange={update}>{['Servis', 'Custom', 'Powder Coating'].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Kendaraan<select name="jenis_kendaraan" value={form.jenis_kendaraan} onChange={update}>{['Mobil', 'Motor', 'Motor & Mobil'].map(x => <option key={x}>{x}</option>)}</select></label></div>
        <label>Deskripsi<textarea name="deskripsi" rows="3" maxLength={1000} required value={form.deskripsi} onChange={update}/></label>
        <div className="fields">
        <label>Harga (Rp)<input name="harga" type="number" min="1" step="1" required value={form.harga} onChange={update}/></label>
        <label>Durasi (menit)<input name="durasi_menit" type="number" min="1" step="1" required value={form.durasi_menit} onChange={update}/></label></div><button disabled={busy} type="submit">{busy ? 'Menyimpan...' : 'Simpan Layanan'}</button></form>}<div className="panel table-panel">
        <div className="table-scroll">
        <table>
        <thead>
        <tr><th>Layanan</th><th>Kendaraan</th><th>Harga / Durasi</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{items.map(s => <tr key={s.id}><td><b>{s.nama}</b><small>{s.kategori}</small></td><td>{s.jenis_kendaraan}</td><td>{rupiah(s.harga)}<small>{durasi(s.durasi_menit)}</small></td><td><span className="status">{s.status_aktif ? 'Aktif' : 'Nonaktif'}</span></td><td>
        <div className="actions"><button className="outline small" onClick={() => { setForm({ ...s }); setError(''); setMessage(''); }}>Edit</button><button className="outline small" onClick={() => toggle(s)}>{s.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}</button><button className="outline small danger-text" onClick={() => remove(s)}>Hapus</button></div></td></tr>)}</tbody></table></div>{loading ? <p className="empty">Memuat layanan...</p> : !items.length && <p className="empty">Belum ada layanan.</p>}</div>
        <p className="muted">Layanan yang sudah tercatat dalam booking tidak dapat dihapus permanen. Nonaktifkan agar riwayat tetap terjaga.</p></>;
}
