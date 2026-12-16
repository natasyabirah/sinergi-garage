
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSchedule } from '../rules.mjs';

// Tes 1: Booking hari Minggu harus ditolak
test('Booking hari Minggu harus ditolak', () => {
    const result = validateSchedule('2026-12-20', '09:00', 0);
    assert.equal(result, 'Bengkel tutup pada hari Minggu.');
});

// Tes 2: Booking Jumat pukul 12.00 harus ditolak
test('Booking Jumat pukul 12.00 harus ditolak', () => {
    const result = validateSchedule('2026-12-18', '12:00', 0);
    assert.equal(result, 'Bengkel jeda pada hari Jumat pukul 11.00–13.00 WIB.');
});

// Tes 3: Booking Jumat pukul 10.00 harus diterima
test('Booking Jumat pukul 10.00 harus diterima', () => {
    const result = validateSchedule('2026-12-18', '10:00', 0);
    assert.equal(result, '');
});

// Tes 4: Booking waktu lampau harus ditolak
test('Booking waktu lampau harus ditolak', () => {
    const result = validateSchedule(
        '2026-12-18',
        '09:00',
        Date.parse('2026-12-18T03:00:00Z')
    );
    assert.equal(result, 'Tanggal atau jam kedatangan sudah berlalu.');
});
