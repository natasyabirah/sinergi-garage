import React, { useEffect, useState } from 'react';
import { api, rupiah, durasi } from './api.js';
export function Brand() { return <div className="brand"><img src="/logo.webp" alt="Logo Sinergi Garage"/>
        <div><strong>SINERGI GARAGE</strong><small>BANYUWANGI · AUTOMOTIVE</small></div></div>; }
export const WA = 'https://wa.me/6281219353234';
export const IG = 'https://www.instagram.com/sinergi_garage/';
export const MAP = 'https://www.google.com/maps/search/?api=1&query=Sinergi+Garage+Banyuwangi';
export default function LandingPage({ onLogin, onBooking }) {
    const [services, setServices] = useState([]), [category, setCategory] = useState('Semua'), [error, setError] = useState(''), [loading, setLoading] = useState(true);
    useEffect(() => { api('/layanan').then(setServices).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
    return <div className="landing">
        <header className="public-nav"><a href="#home" aria-label="Beranda"><Brand /></a>
        <nav><a href="#layanan">Layanan</a><a href="#tentang">Tentang</a><a href="#kontak">Kontak</a></nav><button className="outline" onClick={onLogin}>Masuk / Daftar</button></header>
  <main id="home">
        <section className="hero">
        <div className="hero-inner">
        <div className="hero-copy">
        <div className="eyebrow"><span className="dot"/> BANYUWANGI / JAWA TIMUR</div>
        <h1>PERFORMA.<br />PRESISI.<br /><span className="metal">SINERGI.</span></h1>
        <p>Servis, kustomisasi, dan powder coating untuk motor dan mobil. Ketahui estimasi biaya dan jadwalkan kunjungan Anda sebelum datang.</p>
        <div className="actions"><button onClick={() => onBooking()}>Booking Sekarang <span>↗</span></button><a className="button outline" href="#layanan">Lihat Layanan</a></div>
        <div className="hero-meta"><span>01 / SERVIS</span><span>02 / CUSTOM</span><span>03 / COATING</span></div></div>
        <div className="hero-art">
        <div className="rings"/><img src="/logo.webp" alt="Sinergi Garage"/><span className="art-label">BUILT WITH PRECISION</span></div></div></section>
  <div className="benefit-strip">
        <div><b>01</b><span>Harga transparan<small>Estimasi sebelum booking</small></span></div>
        <div><b>02</b><span>Jadwal lebih pasti<small>Konfirmasi langsung oleh bengkel</small></span></div>
        <div><b>03</b><span>Pantau servis<small>Status diperbarui berkala</small></span></div></div>
  <section id="layanan" className="section">
        <div className="section-head">
        <div>
        <div className="eyebrow">01 / OUR SERVICES</div>
        <h2>LAYANAN KAMI</h2></div>
        <p>Pilih perawatan yang sesuai dengan kendaraan Anda.</p></div>
        <div className="tabs">{['Semua', 'Servis', 'Custom', 'Powder Coating'].map(c => <button key={c} className={category === c ? 'tab active' : 'tab'} onClick={() => setCategory(c)}>{c}</button>)}</div>{error && <p className="notice error">{error}</p>}{loading && <p>Memuat layanan...</p>}{!loading && !error && !services.length && <p>Belum ada layanan tersedia.</p>}<div className="service-grid">{services.filter(s => category === 'Semua' || s.kategori === category).map((s, i) => <article className="service-card" key={s.id}>
        <div className="service-top"><span className="service-index">{String(i + 1).padStart(2, '0')}</span><span className="tag">{s.kategori}</span></div>
        <h3>{s.nama}</h3>
        <p>{s.deskripsi}</p>
        <div className="service-meta"><span>{s.jenis_kendaraan}</span><span>± {durasi(s.durasi_menit)}</span></div>
        <div className="service-bottom"><strong>{rupiah(s.harga)}</strong><button className="outline small" onClick={() => onBooking([s.id])}>Pilih ↗</button></div></article>)}</div></section>
  <section id="tentang" className="section about">
        <div>
        <div className="eyebrow">02 / ABOUT US</div>
        <h2>LEBIH DARI SEKADAR SERVIS.</h2></div>
        <div>
        <p>Sinergi Garage melayani kebutuhan perawatan, kustomisasi, serta powder coating kendaraan. Sistem booking membantu Anda mengetahui estimasi layanan dan mengajukan jadwal kedatangan sebelum berkunjung.</p>
        <p>Harga dan durasi merupakan estimasi. Tim bengkel akan mengonfirmasi reservasi sesuai kondisi operasional.</p></div></section>
  <section id="kontak" className="section contact">
        <div>
        <div className="eyebrow">03 / VISIT US</div>
        <h2>LET'S TALK.</h2>
        <p>
  Banyuwangi, Jawa Timur<br />
  Senin–Sabtu · 08.00–16.30 WIB<br />
  Jumat istirahat 11.00–13.00 WIB<br />
  Minggu tutup
</p></div>
        <div className="contact-links"><a href={MAP} target="_blank" rel="noreferrer">Google Maps <span>↗</span></a><a href={WA} target="_blank" rel="noreferrer">WhatsApp · 0812-1935-3234 <span>↗</span></a><a href={IG} target="_blank" rel="noreferrer">Instagram · @sinergi_garage <span>↗</span></a></div></section></main>
        <footer><Brand /><span>© Sinergi Garage · Proyek Pemrograman Web dan Mobile</span></footer></div>;
}
