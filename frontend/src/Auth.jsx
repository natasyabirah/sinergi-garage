import React, { useState } from 'react';
import { api } from './api.js';
import { Brand } from './LandingPage.jsx';
export default function Auth({ mode, setPage, onLogin }) {
    const register = mode === 'register';
    const [form, setForm] = useState({ nama: '', email: '', no_telepon: '', password: '' }), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false),[show, setShow] = useState(false)
    function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
    function switchMode() { setError(''); setMessage(''); setPage(register ? 'login' : 'register'); }
    async function submit(e) { e.preventDefault(); setBusy(true); setError(''); setMessage(''); try {
        if (register) {
            await api('/register', 'POST', form);
            setMessage('Akun berhasil dibuat. Silakan masuk.');
            setPage('login');
        }
        else {
            onLogin(await api('/login', 'POST', { email: form.email, password: form.password }));
        }
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    return <main className="auth-layout">
        <aside className="auth-art"><Brand />
        <div>
        <div className="eyebrow">SERVICE / CUSTOM / COATING</div>
        <h1>YOUR RIDE.<br /><span className="metal">YOUR RULES.</span></h1>
        <p>Atur jadwal servis kendaraan dengan lebih mudah.</p></div><img src="/logo.webp" alt=""/></aside>
        <section className="auth-main"><button className="link" onClick={() => setPage('landing')}>← Kembali ke beranda</button>
        <form className="auth-form" onSubmit={submit}>
        <div className="eyebrow">SINERGI GARAGE / ACCOUNT</div>
        <h2>{register ? 'BUAT AKUN' : 'SELAMAT DATANG'}</h2>
        <p>{register ? 'Daftar untuk membuat reservasi.' : 'Masuk ke akun pelanggan atau admin.'}</p>{error && <p className="notice error">{error}</p>}{message && <p className="notice success">{message}</p>}{register && <>
        <label>Nama lengkap<input name="nama" value={form.nama} onChange={update} required minLength={3} maxLength={100}/></label>
        <label>Nomor telepon<input name="no_telepon" type="tel" value={form.no_telepon} onChange={update} required/></label></>}<label>Email<input name="email" type="email" value={form.email} onChange={update} required autoComplete="email"/></label>
        <label>Password<input name="password" type={show ? 'text' : 'password'} value={form.password} onChange={update} minLength={register ? 8 : undefined} required autoComplete={register ? 'new-password' : 'current-password'}/></label>{register && <small>Minimal 8 karakter.</small>}<label style={{ flexDirection: 'row', alignItems: 'center' }}>
  <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)}/> Tampilkan password
</label><button disabled={busy} type="submit">{busy ? 'Memproses...' : register ? 'Daftar' : 'Masuk'}</button>
        <p>{register ? 'Sudah punya akun?' : 'Belum punya akun?'} <button type="button" className="link" onClick={switchMode}>{register ? 'Masuk' : 'Daftar sekarang'}</button></p></form></section></main>;
}
