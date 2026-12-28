// Tarif PNBP (prototipe). Cocokkan data/tariffs.json dengan peraturan yang berlaku.
const URL_TARIF = new URL('../../../data/tariffs.json', import.meta.url);
let cache = null;

export async function loadTarif() {
  if (!cache) {
    const res = await fetch(URL_TARIF);
    if (!res.ok) throw new Error(`Gagal memuat tarif (${res.status})`);
    cache = await res.json();
  }
  return structuredClone(cache);
}

// faktor: { lokasi: 2, hari: 3 } -> { min, maks } dalam rupiah. Estimasi, bukan tagihan.
export function estimate(tarif, faktor) {
  const pengali = tarif.faktor.reduce((hasil, nama) => {
    const n = Number(faktor?.[nama]);
    if (!Number.isInteger(n) || n < 1) throw new RangeError(`Jumlah ${nama} harus bilangan bulat minimal 1`);
    return hasil * n;
  }, 1);
  const min = tarif.min * pengali;
  const maks = tarif.maks * pengali;
  if (!Number.isSafeInteger(maks)) throw new RangeError('Jumlah terlalu besar');
  return { min, maks };
}
