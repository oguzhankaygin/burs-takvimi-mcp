import { datasetteLiteBaglantisi, SQL_ORNEKLERI } from "../lib/sql-ornekleri.js";

export function sqlArayuzu(bul, ekle, panoyaKopyala, elleKopyala) {
  bul("sql-durum").hidden = true;
  const dbAdresi = new URL("./takvim.db", location.href).href;
  bul("sql-datasette").href = datasetteLiteBaglantisi(dbAdresi);
  for (const { baslik, sql } of SQL_ORNEKLERI) {
    const satir = ekle(bul("sql-ornekler"), "li", "");
    ekle(satir, "h3", baslik);
    ekle(ekle(satir, "pre", ""), "code", sql);
    const islemler = ekle(satir, "div", "", "islemler");
    const baglanti = ekle(islemler, "a", "Datasette Lite’ta aç");
    baglanti.href = datasetteLiteBaglantisi(dbAdresi, sql);
    baglanti.target = "_blank";
    baglanti.rel = "noopener noreferrer";
    baglanti.setAttribute("aria-label", `Datasette Lite’ta aç: ${baslik}`);
    const kopyala = ekle(islemler, "button", "SQL’i kopyala");
    kopyala.type = "button";
    kopyala.setAttribute("aria-label", `SQL’i kopyala: ${baslik}`);
    const durum = ekle(satir, "div", "");
    durum.setAttribute("role", "status");
    const etiket = ekle(satir, "label", "SQL’i elle kopyala");
    const alan = ekle(etiket, "textarea", "");
    alan.rows = 4;
    alan.readOnly = true;
    etiket.hidden = true;
    kopyala.addEventListener("click", async () => {
      const kopyalandi = await panoyaKopyala(sql);
      etiket.hidden = kopyalandi;
      durum.textContent = kopyalandi ? "SQL kopyalandı." : "Panoya otomatik kopyalanamadı.";
      if (!kopyalandi) elleKopyala(alan, sql);
    });
  }
}
