import { GIDER_TURLERI, KALEM_SINIRI, TUTAR_SINIRI, butceHesapla, butceOzeti, butceCsv, butceDonemCsv, butceIcs, butceMarkdown, butceIstemi, butceYaniti, giderAcigiYaz, kalemGecerli, degisiklikEkle, ondalikOku, paraYaz } from "../lib/butce.js";
import { SINIR } from "../lib/duyuru.js";
import { istanbulBugun } from "../lib/takvim.js";

export async function butceyiKur(bul, ekle, indir, depoyuOku, sakla, panoyaKopyala, elleKopyala) {
  const panel = bul("butce-panel");
  const yukleme = bul("butce-yukleme");
  yukleme.textContent = "Bütçe yükleniyor…";
  const yanit = await fetch(new URL("./butce.html", import.meta.url));
  if (!yanit.ok) throw new Error("Bütçe yüklenemedi");
  // Yalnızca uygulamayla birlikte dağıtılan sabit form belgesini ayrıştır.
  const belge = new DOMParser().parseFromString(await yanit.text(), "text/html");
  panel.replaceChildren(...belge.body.children);
  try {
    const arayuz = butceArayuzu(bul, ekle, indir, depoyuOku(), sakla, panoyaKopyala, elleKopyala);
    const stil = ekle(document.head, "link", "");
    stil.rel = "stylesheet";
    stil.href = new URL("./butce.css", import.meta.url).href;
    return arayuz;
  } catch (hata) {
    panel.replaceChildren(yukleme);
    throw hata;
  }
}

function butceArayuzu(bul, ekle, indir, depo, sakla, panoyaKopyala, elleKopyala) {
  const alan = id => bul("butce-" + id);
  const onay = bul("duyuru-onay");
  const form = alan("kalem");
  const degisiklikFormu = alan("degisiklik");
  const durum = alan("islem");
  const kalemler = new Map((Array.isArray(depo?.kalemler) ? depo.kalemler.slice(0, KALEM_SINIRI) : [])
    .filter(kalemGecerli).map(k => [k.id, k]));
  let bakiye = Number.isSafeInteger(depo?.bakiye) && Math.abs(depo.bakiye) <= TUTAR_SINIRI ? depo.bakiye : 0;
  let sure = [1, 2, 3].includes(depo?.sure) ? depo.sure : 1;
  let duzenlenen = null;
  let degisen = null;
  let sonrakiId = 0;
  let kopyaSirasi = 0;
  let ciktiSirasi = 0;
  const girdiYaz = kurus => (kurus / 100).toFixed(2).replace(".", ",");
  const adlar = () => [...kalemler.values()].map(k => k.ad);
  const hesap = () => butceHesapla([...kalemler.values()], bakiye, sure);
  alan("bakiye").value = bakiye ? girdiYaz(bakiye) : "";
  alan("sure").value = sure;
  for (const [deger, metin] of Object.entries(GIDER_TURLERI)) {
    ekle(alan("tur"), "option", metin).value = deger;
  }

  function onayGoster() {
    alan("onay").checked = onay.checked;
    alan("depo-durum").textContent = bul("duyuru-depo-durum").textContent;
  }

  onay.addEventListener("change", onayGoster);
  alan("onay").addEventListener("change", () => {
    onay.checked = alan("onay").checked;
    onay.dispatchEvent(new Event("change"));
  });
  alan("sil").addEventListener("click", () => {
    bul("duyuru-sil").click();
    onayGoster();
  });
  onayGoster();

  function saklaVeGoster(mesaj) {
    durum.textContent = sakla() ? mesaj : `${mesaj} Tarayıcı depolamasına kaydedilemedi.`;
    goster();
    if (mesaj) kalemleriGoster();
  }

  function alanlariGoster() {
    const tek = alan("tekrar").value === "tek";
    alan("gun-etiket").hidden = tek;
    alan("gun").disabled = tek;
    alan("tarih-etiket").hidden = !tek;
    alan("tarih").disabled = !tek;
    alan("tur-etiket").hidden = alan("yon").value !== "gider";
  }

  function formuDoldur(k = {}, id = null) {
    form.reset();
    duzenlenen = id;
    alan("ad").value = k.ad ?? "";
    alan("tutar").value = k.tutar === undefined ? "" : girdiYaz(k.tutar);
    alan("yon").value = k.yon ?? "gelir";
    alan("tur").value = k.tur ?? "kira";
    alan("tekrar").value = k.tekrar ?? "aylik";
    alan("gun").value = k.gun ?? "";
    alan("tarih").value = k.tarih ?? "";
    alan("iptal").hidden = !id && !k.ad;
    const islem = id ? "Kalemi düzenle" : "Kalem ekle";
    alan("kalem-baslik").textContent = islem;
    alan("kaydet").textContent = id ? "Kalemi kaydet" : islem;
    alanlariGoster();
  }

  for (const id of ["yon", "tekrar"]) alan(id).addEventListener("change", alanlariGoster);
  alan("iptal").addEventListener("click", () => {
    formuDoldur();
    alan("ad").focus();
  });

  function idOlustur() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    let id;
    do id = `${Date.now()}-${sonrakiId++}`; while (kalemler.has(id));
    return id;
  }

  form.addEventListener("submit", olay => {
    olay.preventDefault();
    const eski = kalemler.get(duzenlenen);
    const kalem = {
      id: duzenlenen ?? idOlustur(),
      ad: alan("ad").value.trim(),
      tutar: ondalikOku(alan("tutar").value),
      yon: alan("yon").value,
      tur: alan("tur").value,
      tekrar: alan("tekrar").value,
      gun: alan("gun").valueAsNumber,
      tarih: alan("tarih").value,
      degisiklikler: eski?.degisiklikler ?? [],
    };
    if (!kalemGecerli(kalem)) {
      durum.textContent = "Adı, tutarı ve tarihi kontrol et. Tutar sıfır veya pozitif olmalı ve en fazla iki ondalık basamak içermeli.";
      return;
    }
    if (!eski && kalemler.size >= KALEM_SINIRI) {
      durum.textContent = `En fazla ${KALEM_SINIRI} kalem ekleyebilirsin.`;
      return;
    }
    kalemler.set(kalem.id, kalem);
    formuDoldur();
    saklaVeGoster(eski ? "Kalem güncellendi." : "Kalem eklendi.");
    alan("ad").focus();
  });

  alan("bakiye").addEventListener("input", () => {
    const metin = alan("bakiye").value;
    const tutar = metin.trim() ? ondalikOku(metin) : 0;
    alan("bakiye").setAttribute("aria-invalid", String(tutar === null));
    if (tutar === null) {
      durum.textContent = "Geçerli bir bakiye gir. Örnek 125,50 TL. Hesap son geçerli bakiyeyi kullanıyor.";
      return;
    }
    bakiye = tutar;
    saklaVeGoster("");
  });
  alan("sure").addEventListener("change", () => {
    sure = Number(alan("sure").value);
    saklaVeGoster("");
  });

  const degisimYaz = ({ tur, deger }) => tur === "yuzde" ? `%${girdiYaz(deger)}` : paraYaz(deger);
  function degisiklikDoldur(kalem, degisiklik) {
    degisen = kalem.id;
    degisiklikFormu.hidden = false;
    alan("degisiklik-baslik").textContent = `${kalem.ad} için tutar değişikliği`;
    alan("degisiklik-tur").value = degisiklik?.tur ?? "yeni_tutar";
    alan("deger").value = degisiklik ? girdiYaz(degisiklik.deger) : "";
    alan("baslangic").value = degisiklik?.tarih ?? istanbulBugun();
    alan("deger").focus();
  }

  function dugme(ebeveyn, ad, islem, aciklama) {
    const sonuc = ekle(ebeveyn, "button", ad);
    sonuc.type = "button";
    if (aciklama) sonuc.setAttribute("aria-label", aciklama);
    sonuc.addEventListener("click", islem);
    return sonuc;
  }

  function degisiklikKapat() {
    degisen = null;
    degisiklikFormu.reset();
    degisiklikFormu.hidden = true;
  }

  alan("degisiklik-iptal").addEventListener("click", () => {
    degisiklikKapat();
    alan("ad").focus();
  });

  function degisiklikUygula(kalem, degisiklik) {
    const yeni = degisiklikEkle(kalem, degisiklik);
    if (!yeni) return false;
    kalemler.set(kalem.id, yeni);
    if (degisen === kalem.id) degisiklikKapat();
    saklaVeGoster(`${kalem.ad} için tutar değişikliği kaydedildi.`);
    return true;
  }

  degisiklikFormu.addEventListener("submit", olay => {
    olay.preventDefault();
    const kaydedildi = degisiklikUygula(kalemler.get(degisen), {
      tur: alan("degisiklik-tur").value,
      deger: ondalikOku(alan("deger").value),
      tarih: alan("baslangic").value,
    });
    if (kaydedildi) alan("ad").focus();
    else durum.textContent = "Değeri ve tarihi kontrol et. Yüzde değişim en az −100 olmalı.";
  });

  function kalemleriGoster() {
    const liste = alan("kalemler");
    liste.replaceChildren();
    for (const k of kalemler.values()) {
      const kart = ekle(liste, "li", "");
      ekle(kart, "strong", k.ad);
      const tekrar = k.tekrar === "aylik" ? `Her ayın ${k.gun}. günü` : k.tarih;
      ekle(kart, "p", [k.yon === "gelir" ? "Gelir" : GIDER_TURLERI[k.tur], paraYaz(k.tutar), tekrar].join(" · "));
      const islemler = ekle(kart, "div", "", "islemler");
      dugme(islemler, "Düzenle", () => {
        formuDoldur(k, k.id);
        alan("ad").focus();
      }, `${k.ad} kalemini düzenle`);
      dugme(islemler, "Zam / değişiklik uygula", () => degisiklikDoldur(k), `Zam / değişiklik uygula: ${k.ad}`);
      dugme(islemler, "Sil", () => {
        kalemler.delete(k.id);
        if (duzenlenen === k.id) formuDoldur();
        if (degisen === k.id) degisiklikKapat();
        saklaVeGoster("Kalem silindi.");
        alan("ad").focus();
      }, `${k.ad} kalemini sil`);
      for (const d of k.degisiklikler ?? []) {
        const satir = ekle(kart, "div", "", "islemler");
        ekle(satir, "span", `${d.tarih} tarihinden itibaren ${degisimYaz(d)}`);
        dugme(satir, "Değişikliği sil", () => {
          const yeni = { ...k, degisiklikler: k.degisiklikler.filter(oge => oge !== d) };
          if (!kalemGecerli(yeni)) {
            durum.textContent = "Sonraki değişiklikler tutar sınırını aşıyor. Önce sonraki değişikliği düzenle.";
            return;
          }
          kalemler.set(k.id, yeni);
          if (degisen === k.id) degisiklikKapat();
          saklaVeGoster("Tutar değişikliği silindi.");
          alan("ad").focus();
        }, `${k.ad} için ${d.tarih} tarihli değişikliği sil`);
      }
    }
  }

  function tabloSatiri(govde, hucreler) {
    const satir = ekle(govde, "tr", "");
    satir.setAttribute("role", "row");
    for (const [etiket, metin] of hucreler) {
      const hucre = ekle(satir, "td", "");
      hucre.setAttribute("role", "cell");
      ekle(hucre, "span", etiket, "butce-hucre-etiketi").setAttribute("aria-hidden", "true");
      ekle(hucre, "span", metin);
    }
  }

  function goster() {
    const sonuc = hesap();
    const { donemler, gunler } = sonuc;
    alan("ozet").textContent = butceOzeti(sonuc);
    const donemGovde = alan("donemler");
    const gunGovde = alan("gunler");
    const aciklar = alan("aciklar");
    for (const eleman of [donemGovde, gunGovde, aciklar]) eleman.replaceChildren();
    for (const d of donemler) {
      tabloSatiri(donemGovde, [
        ["Dönem", `${d.baslangic} – ${d.son}`],
        ["Sonraki gelir", d.sonraki ? `${d.sonraki} · ${d.gun} gün · ${d.gelirAdlari.join(", ")}` : "Seçilen sürede yok"],
        ["Sabit giderlerden sonra", paraYaz(d.kalan)],
        ["Günlük harcanabilir", paraYaz(Math.max(0, d.gunluk))],
      ]);
      for (const acik of d.odenemeyenler) ekle(aciklar, "li", giderAcigiYaz(acik, d));
    }
    aciklar.hidden = !aciklar.childElementCount;
    for (const g of gunler) {
      tabloSatiri(gunGovde, [
        ["Tarih", g.tarih], ["Gelir", paraYaz(g.gelir)], ["Gider", paraYaz(g.gider)], ["Bakiye", paraYaz(g.bakiye)],
      ]);
    }
    alan("ics").disabled = !gunler.some(g => g.giderler.length);
  }

  alan("ics").addEventListener("click", () => indir(butceIcs(hesap()), "butce-giderleri.ics"));
  alan("donem-csv").addEventListener("click", () => indir(butceDonemCsv(hesap()), "butce-donemleri.csv", "text/csv"));
  alan("csv").addEventListener("click", () => indir(butceCsv(hesap()), "butce-nakit-akisi.csv", "text/csv"));
  alan("md").addEventListener("click", async () => {
    const sira = ++ciktiSirasi;
    const metin = butceMarkdown(hesap());
    const kopyalandi = await panoyaKopyala(metin);
    if (sira !== ciktiSirasi) return;
    alan("md-kopya").parentElement.hidden = kopyalandi;
    alan("cikti-durum").textContent = kopyalandi ? "Özet kopyalandı." : "Panoya otomatik kopyalanamadı.";
    if (!kopyalandi) elleKopyala(alan("md-kopya"), metin);
  });

  function onerileriTemizle() {
    kopyaSirasi++;
    alan("oneriler").replaceChildren();
    alan("yanit-durum").textContent = "";
    alan("kopya-durum").textContent = "";
    alan("istem").value = "";
    alan("istem").parentElement.hidden = true;
  }
  alan("haber").addEventListener("input", onerileriTemizle);
  alan("yanit").addEventListener("input", () => {
    alan("oneriler").replaceChildren();
    alan("yanit-durum").textContent = "";
  });
  alan("claude").addEventListener("click", async () => {
    const haber = alan("haber").value;
    if (!haber.trim() || haber.length > SINIR) {
      alan("kopya-durum").textContent = "En fazla 100.000 karakterlik bir haber metni gir.";
      alan("haber").focus();
      return;
    }
    const sira = ++kopyaSirasi;
    const istem = butceIstemi(haber, adlar());
    const kopyalandi = await panoyaKopyala(istem, true);
    if (sira !== kopyaSirasi) return;
    alan("istem").parentElement.hidden = kopyalandi;
    alan("kopya-durum").textContent = kopyalandi ? "İstem kopyalandı. Claude’a yapıştırabilirsin." : "Panoya otomatik kopyalanamadı.";
    if (!kopyalandi) elleKopyala(alan("istem"), istem);
  });

  alan("onizle").addEventListener("click", () => {
    const sonuc = butceYaniti(alan("yanit").value, alan("haber").value, adlar());
    const liste = alan("oneriler");
    const yanitDurum = alan("yanit-durum");
    liste.replaceChildren();
    if (!sonuc) {
      yanitDurum.textContent = "Haber metnini ve Claude’un JSON yanıtını kontrol et. Her alan en fazla 100.000 karakter olabilir.";
      return;
    }
    yanitDurum.textContent = `${sonuc.degisiklikler.length} öneri bulundu. ${sonuc.atilan} geçersiz öneri atlandı.`;
    for (const d of sonuc.degisiklikler) {
      const kart = ekle(liste, "li", "");
      ekle(kart, "strong", d.ad);
      ekle(kart, "p", [d.tarih, d.tur === "yeni_kalem" ? "Yeni gelir" : "Tutar değişikliği", degisimYaz(d)].join(" · "));
      ekle(kart, "blockquote", d.alinti);
      const uygula = dugme(kart, "Uygula", () => {
        const eslesen = [...kalemler.values()].filter(k => k.ad.toLocaleLowerCase("tr") === d.ad.toLocaleLowerCase("tr"));
        if (d.tur === "yeni_kalem" && !eslesen.length) {
          formuDoldur({ ad: d.ad, tutar: d.deger, tekrar: "tek", tarih: d.tarih });
          durum.textContent = "Öneri kalem formuna alındı. Tekrarı ve tarihi kontrol edip kalemi ekle.";
          alan("ad").focus();
          return;
        }
        if (d.tur !== "yeni_kalem" && eslesen.length === 1 && degisiklikUygula(eslesen[0], d)) {
          uygula.disabled = true;
          uygula.textContent = "Uygulandı";
          yanitDurum.textContent = `${d.ad} için değişiklik uygulandı. ${sonuc.atilan} geçersiz öneri atlandı.`;
          alan("onizle").focus();
        } else {
          yanitDurum.textContent = `Öneri uygulanamadı. Kalem adını ve tutarı kontrol et. ${sonuc.atilan} geçersiz öneri atlandı.`;
        }
      }, `${d.ad} için öneriyi uygula`);
    }
  });

  kalemleriGoster();
  return {
    goster,
    veri: () => ({ bakiye, sure, kalemler: [...kalemler.values()] }),
    gelirHazirla(tarih) {
      formuDoldur({ ad: "KYK burs / kredi", gun: Number(tarih.slice(-2)), tarih });
      alan("tutar").focus();
    },
    temizle() {
      kalemler.clear();
      bakiye = 0;
      sure = 1;
      alan("bakiye").value = "";
      alan("bakiye").removeAttribute("aria-invalid");
      alan("sure").value = sure;
      for (const id of ["haber", "yanit", "md-kopya"]) alan(id).value = "";
      ciktiSirasi++;
      alan("md-kopya").parentElement.hidden = true;
      alan("cikti-durum").textContent = "";
      durum.textContent = "";
      formuDoldur();
      degisiklikKapat();
      onerileriTemizle();
      kalemleriGoster();
      onayGoster();
      goster();
    },
  };
}
