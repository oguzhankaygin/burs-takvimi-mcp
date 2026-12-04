export const SQL_ORNEKLERI = [
  {
    baslik: "Yaklaşan başvurular",
    sql: `SELECT baslik, kurum, baslangic, bitis, kaynak_url
FROM yaklasan
ORDER BY bitis, id`,
  },
  {
    baslik: "30 gün içinde biten KYK ve ÖSYM başvuruları",
    sql: `SELECT baslik, kurum, bitis, kaynak_url
FROM yaklasan
WHERE bitis <= date('now', '+30 days')
  AND kategori IN ('kyk-burs', 'kyk-yurt', 'osym')
ORDER BY bitis, id`,
  },
  {
    baslik: "Kurum ve kategoriye göre kayıt sayısı",
    sql: `SELECT kurum, kategori, count(*) AS kayit_sayisi
FROM kayitlar
GROUP BY kurum, kategori
ORDER BY kayit_sayisi DESC, kurum, kategori`,
  },
  {
    baslik: "Doğrulanmamış kayıtlar",
    sql: `SELECT baslik, kurum, kontrol_tarihi, kaynak_url
FROM kayitlar
WHERE dogrulandi = 0
ORDER BY kontrol_tarihi DESC, id`,
  },
  {
    baslik: "Lisans düzeyine uygun kayıtlar",
    sql: `SELECT baslik, kurum, bitis, kaynak_url
FROM kayitlar AS k
WHERE EXISTS (
  SELECT 1 FROM kayit_ogrenim AS o
  WHERE o.kayit_id = k.id AND o.ogrenim IN ('lisans', 'hepsi')
)
ORDER BY bitis IS NULL, bitis, id`,
  },
];

export function datasetteLiteBaglantisi(dbAdresi, sql) {
  const url = new URL("https://lite.datasette.io/");
  url.searchParams.set("url", dbAdresi);
  url.hash = sql === undefined ? "/takvim" : `/takvim?${new URLSearchParams({ sql })}`;
  return url.href;
}
