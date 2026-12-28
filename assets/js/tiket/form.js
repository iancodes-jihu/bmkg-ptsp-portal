// 1B: form pengajuan. Rute: #/akun/ajukan/:jalur/:layananId
import { loadTarif, estimate } from './tarif.js';
import { create } from './store.js';
import { esc, rentang, KUNCI_FAKTOR } from './katalog.js';
import { LAYANAN_MHS } from './mahasiswa.js';

const MAKS_BERKAS = 5 * 1024 * 1024; // asumsi
const isian = (label, name, type = 'text', attr = 'required') => `<label>${label}<input name="${name}" type="${type}" ${attr}></label>`;

function kolomMhs(id) {
  if (id === 'data-penelitian') return isian('Parameter data', 'parameter') +
    [1, 2, 3].map(n => isian(`Lokasi ${n}${n > 1 ? ' (opsional)' : ''}`, 'lokasi', 'text', n === 1 ? 'required' : '')).join('') +
    isian('Tanggal awal', 'tglAwal', 'date') + isian('Tanggal akhir (maks. 5 tahun)', 'tglAkhir', 'date');
  if (id === 'magang') return isian('Bidang minat', 'bidang') + isian('Mulai', 'tglAwal', 'date') + isian('Selesai', 'tglAkhir', 'date');
  if (id === 'bimbingan-ta') return isian('Judul tugas akhir', 'judul');
  return isian('Tanggal kunjungan', 'tglAwal', 'date') + isian('Jumlah peserta', 'peserta', 'number', 'required min="1" step="1"');
}

export default {
  render: () => '<h1>Ajukan Layanan</h1><section class="card" id="isi">Memuat…</section>',

  async mount(root, params = [], signal) {
    const [jalur, id] = params;
    const isi = root.querySelector('#isi');
    let nama, berkasWajib, tarif, awal = {};

    if (jalur === 'MHS' && Object.hasOwn(LAYANAN_MHS, id)) {
      [nama, , berkasWajib] = LAYANAN_MHS[id];
    } else if (jalur === 'PTSP') {
      try { tarif = (await loadTarif()).find(t => t.id === id); } catch { /* pesan di bawah */ }
      if (signal.aborted) return;
      if (tarif && tarif.unit !== 'belum') {
        nama = tarif.nama;
        berkasWajib = ['Surat permohonan'];
        try {
          const s = JSON.parse(sessionStorage.getItem(KUNCI_FAKTOR));
          if (s?.id === id) awal = s.faktor;
        } catch { /* mulai dari 1 */ }
      }
    }
    if (!nama) {
      isi.innerHTML = '<p>Pilih layanan dulu: <a href="#/katalog">Katalog PTSP</a> atau <a href="#/mahasiswa">Layanan Mahasiswa</a>.</p>';
      return;
    }

    isi.innerHTML = `<h2>${esc(nama)} (${jalur === 'MHS' ? 'Rp0' : 'PNBP'})</h2>
      <p>Prototipe: jangan isi data pribadi atau berkas asli.</p>
      <form>${isian('Nama', 'nama')}${isian('Email', 'email', 'email')}${isian('Instansi/kampus', 'instansi', 'text', '')}
      ${tarif
        ? isian('Keperluan', 'keperluan') + tarif.faktor.map(f => isian(`Jumlah ${esc(f)}`, `f:${esc(f)}`, 'number', `required min="1" step="1" value="${Number(awal[f]) || 1}"`)).join('') + '<p>Estimasi (bukan tagihan): <strong id="estimasi" aria-live="polite"></strong></p>'
        : kolomMhs(id)}
      ${berkasWajib.map((b, i) => isian(`${b} (PDF, maks. 5 MB)`, `berkas${i}`, 'file', 'required accept="application/pdf,.pdf"')).join('')}
      <p class="error" role="alert"></p><button>Kirim permohonan</button></form>`;

    const form = isi.querySelector('form');
    const faktor = () => Object.fromEntries((tarif?.faktor ?? []).map(f => [f, Number(form.elements[`f:${f}`].value)]));
    const hitung = () => {
      if (!tarif) return;
      const out = isi.querySelector('#estimasi');
      try { out.textContent = rentang(estimate(tarif, faktor())); } catch (e) { out.textContent = e.message; }
    };
    form.addEventListener('input', hitung, { signal });
    hitung();

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const tombol = form.querySelector('button');
      const pesan = form.querySelector('.error');
      tombol.disabled = true;
      pesan.textContent = '';
      try {
        const data = new FormData(form);
        const berkas = berkasWajib.map((jenis, i) => {
          const file = data.get(`berkas${i}`);
          if (!file?.name?.toLowerCase().endsWith('.pdf')) throw new Error(`${jenis} harus berupa PDF.`);
          if (file.size > MAKS_BERKAS) throw new Error(`${jenis} lebih dari 5 MB.`);
          return { jenis, namaFile: file.name, ukuran: file.size };
        });
        const detail = {};
        for (const k of ['parameter', 'tglAwal', 'tglAkhir', 'bidang', 'judul', 'peserta', 'keperluan']) {
          if (data.has(k)) detail[k] = data.get(k).trim();
        }
        if (data.has('lokasi')) detail.lokasi = data.getAll('lokasi').map(s => s.trim()).filter(Boolean);
        if (detail.tglAwal && detail.tglAkhir && detail.tglAkhir < detail.tglAwal) throw new Error('Tanggal akhir sebelum tanggal awal.');

        const tiket = await create({
          jalur, layananId: id, layananNama: nama,
          pemohon: { nama: data.get('nama'), email: data.get('email'), instansi: data.get('instansi') },
          detail, berkas, faktor: faktor(),
          estimasi: tarif ? estimate(tarif, faktor()) : undefined
        });
        isi.innerHTML = `<h2 tabindex="-1">✔ Permohonan terkirim</h2><p>Nomor tiket: <strong>${esc(tiket.nomor)}</strong></p><a class="btn" href="#/akun/permohonan/${esc(tiket.nomor)}">Lihat detail</a>`;
        isi.querySelector('h2').focus();
      } catch (err) {
        pesan.textContent = err.message;
        tombol.disabled = false;
      }
    }, { signal });
  }
};
