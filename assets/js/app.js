'use strict';
/* ===== KONFIGURASI (nantinya dari database; cocokkan dengan peraturan PNBP berlaku) ===== */
const UNIT = { juwata:'✔ Stasiun Juwata', upt:'↗ Diteruskan ke UPT lain', belum:'✖ Belum tersedia' };
const L = ['lokasi','hari'];
// [nama, tarif | [min,maks], faktor pengali, unit]. UNIT DI SINI ASUMSI CONTOH: konfirmasi ke pembimbing.
const TARIF = [
  ['Cuaca acara/olahraga',100000,L,'juwata'], ['Data radar per 10 menit',70000,['data','lokasi'],'belum'],
  ['Klaim asuransi meteorologi',175000,L,'juwata'], ['Klaim asuransi gempa/petir',185000,L,'upt'],
  ['Rute pelayaran',250000,['rute','hari'],'juwata'], ['Cuaca pelabuhan',225000,L,'juwata'],
  ['Pengeboran lepas pantai',330000,['dokumen','lokasi','hari'],'belum'],
  ['Analisis hujan bulanan',65000,['buku'],'upt'], ['Prakiraan musim',230000,['buku'],'upt'],
  ['Peta kegempaan konstruksi',250000,['provinsi','tahun'],'upt'], ['Atlas iklim 30 tahun',1500000,['buku'],'upt'],
  ['Kajian teknis meteorologi',3750000,['lokasi'],'belum'], ['Analisis klimatologi',9500000,['lokasi'],'upt'],
  ['Kajian pendahuluan geofisika',12300000,['lokasi'],'upt'],
  ['Pengujian/kalibrasi',[50000,3040000],['unit'],'upt'], ['Sewa peralatan',[60000,600000],['satuan sewa'],'belum']
].map(([nama,tarif,faktor,unit]) => ({nama,tarif,faktor,unit}));
 
/* ===== DATA MOCK: ganti dengan API BMKG resmi yang diizinkan ===== */
const CUACA = { 'Tarakan':[29,'Berawan'], 'Bandara Juwata':[30,'Hujan ringan'], 'Pantai Amal':[28,'Cerah berawan'] };
const GEMPA = { m:'3,2', lokasi:'Contoh: laut timur Tarakan', waktu:'27 Des 2026, 08.15 WITA' };
const SUB = {
  cuaca:['Cuaca','Peta, peringatan dini, jalur mudik/wisata, potensi karhutla, prakiraan per jam dan 7 hari'],
  maritim:['Maritim & Penerbangan','Peta perairan, rob, Bandara Juwata, tinggi gelombang, pasang surut, rute'],
  iklim:['Iklim & Kualitas Udara','Awal musim, hari tanpa hujan, tren PM2.5, SO₂, NO₂, Ozon'],
  geofisika:['Geofisika & Tsunami','Gempa, status tsunami, tanda waktu, hilal']
};
 
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const waktu = () => new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Makassar'}).format(new Date()) + ' WITA';
const card = (cls,html) => `<section class="card ${cls}">${html}</section>`;
const badge = u => `<span class="badge ${u}">${UNIT[u]}</span>`;
let lokasi = 'Tarakan', pilihan = 0;
 
const pilihLokasi = () => `<label>Lokasi<select id="lokasi">${Object.keys(CUACA).map(k=>`<option ${k===lokasi?'selected':''}>${k}</option>`).join('')}</select></label>`;
const weatherCard = cls => card(cls,`<h2>Cuaca ${lokasi}</h2><p class="big">${CUACA[lokasi][0]} °C</p><p>☁ ${CUACA[lokasi][1]} (data simulasi)</p>${pilihLokasi()}<p>Ditampilkan: ${waktu()}</p>`);
const gempaCard = cls => card(cls,`<h2>Gempa terkini</h2><p class="big">M ${GEMPA.m}</p><p>${GEMPA.lokasi}<br>${GEMPA.waktu} (simulasi)</p><a href="#/informasi/geofisika">Lihat informasi geofisika</a>`);
const lacakForm = (lengkap) => `<form id="lacak"><div class="row"><label>Nomor tiket<input name="tiket" required placeholder="PTSP-2026-0001"></label>${lengkap?'<label>Email<input type="email" name="email" required></label>':''}<button>${lengkap?'Kirim OTP':'Lacak'}</button></div></form><div id="hasil" aria-live="polite"></div>`;
 
const HALAMAN = {
  '': () => `<h1>Pelayanan publik satu pintu</h1>${weatherCard('half')}${gempaCard('half')}` +
    [['Informasi Publik','Data rutin tanpa login','#/informasi','Lihat informasi'],
     ['Layanan Mahasiswa','Rp0, wajib verifikasi berkas','#/mahasiswa','Lihat layanan'],
     ['Katalog PTSP','Layanan berbayar (PNBP)','#/katalog','Buka katalog']]
    .map(([j,d,h,t])=>card('third soft',`<h2>${j}</h2><p>${d}</p><a class="btn" href="${h}">${t}</a>`)).join('') +
    card('',`<h2>Lacak cepat</h2>${lacakForm(false)}`),
  informasi: (sub) => {
    const k = SUB[sub] ? sub : 'cuaca';
    return `<h1>Informasi Publik</h1><nav class="tabs" aria-label="Sub-tab">${Object.entries(SUB).map(([id,[n]])=>`<a href="#/informasi/${id}" ${id===k?'aria-current="page"':''}>${n}</a>`).join('')}</nav>` +
      (k==='cuaca' ? weatherCard('side') : k==='geofisika' ? gempaCard('side') : card('side',`${pilihLokasi()}<p>Ditampilkan: ${waktu()}</p><p>ℹ Data ${lokasi} belum tersedia di prototipe.</p>`)) +
      card('wide soft',`<h2>${SUB[k][0]}</h2><p>Rencana isi: ${SUB[k][1]}.</p><p>Peta dan grafik menunggu sumber data resmi.</p><a class="btn" href="#/katalog">Butuh data resmi? Ajukan</a>`);
  },
  mahasiswa: () => `<h1>Layanan Mahasiswa (Rp0)</h1>` +
    [['Data Penelitian','Surat pengantar dan proposal (PDF, asumsi maks. 5 MB per berkas). Maks. 3 lokasi, rentang 5 tahun.'],['Magang/PKL','CV dan surat pengantar. Kuota per periode.'],['Bimbingan TA','Judul dan proposal wajib.'],['Kunjungan Edukasi','Surat permohonan. Sesuai jadwal stasiun.']]
    .map(([j,d])=>card('half',`<h2>${j}</h2><p>${d}</p><a class="btn" href="#/akun/ajukan">Ajukan</a>`)).join(''),
  katalog: () => `<h1>Katalog PTSP</h1>` +
    card('wide scroll',`<table><thead><tr><th>Layanan</th><th>Tarif</th><th>Pengali</th><th>Unit pelaksana (contoh)</th><th>Aksi</th></tr></thead><tbody>${TARIF.map((t,i)=>`<tr><td>${t.nama}</td><td>${[].concat(t.tarif).map(rp).join(' – ')}</td><td>${t.faktor.join(' × ')}</td><td>${badge(t.unit)}</td><td><button data-pilih="${i}">Hitung</button></td></tr>`).join('')}</tbody></table>`) +
    card('side soft',`<h2>Kalkulator estimasi</h2><label>Layanan<select id="layanan">${TARIF.map((t,i)=>`<option value="${i}" ${i===pilihan?'selected':''}>${t.nama}</option>`).join('')}</select></label><div id="faktor"></div><p class="big" id="total" aria-live="polite"></p><p id="unit"></p><p>ℹ Estimasi, bukan tagihan. Nilai final ditetapkan Admin.</p><a class="btn" id="ajukan" href="#/akun/ajukan">Ajukan ini</a>`),
  lacak: () => `<h1>Lacak Permohonan</h1>${card('',lacakForm(true))}`,
  panduan: () => `<h1>Panduan dan FAQ</h1>` + card('',`<p>Alur: pilih layanan, ajukan, verifikasi, bayar (jika PNBP), proses, pengesahan, unduh.</p><details><summary>Apa syarat data gratis?</summary><p>Mahasiswa dengan surat pengantar dan proposal, maks. 3 lokasi dan rentang 5 tahun.</p></details><details><summary>Bagaimana membayar kode billing?</summary><p>SIMPONI belum terintegrasi. Pembayaran di prototipe hanya simulasi.</p></details>`),
  masuk: () => `<h1>Masuk</h1>${card('','<p>Placeholder. Autentikasi dan hak akses per role harus diperiksa di server.</p>')}`,
  akun: () => `<h1>Akun pemohon</h1>${card('','<p>Placeholder tahap 2: Ringkasan, Ajukan, Permohonan Saya. Billing (SIMPONI) dan TTE masih akan disimulasikan.</p><a href="#/masuk">Masuk</a>')}`
};
 
function hitung() {
  const t = TARIF[pilihan];
  const inputs = [...document.querySelectorAll('#faktor input')];
  const valid = inputs.every(i => i.value && i.checkValidity());
  const n = inputs.reduce((a,i) => a * Number(i.value), 1);
  $('#total').textContent = valid ? [].concat(t.tarif).map(v => rp(v*n)).join(' – ') : 'Isi bilangan bulat minimal 1';
}
function kalkulator() {
  const t = TARIF[pilihan];
  $('#faktor').innerHTML = t.faktor.map(f=>`<label>Jumlah ${f}<input type="number" min="1" step="1" value="1"></label>`).join('');
  $('#unit').innerHTML = badge(t.unit);
  $('#ajukan').hidden = t.unit === 'belum';
  hitung();
}
function render(fokus) {
  const [page='', sub] = location.hash.replace(/^#\/?/,'').split('/');
  const key = Object.hasOwn(HALAMAN,page) ? page : '';
  $('#konten').innerHTML = HALAMAN[key](sub);
  document.querySelectorAll('header nav a, .bottom a').forEach(a => {
    const h = a.getAttribute('href').slice(2).split('/')[0];
    h === key ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current');
  });
  if (key === 'katalog') kalkulator();
  if (fokus) { $('#konten').focus(); scrollTo(0,0); }
}
 
$('#skip').addEventListener('click', e => { e.preventDefault(); $('#konten').focus(); });
document.addEventListener('input', e => { if (e.target.closest('#faktor')) hitung(); });
document.addEventListener('change', e => {
  if (e.target.id === 'lokasi') { lokasi = e.target.value; render(); $('#lokasi').focus(); }
  if (e.target.id === 'layanan') { pilihan = Number(e.target.value); kalkulator(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pilih]');
  if (b) { pilihan = Number(b.dataset.pilih); $('#layanan').value = pilihan; kalkulator(); $('#layanan').focus(); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'lacak') return;
  e.preventDefault();
  // MOCK: belum ada server, OTP tidak benar-benar dikirim dan status selalu contoh.
  const tiket = e.target.elements.tiket.value.trim().toUpperCase();
  const out = $('#hasil');
  if (!/^(PTSP|MHS)-\d{4}-\d{4}$/.test(tiket)) { out.innerHTML = '<p class="error">✖ Format tiket: PTSP-2026-0001 atau MHS-2026-0001.</p>'; return; }
  out.textContent = `⏳ Simulasi ${tiket}: Dikirim ✔, Verifikasi ✔, ${tiket.startsWith('MHS') ? 'Sedang Diproses' : 'Menunggu Pembayaran'}. Tidak ada OTP yang dikirim.`;
});
addEventListener('hashchange', () => render(true));
$('#alert').innerHTML = '<strong>⚠ SIMULASI peringatan dini:</strong> contoh hujan lebat di Tarakan. Bukan peringatan resmi BMKG. <a href="#/informasi/cuaca">Detail</a>';
render();


//ini update an gina2
//gina yg ngerjain
//janluo voicemail