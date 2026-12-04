import { KURUMLAR, olayKimligi } from "./duyuru.js";

const ALANLAR = ["id", "baslik", "kurum", "tur", "tarih", "saat", "kaynak_metin"];

export function arsivKayitlari(olaylar) {
  const kayitlar = new Map();
  for (const olay of olaylar) {
    const id = olayKimligi(olay);
    kayitlar.set(id, {
      id, baslik: olay.baslik, kurum: KURUMLAR.includes(olay.kurum) ? olay.kurum : null,
      tur: olay.tur, tarih: (olay.tur === "son_basvuru" && olay.bitis) || olay.baslangic,
      saat: olay.saat, kaynak_metin: olay.alinti ?? "",
    });
  }
  return [...kayitlar.values()];
}

export function arsivCsv(kayitlar) {
  const hucre = deger => `"${String(deger ?? "").replaceAll('"', '""')}"`;
  const satirlar = kayitlar.map(kayit => ALANLAR.map(alan => hucre(kayit[alan])).join(","));
  return "\uFEFF" + [ALANLAR.join(","), ...satirlar, ""].join("\r\n");
}
