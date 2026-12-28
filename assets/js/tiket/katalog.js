// 1B: katalog dan kalkulator. Helper di sini dipakai juga oleh form.js dan mahasiswa.js.
import { loadTarif, estimate } from './tarif.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const rp = n => 'Rp' + n.toLocaleString('id-ID');
export const rentang = ({ min, maks }) => min === maks ? rp(min) : `${rp(min)} – ${rp(maks)}`;
export const UNIT = { juwata: '✔ Stasiun Juwata', upt: '↗ Diteruskan ke UPT lain', belum: '✖ Belum tersedia' };
export const KUNCI_FAKTOR = 'ptsp.v1.faktor';

export default {
  render: () => `<h1>Katalog PTSP</h1>
    <section class="card wide scroll"><table><thead><tr><th>Layanan</th><th>Tarif</th><th>Pengali</th><th>Unit (asumsi)</th><th>Aksi</th></tr></thead><tbody id="daftar"><tr><td colspan="5">Memuat…</td></tr></tbody></table></section>
    <section class="card side soft"><h2>Kalkulator estimasi</h2><label>Layanan<select id="layanan"></select></label><div id="faktor"></div>
    <p class="big" id="total" aria-live="polite"></p><p id="unit"></p><p>ℹ Estimasi (simulasi), bukan tagihan.</p><a class="btn" id="ajukan" href="#/akun/ajukan">Ajukan ini</a></section>`,

  async mount(root, params, signal) {
    const $ = s => root.querySelector(s);
    let daftar;
    try { daftar = await loadTarif(); } catch (e) {
      if (!signal.aborted) $('#daftar').innerHTML = `<tr><td colspan="5" class="error">${esc(e.message)}</td></tr>`;
      return;
    }
    if (signal.aborted) return;
    $('#daftar').innerHTML = daftar.map(t => `<tr><td>${esc(t.nama)}</td><td>${rentang(t)}</td><td>${esc(t.faktor.join(' × '))}</td><td>${UNIT[t.unit]}</td><td><button type="button" data-id="${esc(t.id)}">Hitung</button></td></tr>`).join('');
    $('#layanan').innerHTML = daftar.map(t => `<option value="${esc(t.id)}">${esc(t.nama)}</option>`).join('');

    const terpilih = () => daftar.find(t => t.id === $('#layanan').value);
    const faktor = () => Object.fromEntries([...root.querySelectorAll('#faktor input')].map(i => [i.name, Number(i.value)]));
    function hitung() {
      const t = terpilih();
      let bisa = t.unit !== 'belum';
      try { $('#total').textContent = rentang(estimate(t, faktor())); }
      catch (e) { $('#total').textContent = e.message; bisa = false; }
      $('#ajukan').hidden = !bisa;
    }
    function ganti() {
      const t = terpilih();
      $('#faktor').innerHTML = t.faktor.map(f => `<label>Jumlah ${esc(f)}<input type="number" name="${esc(f)}" min="1" step="1" value="1"></label>`).join('');
      $('#unit').textContent = UNIT[t.unit];
      $('#ajukan').href = `#/akun/ajukan/PTSP/${t.id}`;
      hitung();
    }
    root.addEventListener('change', e => { if (e.target.id === 'layanan') ganti(); }, { signal });
    root.addEventListener('input', e => { if (e.target.closest('#faktor')) hitung(); }, { signal });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-id]');
      if (b) { $('#layanan').value = b.dataset.id; ganti(); $('#layanan').focus(); }
      if (e.target.id === 'ajukan') sessionStorage.setItem(KUNCI_FAKTOR, JSON.stringify({ id: terpilih().id, faktor: faktor() }));
    }, { signal });
    ganti();
  }
};
