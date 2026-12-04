import { SINIR, TURLER } from "./duyuru.js";
import { duyuruKarsilastir, kaynakIpucu, kaynakOnerisi, karsilastirmaIstemi, karsilastirmaYaniti } from "./karsilastir.js";

const ORNEKLER = [
  { ad: "Örnek burs vakfı", adres: "https://vakif.example",
    metin: "Örnek: Çamışığı Eğitim Vakfı bursu için son başvuru 18 Aralık 2027 saat 17.00.\nÖrnek: Çamışığı Eğitim Vakfı burs sonuçları 27 Aralık 2027." },
  { ad: "Örnek öğrenci haberleri", adres: "https://haber.example",
    metin: "Örnek: Çamışığı Eğitim Vakfı bursu için son başvuru 20 Aralık 2027 saat 23.59.\nÖrnek: Çamışığı Eğitim Vakfı burs sonuçları 27 Aralık 2027." },
];

function olayTarafi(olay, kaynak) {
  return {
    kaynak,
    tarih: [olay.baslangic, olay.bitis].filter(Boolean).join(" – ") + (olay.saat ? " " + olay.saat : ""),
    alinti: olay.alinti,
    not: olay.not,
  };
}

const markdownMetni = metin => metin.replace(/[\r\n]+/g, " ").replace(/[\\`*_{}\[\]<>()#+!|~&]/g, "\\$&");

export function karsilastirmaArayuzu(bolum, ekle, panoyaKopyala, elleKopyala) {
  function dugme(ebeveyn, ad, kimlik) {
    return Object.assign(ekle(ebeveyn, "button", ad), { type: "button", id: kimlik });
  }

  function metinAlani(ebeveyn, etiket, kimlik, ozellikler) {
    const label = ekle(ebeveyn, "label", etiket);
    return Object.assign(ekle(label, "textarea", ""), { id: kimlik, rows: 5, ...ozellikler });
  }

  function giris(ebeveyn, etiket, kimlik, ozellikler) {
    const label = ekle(ebeveyn, "label", etiket);
    return Object.assign(ekle(label, "input", ""), { id: kimlik, ...ozellikler });
  }

  const filtreler = ekle(bolum, "div", "", "filtreler");
  const alanlar = ["a", "b"].map(harf => {
    const grup = ekle(filtreler, "fieldset", "");
    ekle(grup, "legend", harf.toUpperCase() + " kaynağı");
    return {
      ad: giris(grup, "Kaynak adı", harf + "-ad", { maxLength: 120 }),
      adres: giris(grup, "Kaynak adresi (isteğe bağlı)", harf + "-adres", { type: "url", maxLength: 2048 }),
      metin: metinAlani(grup, "Duyuru metni", harf + "-metin", { maxLength: SINIR, required: true }),
    };
  });

  const islemler = ekle(bolum, "div", "", "islemler");
  const calistir = dugme(islemler, "Karşılaştır", "karsilastir-calistir");
  const ornek = dugme(islemler, "Örnekle doldur", "karsilastir-ornek");
  const claudeAc = dugme(islemler, "Claude’da aç", "karsilastir-claude");
  const istem = metinAlani(bolum, "Claude’a yapıştırmak için istemi kopyala", "karsilastir-istem", { readOnly: true });
  istem.parentElement.hidden = true;

  const cevap = ekle(bolum, "details", "", "duyuru-blok");
  ekle(cevap, "summary", "Claude’un yanıtını yapıştır");
  const yanit = metinAlani(cevap, "Claude yanıtı", "karsilastir-yanit", { maxLength: SINIR });
  const aktar = dugme(cevap, "Yanıtı kontrol et", "karsilastir-aktar");
  const durum = ekle(bolum, "p", "");
  durum.setAttribute("role", "status");
  const sonuclar = Object.assign(ekle(bolum, "div", ""), { id: "karsilastir-sonuclar", tabIndex: -1, hidden: true });
  const kopyala = dugme(bolum, "Markdown olarak kopyala", "karsilastir-kopyala");
  kopyala.hidden = true;
  const markdownAlan = metinAlani(bolum, "Sonuçları elle kopyala", "karsilastir-markdown", { readOnly: true });
  markdownAlan.parentElement.hidden = true;

  let yerel;
  let claude;
  let markdown = "";
  let surum = 0;

  function kopyaAlaniniTemizle(alan) {
    alan.value = "";
    alan.parentElement.hidden = true;
  }

  function sonuclariTemizle() {
    surum++;
    yerel = claude = null;
    markdown = "";
    sonuclar.replaceChildren();
    sonuclar.hidden = kopyala.hidden = true;
    kopyaAlaniniTemizle(istem);
    kopyaAlaniniTemizle(markdownAlan);
    durum.textContent = "";
  }

  function kaynaklariOku() {
    const eksik = alanlar.find(({ metin }) => !metin.value.trim() || metin.value.length > SINIR);
    if (eksik) {
      durum.textContent = "Her kaynak için en fazla 100.000 karakterlik bir duyuru metni gir.";
      eksik.metin.focus();
      return null;
    }
    return alanlar.map(({ ad, adres, metin }, i) => ({
      ad: ad.value.trim() || (i ? "B kaynağı" : "A kaynağı"), adres: adres.value.trim(), metin: metin.value,
    }));
  }

  function goster([a, b]) {
    surum++;
    kopyaAlaniniTemizle(markdownAlan);
    sonuclar.replaceChildren();
    const satirlar = ["# Duyuru karşılaştırması"];

    function yazi(ebeveyn, metin) {
      ekle(ebeveyn, "p", metin);
      satirlar.push("", markdownMetni(metin));
    }

    function grup(baslik, kayitlar, vurgulu = false) {
      ekle(sonuclar, "h3", baslik);
      satirlar.push("", "## " + baslik);
      if (!kayitlar.length) yazi(sonuclar, "Olay bulunamadı.");
      for (const { konu, taraflar, aciklama } of kayitlar) {
        const kart = ekle(sonuclar, "div", "", "karsilastirma-karti" + (vurgulu ? " supheli" : ""));
        ekle(kart, "h4", konu);
        satirlar.push("", "### " + markdownMetni(konu));
        for (const { kaynak, tarih, alinti, not } of taraflar) {
          yazi(kart, [kaynak.ad, tarih, kaynakIpucu(kaynak.adres), not].filter(Boolean).join(" · "));
          ekle(kart, "blockquote", alinti);
          satirlar.push("", ...alinti.split(/\r\n?|\n/).map(satir => "> " + markdownMetni(satir)));
        }
        if (aciklama) yazi(kart, aciklama);
      }
      if (vurgulu && kayitlar.length) yazi(sonuclar, kaynakOnerisi(a, b));
    }

    function olayKarti(cift) {
      const olay = cift.a ?? cift.b;
      return {
        konu: [olay.kurum, TURLER[olay.tur]].filter(Boolean).join(" · "),
        taraflar: [cift.a && olayTarafi(cift.a, a), cift.b && olayTarafi(cift.b, b)].filter(Boolean),
      };
    }

    if (yerel) {
      grup("Çelişen tarihler", yerel.celisen.map(olayKarti), true);
      grup("Aynı tarihler", yerel.ayni.map(olayKarti));
      const kalanBaslik = yerel.aramaSinirlandi ? "Eşleşmesi belirlenemeyen olaylar" : "Yalnız bir kaynakta olanlar";
      grup(kalanBaslik, [...yerel.yalnizA, ...yerel.yalnizB].map(olayKarti));
    }
    if (claude) {
      grup("Claude’un işaretlediği çelişkiler", claude.celiskiler.map(madde => ({
        konu: madde.konu, aciklama: madde.aciklama,
        taraflar: [
          { kaynak: a, tarih: madde.a_tarih, alinti: madde.a_alinti },
          { kaynak: b, tarih: madde.b_tarih, alinti: madde.b_alinti },
        ],
      })), true);
      if (claude.dogrulanacaklar.length) {
        const baslik = "Claude’a göre kontrol edilecekler";
        ekle(sonuclar, "h3", baslik);
        satirlar.push("", "## " + baslik);
        const liste = ekle(sonuclar, "ul", "");
        for (const madde of claude.dogrulanacaklar) {
          ekle(liste, "li", madde);
          satirlar.push("- " + markdownMetni(madde));
        }
      }
    }
    markdown = satirlar.join("\n") + "\n";
    sonuclar.hidden = kopyala.hidden = false;
    sonuclar.focus();
  }

  bolum.addEventListener("input", olay => {
    if (alanlar.some(grup => Object.values(grup).includes(olay.target))) sonuclariTemizle();
  });
  ornek.addEventListener("click", () => {
    sonuclariTemizle();
    yanit.value = "";
    alanlar.forEach((grup, i) => {
      for (const [alan, girdi] of Object.entries(grup)) girdi.value = ORNEKLER[i][alan];
    });
    durum.textContent = "Kurgusal örnekler dolduruldu.";
    alanlar[0].metin.focus();
  });
  calistir.addEventListener("click", () => {
    const kaynaklar = kaynaklariOku();
    if (!kaynaklar) return;
    yerel = duyuruKarsilastir(...kaynaklar);
    const kalan = yerel.yalnizA.length + yerel.yalnizB.length;
    const kalanEtiketi = yerel.aramaSinirlandi ? "eşleşmesi belirlenemeyen olay" : "tek kaynaklı olay";
    durum.textContent = `${yerel.celisen.length} çelişki, ${yerel.ayni.length} eşleşme, ${kalan} ${kalanEtiketi} bulundu.`;
    if (yerel.aramaSinirlandi) {
      durum.textContent += " Benzer başlık araması sınıra ulaştı. Kalan olayları karşılaştırmak için metinleri böl.";
    }
    goster(kaynaklar);
  });
  claudeAc.addEventListener("click", async () => {
    const kaynaklar = kaynaklariOku();
    if (!kaynaklar) return;
    const sira = ++surum;
    const metin = karsilastirmaIstemi(...kaynaklar);
    kopyaAlaniniTemizle(istem);
    const kopyalandi = await panoyaKopyala(metin, true);
    if (sira !== surum) return;
    durum.textContent = kopyalandi ? "İstem panoya kopyalandı. Claude’a yapıştırabilirsin."
      : "Panoya otomatik kopyalanamadı.";
    if (!kopyalandi) elleKopyala(istem, metin);
  });
  aktar.addEventListener("click", () => {
    const kaynaklar = kaynaklariOku();
    if (!kaynaklar) return;
    const sonuc = karsilastirmaYaniti(yanit.value, ...kaynaklar);
    if (!sonuc) {
      durum.textContent = "Geçerli bir Claude JSON yanıtı bulunamadı. Sınır 100.000 karakter.";
      yanit.focus();
      return;
    }
    claude = sonuc;
    durum.textContent = `${sonuc.celiskiler.length} çelişki gösteriliyor. ${sonuc.atilan} geçersiz madde atlandı.`;
    goster(kaynaklar);
  });
  kopyala.addEventListener("click", async () => {
    const sira = ++surum;
    const kopyalandi = await panoyaKopyala(markdown);
    if (sira !== surum) return;
    durum.textContent = kopyalandi ? "Sonuçlar Markdown olarak kopyalandı." : "Panoya otomatik kopyalanamadı.";
    if (kopyalandi) kopyaAlaniniTemizle(markdownAlan);
    else elleKopyala(markdownAlan, markdown);
  });

  return () => {
    for (const grup of alanlar) for (const alan of Object.values(grup)) alan.value = "";
    yanit.value = "";
    sonuclariTemizle();
  };
}
