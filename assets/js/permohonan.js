// Alur permohonan data (DUMMY). Sistem hanya MENCATAT billing; pembayaran terjadi di luar sistem.
const Permohonan = (() => {
  // Contoh dari PP 47/2018: verifikasi nama layanan, satuan, dan angka dengan petugas PTSP
  const TARIF = { meteorologi: { nama: 'Informasi Meteorologi (per lokasi per hari)', harga: 175000 } };

  // status: { aksi: [statusBaru, peran] }
  const ALUR = {
    DIAJUKAN:            { verifikasi: ['DIVERIFIKASI', 'petugas'], kembalikan: ['PERLU_PERBAIKAN', 'petugas'] },
    PERLU_PERBAIKAN:     { ajukanUlang: ['DIAJUKAN', 'pemohon'] },
    DIVERIFIKASI:        { catatBilling: ['MENUNGGU_PEMBAYARAN', 'petugas'], tarifNol: ['DIPROSES', 'petugas'] },
    MENUNGGU_PEMBAYARAN: { konfirmasiBayar: ['DIPROSES', 'petugas'] },
    DIPROSES:            { selesaikan: ['SELESAI', 'petugas'] },
    SELESAI:             {}
  };
  // bukti wajib per aksi
  const WAJIB = { kembalikan: 'catatan', catatBilling: 'kodeBilling', tarifNol: 'dasarTarifNol', konfirmasiBayar: 'ntpn' };

  const estimasi = (layanan, lokasi, hari) => {
    if (!TARIF[layanan] || !(lokasi >= 1) || !(hari >= 1)) throw new Error('Isian estimasi tidak valid.');
    return TARIF[layanan].harga * lokasi * hari;
  };

  function buat({ layanan, lokasi, hari, suratNama }) {
    if (!suratNama) throw new Error('Surat permohonan wajib dilampirkan.');
    return { tiket: 'JWT-' + Date.now().toString(36).toUpperCase(), layanan, lokasi, hari, suratNama,
      estimasi: estimasi(layanan, lokasi, hari), status: 'DIAJUKAN',
      riwayat: [{ aksi: 'ajukan', waktu: new Date().toISOString() }] };
  }

  function lakukan(p, aksi, peran, data = {}) {
    const t = ALUR[p.status]?.[aksi];
    if (!t) throw new Error(`Aksi "${aksi}" tidak berlaku pada status ${p.status}.`);
    if (t[1] !== peran) throw new Error('Peran tidak berwenang.');
    const k = WAJIB[aksi];
    if (k && !String(data[k] || '').trim()) throw new Error(k + ' wajib diisi.');
    return { ...p, ...data, status: t[0], riwayat: [...p.riwayat, { aksi, peran, waktu: new Date().toISOString() }] };
  }

  function render(el) {
    el.innerHTML = `<h2>Permohonan Data (simulasi)</h2><form>
      <label>Jumlah lokasi <input name="lokasi" type="number" min="1" value="1" required></label>
      <label>Jumlah hari <input name="hari" type="number" min="1" value="1" required></label>
      <label>Surat permohonan (PDF) <input name="surat" type="file" accept="application/pdf" required></label>
      <button>Ajukan</button></form><p role="status"></p>`;
    const f = el.querySelector('form'), out = el.querySelector('[role=status]');
    f.onsubmit = e => {
      e.preventDefault();
      try {
        const p = buat({ layanan: 'meteorologi', lokasi: +f.lokasi.value, hari: +f.hari.value, suratNama: f.surat.files[0]?.name });
        out.textContent = `Tiket ${p.tiket}, status ${p.status}. Estimasi Rp${p.estimasi.toLocaleString('id-ID')} (belum tagihan resmi).`;
      } catch (err) { out.textContent = err.message; }
    };
  }
  return { render, buat, lakukan, estimasi };
})();
if (typeof module !== 'undefined') module.exports = Permohonan;
