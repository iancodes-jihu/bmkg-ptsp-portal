// 1B: layanan mahasiswa (Rp0)
export const LAYANAN_MHS = {
  'data-penelitian': ['Data Penelitian', 'Maks. 3 lokasi, rentang 5 tahun. Surat pengantar dan proposal.', ['Surat pengantar', 'Proposal']],
  'magang': ['Magang/PKL', 'CV dan surat pengantar. Kuota per periode.', ['CV', 'Surat pengantar']],
  'bimbingan-ta': ['Bimbingan TA', 'Judul dan proposal wajib.', ['Proposal']],
  'kunjungan': ['Kunjungan Edukasi', 'Surat permohonan. Sesuai jadwal stasiun.', ['Surat permohonan']]
};

export default {
  render: () => '<h1>Layanan Mahasiswa (Rp0)</h1>' + Object.entries(LAYANAN_MHS).map(([id, [nama, info]]) =>
    `<section class="card half"><h2>${nama}</h2><p>${info}</p><a class="btn" href="#/akun/ajukan/MHS/${id}">Ajukan</a></section>`).join(''),
  mount() {}
};
