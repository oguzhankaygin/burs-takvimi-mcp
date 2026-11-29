import { KURUMLAR, TURLER } from "./duyuru.js";
import { istanbulBugun } from "./takvim.js";

const GUN = 86400000;
const AYLAR = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(" ");
const GUNLER = "Pazar Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi".split(" ");
const HAZIRLIK = {
  sinav: [7, "Sınav giriş belgesini ve sınav yerini kontrol et"],
  son_basvuru: [3, "Başvuruyu son güne bırakma; belgeleri hazırla"],
  odeme: [2, "Ödeme dekontunu sakla"],
};
export const BOS_HAFTA = "Bu hafta kayıtlı tarih yok";

function aralik(ilk, son) {
  const a = new Date(ilk);
  const b = new Date(son);
  const yilA = a.getUTCFullYear();
  const yilB = b.getUTCFullYear();
  const ayA = a.getUTCMonth();
  const ayB = b.getUTCMonth();
  const gunA = a.getUTCDate();
  const gunB = b.getUTCDate();
  if (yilA !== yilB) return `${gunA} ${AYLAR[ayA]} ${yilA}–${gunB} ${AYLAR[ayB]} ${yilB}`;
  if (ayA !== ayB) return `${gunA} ${AYLAR[ayA]}–${gunB} ${AYLAR[ayB]}`;
  return `${gunA}–${gunB} ${AYLAR[ayB]}`;
}

export function haftalikListe(olaylar, haftaSayisi = 8, bugun = istanbulBugun()) {
  // ISO takvim günlerini UTC'de sayıya çevir. Yerel saati yalnızca bugünü seçerken kullan.
  const simdi = Date.parse(bugun);
  const pazartesi = simdi - (new Date(simdi).getUTCDay() + 6) % 7 * GUN;
  const haftalar = Array.from({ length: [4, 8, 16].includes(haftaSayisi) ? haftaSayisi : 8 }, (_, i) => {
    const ilk = pazartesi + i * 7 * GUN;
    const tarih = aralik(ilk, ilk + 6 * GUN);
    const ad = ["Bu hafta", "Gelecek hafta"][i];
    return { baslik: ad ? `${ad} (${tarih})` : tarih, satirlar: [] };
  });
  const belgeKurumlari = new Set(olaylar.filter(olay => olay.tur === "belge").map(olay => olay.kurum));

  function ekle(olay, zaman, hatirlatma) {
    if (!Number.isFinite(zaman) || zaman < simdi) return;
    const hafta = haftalar[Math.floor((zaman - pazartesi) / (7 * GUN))];
    if (!hafta) return;
    hafta.satirlar.push({
      tarih: new Date(zaman).toISOString().slice(0, 10),
      gun: GUNLER[new Date(zaman).getUTCDay()],
      bitis: hatirlatma ? null : olay.bitis,
      kurum: KURUMLAR.includes(olay.kurum) ? olay.kurum : null,
      baslik: hatirlatma ? `${hatirlatma} (${olay.baslik})` : olay.devam ? `Devam ediyor: ${olay.baslik}` : olay.baslik,
      tur: hatirlatma ? `Hazırlık · ${TURLER[olay.tur]}` : TURLER[olay.tur],
      kalanGun: (zaman - simdi) / GUN,
    });
  }

  for (const olay of olaylar) {
    const zaman = Date.parse(olay.baslangic);
    const bitis = olay.bitis ? Date.parse(olay.bitis) : NaN;
    // Başlamış ama bitmemiş aralıklar (ör. açık başvuru dönemi) bu haftada "devam ediyor" olarak kalır.
    if (zaman < simdi && bitis >= simdi) ekle({ ...olay, devam: true }, simdi);
    else ekle(olay, zaman);
    if (!Object.hasOwn(HAZIRLIK, olay.tur)) continue;
    if (olay.tur === "sinav" && olay.kurum && belgeKurumlari.has(olay.kurum)) continue;
    const [gun, metin] = HAZIRLIK[olay.tur];
    // Son başvuru aralığında hatırlatma son güne göre hesaplanır.
    const hedef = olay.tur === "son_basvuru" && Number.isFinite(bitis) ? bitis : zaman;
    ekle(olay, hedef - gun * GUN, metin);
  }
  for (const hafta of haftalar) hafta.satirlar.sort((a, b) => a.kalanGun - b.kalanGun);
  return haftalar;
}

export function haftaSatiri(satir) {
  const bitis = satir.bitis && satir.bitis !== satir.tarih ? ` – ${satir.bitis}` : "";
  const kalan = satir.kalanGun ? `${satir.kalanGun} gün kaldı` : "Bugün";
  return `${satir.tarih}${bitis} ${satir.gun} · ${satir.kurum ?? "Diğer/bilinmiyor"} · ${satir.baslik} · ${satir.tur} · ${kalan}`;
}

export function haftalikMarkdown(haftalar) {
  const kacir = metin => metin.replace(/\s+/g, " ").replace(/[\\*_`\[\]<>~&|]/g, "\\$&");
  return ["## Haftalık hatırlatma listesi", ...haftalar.map(({ baslik, satirlar }) =>
    [`### ${baslik}`, "", ...(satirlar.length ? satirlar.map(satir => `- ${kacir(haftaSatiri(satir))}`) : [BOS_HAFTA])]
      .join("\n"))].join("\n\n");
}
