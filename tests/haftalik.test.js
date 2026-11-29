import assert from "node:assert/strict";
import { test } from "node:test";
import { BOS_HAFTA, haftalikListe, haftaSatiri, haftalikMarkdown } from "../docs/lib/haftalik.js";
import { istanbulBugun } from "../docs/lib/takvim.js";

function olay(baslangic, tur = "diger", alanlar = {}) {
  return { baslangic, bitis: null, tur, kurum: "ÖSYM", baslik: "Örnek olay", ...alanlar };
}

test("Türkiye'de Pazar'dan Pazartesi'ye geçiş ve yıl sınırı", () => {
  const olaylar = [olay("2026-12-27"), olay("2026-12-28", "diger", { bitis: "2027-01-04" })];
  const pazar = istanbulBugun(new Date("2026-12-27T20:59:59Z"));
  const pazartesi = istanbulBugun(new Date("2026-12-27T21:00:00Z"));
  const once = haftalikListe(olaylar, 4, pazar);
  assert.equal(once[0].baslik, "Bu hafta (21–27 Aralık)");
  assert.equal(once[1].baslik, "Gelecek hafta (28 Aralık 2026–3 Ocak 2027)");
  assert.equal(once[0].satirlar[0].gun, "Pazar");
  const sonra = haftalikListe(olaylar, 4, pazartesi);
  assert.equal(sonra[0].baslik, "Bu hafta (28 Aralık 2026–3 Ocak 2027)");
  assert.equal(sonra[0].satirlar.length, 1);
  assert.match(haftaSatiri(sonra[0].satirlar[0]), /2026-12-28 – 2027-01-04 Pazartesi.*Bugün/);
  assert.equal(sonra[1].satirlar.length, 0);
  assert.equal(sonra.length, 4);
  assert.equal(haftalikListe([], undefined, pazartesi).length, 8);
  assert.equal(haftalikListe([], 16, pazartesi).length, 16);
});

test("hazırlık kuralları kendi gününe düşer ve aynı kurumun belgesi tekrar üretmez", () => {
  const olaylar = [
    olay("2027-01-11", "sinav"), olay("2027-01-08", "son_basvuru"),
    olay("2027-01-04", "odeme"), olay("2026-12-29", "sinav"),
    olay("2027-01-04", "sinav", { kurum: "AUZEF" }),
    olay("2027-01-03", "belge", { kurum: "AUZEF" }),
  ];
  const haftalar = haftalikListe(olaylar, 4, "2026-12-28");
  const hazirliklar = hafta => hafta.satirlar.filter(satir => satir.tur.startsWith("Hazırlık"))
    .map(satir => [satir.tarih, satir.baslik.split(" (")[0]]);
  assert.deepEqual(hazirliklar(haftalar[0]), [["2027-01-02", "Ödeme dekontunu sakla"]]);
  assert.deepEqual(hazirliklar(haftalar[1]), [
    ["2027-01-04", "Sınav giriş belgesini ve sınav yerini kontrol et"],
    ["2027-01-05", "Başvuruyu son güne bırakma; belgeleri hazırla"],
  ]);
  assert.equal(haftalar[0].satirlar.filter(satir => satir.tur === "Sınav giriş belgesi").length, 1);
});

test("Markdown hafta başlıklarını, satır bilgilerini ve boş hafta metnini içerir", () => {
  const haftalar = haftalikListe([olay("2026-12-03", "diger", { baslik: "<Örnek>\n*olay*" })], 4, "2026-12-01");
  const markdown = haftalikMarkdown(haftalar);
  assert.match(markdown, /^## Haftalık hatırlatma listesi\n\n### Bu hafta \(30 Kasım–6 Aralık\)/);
  assert.ok(markdown.includes(String.raw`- 2026-12-03 Perşembe · ÖSYM · \<Örnek\> \*olay\* · Diğer · 2 gün kaldı`));
  assert.ok(markdown.includes(`### Gelecek hafta (7–13 Aralık)\n\n${BOS_HAFTA}`));
});

test("başlamış ama bitmemiş aralık bu haftada kalır, son başvuru hatırlatması son güne göre", () => {
  const acik = olay("2026-11-20", "son_basvuru", { baslik: "Başvuru dönemi", bitis: "2026-12-14" });
  const [buHafta, sonraki] = haftalikListe([acik], 4, "2026-12-01");
  assert.ok(buHafta.satirlar.some(s => s.baslik === "Devam ediyor: Başvuru dönemi" && s.tarih === "2026-12-01"));
  assert.ok(sonraki.satirlar.some(s => s.tarih === "2026-12-11" && s.tur.startsWith("Hazırlık")));
  assert.equal(haftalikListe([olay("2026-11-20", "diger", { bitis: "2026-11-30" })], 4, "2026-12-01")
    .flatMap(h => h.satirlar).length, 0);
});
