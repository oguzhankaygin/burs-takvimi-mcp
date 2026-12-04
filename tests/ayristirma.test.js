import assert from "node:assert/strict";
import { test } from "node:test";
import { SINIR, claudeYaniti, duyuruAyikla } from "../docs/lib/duyuru.js";
import { duyuruKarsilastir, karsilastirmaYaniti } from "../docs/lib/karsilastir.js";

test("100 KB kötü niyetli metin ve yanıtlar 200 ms içinde ayrıştırılır", () => {
  const bugun = "2027-03-01";
  for (const [ad, metin] of [
    ["boşluksuz dizi", "a".repeat(SINIR)],
    ["iç içe nesneler", '{"a":'.repeat(19_999).padEnd(SINIR - 1) + "}"],
    ["tire satırları", "-\n".repeat(50_000)],
    ["binlerce tarih", "ÖSYM sınavı YKS 2027-03-20\n".repeat(3_500).padEnd(SINIR)],
    ["derin girinti", "14".padEnd(SINIR - 12) + " Mart 2027. "],
  ]) {
    const kaynak = { metin };
    const ayristir = () => {
      duyuruAyikla(metin, bugun, bugun);
      claudeYaniti(metin, metin, bugun);
      duyuruKarsilastir(kaynak, kaynak, bugun, bugun);
      karsilastirmaYaniti(metin, kaynak, kaynak, bugun);
    };
    ayristir();
    const baslangic = performance.now();
    ayristir();
    const gecen = performance.now() - baslangic;
    assert.ok(gecen < 200, `${ad} ${gecen.toFixed(1)} ms sürdü`);
  }
});
