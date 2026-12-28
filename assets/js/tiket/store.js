// Penyimpanan tiket (prototipe, localStorage). Semua fungsi async agar kelak bisa diganti API PHP.
const KEY = 'ptsp.v1.tiket';
const KEY_NOMOR = 'ptsp.v1.nomor';

// Sesuai KONTRAK 1.3. Jika core/kontrak.js sudah mengekspor tabel ini, impor dari sana.
const TRANSISI = {
  DRAF: ['MENUNGGU_VERIFIKASI', 'DIBATALKAN'],
  MENUNGGU_VERIFIKASI: ['REVISI_BERKAS', 'MENUNGGU_PEMBAYARAN', 'SEDANG_DIPROSES', 'DITOLAK'],
  REVISI_BERKAS: ['MENUNGGU_VERIFIKASI', 'KEDALUWARSA'],
  MENUNGGU_PEMBAYARAN: ['VERIFIKASI_PEMBAYARAN', 'DIBATALKAN', 'KEDALUWARSA'],
  VERIFIKASI_PEMBAYARAN: ['SEDANG_DIPROSES', 'MENUNGGU_PEMBAYARAN'],
  SEDANG_DIPROSES: ['MENUNGGU_PENGESAHAN', 'DITOLAK'],
  MENUNGGU_PENGESAHAN: ['SELESAI', 'SEDANG_DIPROSES'],
  SELESAI: [], DITOLAK: [], DIBATALKAN: [], KEDALUWARSA: []
};

function galat(kode, pesan) {
  return Object.assign(new Error(pesan), { kode });
}

function baca() {
  const teks = localStorage.getItem(KEY);
  if (teks === null) return [];
  try {
    const data = JSON.parse(teks);
    if (Array.isArray(data) && data.every(t => t && typeof t.nomor === 'string' && Array.isArray(t.riwayat))) return data;
  } catch { /* ditangani di bawah */ }
  // Sengaja tidak menimpa, supaya data lama masih bisa diselamatkan.
  throw galat('DATA_RUSAK', 'Data tiket di browser ini rusak.');
}

function simpan(kunci, nilai) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    throw galat('GAGAL_SIMPAN', 'Penyimpanan browser penuh atau diblokir.');
  }
}

function nomorBaru(jalur, daftar) {
  const tahun = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Makassar' }).format(new Date());
  const awalan = `${jalur}-${tahun}-`;
  let catatan = {};
  try { catatan = JSON.parse(localStorage.getItem(KEY_NOMOR)) || {}; } catch { /* pakai daftar tiket */ }
  const terpakai = daftar.filter(t => t.nomor.startsWith(awalan)).map(t => Number(t.nomor.slice(awalan.length)));
  const urut = Math.max(0, Number(catatan[awalan]) || 0, ...terpakai) + 1;
  catatan[awalan] = urut;
  simpan(KEY_NOMOR, catatan);
  return awalan + String(urut).padStart(4, '0');
}

function periksa(input) {
  if (!['MHS', 'PTSP'].includes(input?.jalur)) throw galat('INPUT', 'Jalur harus MHS atau PTSP.');
  if (!input.layananId || !input.layananNama) throw galat('INPUT', 'Layanan belum dipilih.');
  if (!input.pemohon?.nama?.trim() || !input.pemohon?.email?.trim()) throw galat('INPUT', 'Nama dan email wajib diisi.');
  if (input.jalur === 'PTSP') {
    const { min, maks } = input.estimasi || {};
    if (!Number.isInteger(min) || !Number.isInteger(maks) || min < 0 || maks < min) throw galat('INPUT', 'Estimasi biaya tidak valid.');
  }
  if (input.layananId === 'data-penelitian') {
    const { lokasi = [], tglAwal, tglAkhir } = input.detail || {};
    if (lokasi.length < 1 || lokasi.length > 3) throw galat('INPUT', 'Pilih 1 sampai 3 lokasi.');
    const awal = new Date(tglAwal), akhir = new Date(tglAkhir);
    const batas = new Date(awal);
    batas.setUTCFullYear(batas.getUTCFullYear() + 5);
    if (!(akhir >= awal && akhir < batas)) throw galat('INPUT', 'Rentang data harus valid dan maksimal 5 tahun.');
  }
}

export async function list() {
  return baca().sort((a, b) => b.dibuat.localeCompare(a.dibuat));
}

export async function get(nomor) {
  return baca().find(t => t.nomor === nomor) ?? null;
}

export async function create(input) {
  periksa(input);
  const daftar = baca();
  const waktu = new Date().toISOString();
  const status = input.status === 'DRAF' ? 'DRAF' : 'MENUNGGU_VERIFIKASI';
  const tiket = {
    skema: 1,
    nomor: nomorBaru(input.jalur, daftar),
    jalur: input.jalur,
    layananId: input.layananId,
    layananNama: input.layananNama,
    pemohon: { nama: input.pemohon.nama.trim(), email: input.pemohon.email.trim(), instansi: input.pemohon.instansi?.trim() ?? '' },
    detail: input.detail ?? {},
    // Hanya metadata; isi berkas tidak disimpan.
    berkas: (input.berkas ?? []).map(({ jenis, namaFile, ukuran }) => ({ jenis, namaFile, ukuran })),
    faktor: input.faktor ?? {},
    estimasi: input.jalur === 'MHS' ? { min: 0, maks: 0 } : { min: input.estimasi.min, maks: input.estimasi.maks },
    status,
    riwayat: [{ status, waktu, oleh: 'pemohon', catatan: '' }],
    dibuat: waktu,
    diubah: waktu
  };
  simpan(KEY, [...daftar, tiket]);
  return tiket;
}

export async function setStatus(nomor, status, oleh, catatan = '') {
  const daftar = baca();
  const tiket = daftar.find(t => t.nomor === nomor);
  if (!tiket) throw galat('TIDAK_ADA', `Tiket ${nomor} tidak ditemukan.`);
  let boleh = TRANSISI[tiket.status] ?? [];
  if (tiket.status === 'MENUNGGU_VERIFIKASI') {
    const dilarang = tiket.jalur === 'MHS' ? 'MENUNGGU_PEMBAYARAN' : 'SEDANG_DIPROSES';
    boleh = boleh.filter(s => s !== dilarang);
  }
  if (!boleh.includes(status)) throw galat('TRANSISI', `Status ${tiket.status} tidak bisa diubah ke ${status}.`);
  const waktu = new Date().toISOString();
  tiket.status = status;
  tiket.diubah = waktu;
  tiket.riwayat.push({ status, waktu, oleh, catatan });
  simpan(KEY, daftar);
  return tiket;
}

// Data SIMULASI. Hanya diisi bila belum ada tiket sama sekali.
export async function seedContoh() {
  if (baca().length) return;
  const pemohon = { nama: '[SIMULASI] Pemohon Contoh', email: 'contoh@example.com' };
  await create({ jalur: 'MHS', layananId: 'data-penelitian', layananNama: 'Data Penelitian', pemohon,
    detail: { lokasi: ['Tarakan'], tglAwal: '2024-01-01', tglAkhir: '2025-12-31' } });
  const bayar = await create({ jalur: 'PTSP', layananId: 'cuaca-acara', layananNama: 'Cuaca acara/olahraga', pemohon,
    faktor: { lokasi: 2, hari: 3 }, estimasi: { min: 600000, maks: 600000 } });
  await setStatus(bayar.nomor, 'MENUNGGU_PEMBAYARAN', 'admin (simulasi)');
  const revisi = await create({ jalur: 'MHS', layananId: 'magang', layananNama: 'Magang/PKL', pemohon });
  await setStatus(revisi.nomor, 'REVISI_BERKAS', 'admin (simulasi)', 'Contoh: CV belum terunggah.');
}
