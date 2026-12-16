import React, { useState, useEffect } from 'react';
import { api } from './api.js';
import LandingPage from './LandingPage.jsx';
import Auth from './Auth.jsx';
import CustomerDashboard from './CustomerDashboard.jsx';
import AdminDashboard from './AdminDashboard.jsx';
export default function App() {
    const [user, setUser] = useState(null), [page, setPage] = useState('landing'), [intent, setIntent] = useState(false), [chosen, setChosen] = useState([]), [ready, setReady] = useState(false), [error, setError] = useState('');
    useEffect(() => { api('/me').then(u => { setUser(u); setPage('dashboard'); }).catch(() => { }).finally(() => setReady(true)); }, []);
    function book(ids = []) { setChosen(ids); setIntent(true); setPage(user ? 'dashboard' : 'login'); }
    function login(u) { setUser(u); setPage('dashboard'); }
    async function logout() { try {
        await api('/logout', 'POST');
        setUser(null);
        setPage('landing');
        setIntent(false);
        setChosen([]);
        setError('');
    }
    catch (e) {
        setError(e.message);
    } }
    if (!ready)
        return <div className="splash">SINERGI <span>GARAGE</span>
        <p>Memuat aplikasi...</p></div>;
    return <>{error && <p className="notice error global-error">{error}</p>}{page === 'dashboard' && user ? (user.role === 'admin' ? <AdminDashboard user={user} logout={logout}/> : <CustomerDashboard user={user} logout={logout} startBooking={intent} chosen={chosen}/>) : page === 'login' || page === 'register' ? <Auth mode={page} setPage={setPage} onLogin={login}/> : <LandingPage onLogin={() => { setIntent(false); setPage('login'); }} onBooking={book}/>}</>;
}
