import { SINIR, duyuruIcs } from "./duyuru.js";
import { farkliHaneler, haneGecerli, haneOlayi, kykOdemeGunu, kimlikHanesiAyikla, kimlikHanesiIstemi, kimlikHanesiYaniti, YIL_TAHMINI_UYARISI } from "./kimlik-hanesi.js";

export function kimlikArayuzu(bul, ekle, metin, girdi, indir, listeyeEkle, haneyiSakla, panoyaKopyala, elleKopyala, gelireAktar) {
  const govde = bul("kimlik-satirlar");
  const durum = bul("kimlik-durum");
  const hata = bul("kimlik-hata");
  const listeDurum = bul("kimlik-liste-durum");
  const yanit = bul("kimlik-yanit");
  const yanitDurum = bul("kimlik-yanit-durum");
  const kopyaDurum = bul("kimlik-kopya-durum");
  const elleKopya = bul("kimlik-elle-kopya");
  let kural = kimlikHanesiAyikla(metin.value);
  let claude = null;
  let benimGunum = null;
  let odemeGunu = null;
  let sayac = 0;

  function tarihYaz(satir) {
    if (!satir) return "—";
    const tarih = (satir.tarih ?? satir.gunAy).split("-").reverse().join(".");
    return [tarih, satir.saat, satir.yil_tahmini && YIL_TAHMINI_UYARISI].filter(Boolean).join(" · ");
  }

  function goster() {
    const secili = haneGecerli(girdi.value) ? Number(girdi.value) : null;
    const farklar = claude ? farkliHaneler(kural, claude) : [];
    const gruplar = Array.from({ length: 10 }, () => new Map());
    for (const [sonuc, kaynak] of [[kural, "Kural"], [claude, "Claude"]]) {
      for (const satir of sonuc?.satirlar ?? []) {
        const anahtar = JSON.stringify([satir.tarih, satir.gunAy, satir.saat, satir.konum?.baslangic ?? satir.alinti, kaynak]);
        gruplar[satir.hane].set(anahtar, { ...satir, kaynak });
      }
    }
    govde.replaceChildren();
    listeDurum.textContent = "";
    benimGunum = null;
    const tabloGorunsun = gruplar.some(grup => grup.size);
    bul("kimlik-tablo").hidden = !tabloGorunsun;

    if (tabloGorunsun) {
      for (const [hane, grup] of gruplar.entries()) {
        const vurgulu = hane === secili;
        const cakisma = kural.cakismalar.includes(hane) || claude?.cakismalar.includes(hane);
        const farkli = farklar.includes(hane);
        for (const kayit of grup.size ? grup.values() : [null]) {
          const satir = ekle(govde, "tr", "", vurgulu ? "kimlik-secili" : "");
          const baslik = ekle(satir, "th", String(hane));
          baslik.scope = "row";
          if (vurgulu) ekle(baslik, "div", "Senin hanen");
          const gun = ekle(satir, "td", kayit ? tarihYaz(kayit) : "Tarih yok");
          if (cakisma) ekle(gun, "div", "Çakışma");
          if (farkli) ekle(gun, "div", "Kural ve Claude farklı");
          const alinti = ekle(satir, "td", "");
          if (claude && kayit) ekle(alinti, "strong", kayit.kaynak);
          const metin = kayit?.alinti ?? "—";
          ekle(alinti, "div", metin.length > 1000 ? metin.slice(0, 999) + "…" : metin);
        }
        if (vurgulu && !cakisma) {
          const tercihler = [...grup.values()];
          const ilk = tercihler[0];
          if (ilk?.tarih && tercihler.every(kayit => kayit.tarih === ilk.tarih && kayit.saat === ilk.saat)) {
            benimGunum = ilk;
          }
        }
      }
    }

    bul("kimlik-islemler").hidden = !benimGunum;
    odemeGunu = kykOdemeGunu(benimGunum, metin.value);
    bul("kimlik-butce").hidden = !odemeGunu;
    const mesajlar = [];
    if (metin.value.trim()) {
      if (kural.neden) mesajlar.push(claude ? "Yerel kural sonucu. " + kural.neden : kural.neden);
      if (kural.atilan) mesajlar.push(kural.atilan + " geçersiz kural eşlemesi atlandı.");
      if (farklar.length) mesajlar.push("Kural ve Claude sonuçları " + farklar.join(", ") + " için farklı.");
      if (benimGunum) mesajlar.push("Senin günün " + tarihYaz(benimGunum) + ".");
      else if (secili !== null && tabloGorunsun) {
        mesajlar.push(gruplar[secili].size
          ? "Bu hane için kesin bir gün seçilemedi. Resmî duyuruyu kontrol et."
          : "Bu hane için tarih bulunamadı.");
      }
    }
    durum.textContent = mesajlar.join(" ");
  }

  girdi.addEventListener("input", () => {
    const gecersiz = girdi.value !== "" && !haneGecerli(girdi.value);
    if (gecersiz) girdi.value = "";
    hata.textContent = gecersiz ? "Yalnızca son haneyi yazın (0–9)." : "";
    girdi.setAttribute("aria-invalid", String(gecersiz));
    haneyiSakla();
    goster();
  });

  metin.addEventListener("input", () => {
    sayac++;
    elleKopya.hidden = true;
    bul("kimlik-istem").value = "";
    kopyaDurum.textContent = "";
    yanitDurum.textContent = "";
    claude = null;
    kural = kimlikHanesiAyikla(metin.value);
    goster();
  });

  function duyuruVar(geriBildirim) {
    if (metin.value.trim() && metin.value.length <= SINIR) return true;
    geriBildirim.textContent = "En fazla 100.000 karakterlik bir duyuru metni gir.";
    metin.focus();
    return false;
  }

  bul("kimlik-claude").addEventListener("click", async () => {
    if (!duyuruVar(kopyaDurum)) return;
    const sira = ++sayac;
    const istem = kimlikHanesiIstemi(metin.value);
    elleKopya.hidden = true;
    const kopyalandi = await panoyaKopyala(istem, true);
    if (sira !== sayac) return;
    kopyaDurum.textContent = kopyalandi ? "İstem kopyalandı. Claude’a yapıştırabilirsin."
      : "Panoya otomatik kopyalanamadı.";
    if (!kopyalandi) elleKopyala(bul("kimlik-istem"), istem);
  });

  bul("kimlik-aktar").addEventListener("click", () => {
    if (!duyuruVar(yanitDurum)) return;
    const sonuc = kimlikHanesiYaniti(yanit.value, metin.value);
    if (!sonuc) {
      yanitDurum.textContent = "Geçerli bir Claude JSON yanıtı bulunamadı.";
      return;
    }
    claude = sonuc;
    yanitDurum.textContent = sonuc.satirlar.length + " Claude eşlemesi alındı. " + sonuc.atilan + " geçersiz satır atlandı.";
    goster();
  });

  bul("kimlik-ekle").addEventListener("click", () => {
    if (benimGunum) listeyeEkle([haneOlayi(benimGunum, metin.value)], listeDurum);
  });
  bul("kimlik-butce").addEventListener("click", () => {
    if (odemeGunu) gelireAktar(odemeGunu);
  });
  bul("kimlik-indir").addEventListener("click", () => {
    if (!benimGunum) return;
    indir(duyuruIcs([haneOlayi(benimGunum, metin.value)]), "duyuru-gunum.ics");
    listeDurum.textContent = "Günün için takvim dosyası hazırlandı.";
  });
  goster();
}
