// Modul pengukuran pemahaman (pre → materi → post). Soal CONTOH: wajib divalidasi mentor.
const Edukasi = (() => {
  const BANK = {
    SD: { materi: 'Awan hujan tebal dan gelap disebut Cumulonimbus. Termometer mengukur suhu.', soal: [
      { konsep: 'awan', pre: ['Awan yang sering membawa petir?', ['Sirus', 'Cumulonimbus'], 1], post: ['Awan Cumulonimbus biasanya membawa?', ['Hujan lebat dan petir', 'Langit cerah'], 0] },
      { konsep: 'suhu', pre: ['Alat pengukur suhu?', ['Termometer', 'Barometer'], 0], post: ['Termometer dipakai untuk mengukur?', ['Tekanan', 'Suhu'], 1] }
    ] }
    // TODO: SMP, SMA, Mahasiswa, Umum
  };

  // N-gain (Hake): bagian dari ruang peningkatan yang berhasil dicapai
  const nGain = (pre, post) => pre === 100 ? null : (post - pre) / (100 - pre);
  const kategori = g => g === null ? 'sudah maksimal sejak awal' : g >= 0.7 ? 'tinggi' : g >= 0.3 ? 'sedang' : 'rendah';

  function hitung(soal, jawabPre, jawabPost) {
    const perKonsep = soal.map((s, i) => ({ konsep: s.konsep, pre: jawabPre[i] === s.pre[2], post: jawabPost[i] === s.post[2] }));
    const skor = k => Math.round(100 * perKonsep.filter(x => x[k]).length / soal.length);
    const pre = skor('pre'), post = skor('post');
    return { pre, post, gain: nGain(pre, post), perKonsep };
  }

  function simpan(rekam) { // tanpa nama/NIK: data anak tidak perlu identitas
    try {
      const lama = JSON.parse(localStorage.getItem('hasilEdukasi') || '[]');
      localStorage.setItem('hasilEdukasi', JSON.stringify([...lama, rekam]));
    } catch (e) { console.warn('Hasil tidak tersimpan', e); }
  }

  function render(el, jenjang = 'SD') {
    const paket = BANK[jenjang];
    if (!paket) { el.textContent = 'Soal untuk jenjang ini belum tersedia.'; return; }
    const form = (tahap, lanjut) => {
      el.innerHTML = `<h2>${tahap === 'pre' ? 'Tes awal' : 'Tes akhir'} (${jenjang})</h2><form>` + paket.soal.map((s, i) =>
        `<fieldset><legend>${s[tahap][0]}</legend>${s[tahap][1].map((o, j) => `<label><input type="radio" name="s${i}" value="${j}" required> ${o}</label>`).join('')}</fieldset>`).join('') + '<button>Lanjut</button></form>';
      el.querySelector('form').onsubmit = e => {
        e.preventDefault();
        const data = new FormData(e.target);
        lanjut(paket.soal.map((_, i) => Number(data.get('s' + i))));
      };
    };
    form('pre', pre => {
      el.innerHTML = `<h2>Materi</h2><p>${paket.materi}</p><button>Mulai tes akhir</button>`;
      el.querySelector('button').onclick = () => form('post', post => {
        const h = hitung(paket.soal, pre, post);
        simpan({ jenjang, waktu: new Date().toISOString(), ...h });
        el.innerHTML = `<h2>Perubahan pemahaman</h2><p>Awal ${h.pre} → akhir ${h.post}. N-gain: ${h.gain === null ? '-' : h.gain.toFixed(2)} (${kategori(h.gain)})</p><ul>` +
          h.perKonsep.map(k => `<li>${k.konsep}: ${k.pre ? 'benar' : 'salah'} → ${k.post ? 'benar' : 'salah'}</li>`).join('') + '</ul>';
      });
    });
  }
  return { render, hitung, nGain };
})();
if (typeof module !== 'undefined') module.exports = Edukasi;
