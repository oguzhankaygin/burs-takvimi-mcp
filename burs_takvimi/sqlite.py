"""Statik takvimin SQLite ve CSV kopyalarını üret."""

import csv
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

KAYIT_ALANLARI = (
    "id", "baslik", "kurum", "kategori", "baslangic", "bitis", "tekrar",
    "kaynak_url", "kontrol_tarihi", "dogrulandi", "notlar",
)
CSV_ALANLARI = (*KAYIT_ALANLARI, "ogrenim", "belgeler")
SEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE kayitlar (
    id TEXT PRIMARY KEY NOT NULL,
    baslik TEXT NOT NULL,
    kurum TEXT NOT NULL,
    kategori TEXT NOT NULL,
    baslangic TEXT,
    bitis TEXT,
    tekrar TEXT,
    kaynak_url TEXT NOT NULL,
    kontrol_tarihi TEXT NOT NULL,
    dogrulandi INTEGER NOT NULL CHECK (dogrulandi IN (0, 1)),
    notlar TEXT NOT NULL
);
CREATE TABLE kayit_ogrenim (
    kayit_id TEXT NOT NULL REFERENCES kayitlar(id),
    ogrenim TEXT NOT NULL,
    PRIMARY KEY (kayit_id, ogrenim)
);
CREATE TABLE kayit_belge (
    kayit_id TEXT NOT NULL REFERENCES kayitlar(id),
    belge TEXT NOT NULL,
    PRIMARY KEY (kayit_id, belge)
);
CREATE INDEX kayitlar_bitis ON kayitlar(bitis);
CREATE INDEX kayitlar_kategori_bitis ON kayitlar(kategori, bitis);
CREATE INDEX kayitlar_kurum ON kayitlar(kurum);
CREATE INDEX kayit_ogrenim_duzey ON kayit_ogrenim(ogrenim, kayit_id);
CREATE VIEW yaklasan AS
    SELECT * FROM kayitlar WHERE bitis >= date('now');
"""


def takvim_sql_dosyalari(veri, hedef):
    kayitlar = sorted(veri["entries"], key=lambda kayit: kayit["id"])
    with TemporaryDirectory(dir=hedef) as gecici:
        db = Path(gecici) / "takvim.db"
        csv_yolu = db.with_suffix(".csv")
        with closing(sqlite3.connect(db)) as baglanti:
            baglanti.executescript(SEMA)
            with baglanti:
                baglanti.executemany(
                    "INSERT INTO kayitlar VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (tuple(kayit[alan] for alan in KAYIT_ALANLARI) for kayit in kayitlar),
                )
                baglanti.executemany(
                    "INSERT INTO kayit_ogrenim VALUES (?, ?)",
                    ((k["id"], duzey) for k in kayitlar for duzey in sorted(set(k["ogrenim"]))),
                )
                baglanti.executemany(
                    "INSERT INTO kayit_belge VALUES (?, ?)",
                    ((k["id"], belge) for k in kayitlar for belge in sorted(set(k["belgeler"]))),
                )
            baglanti.execute("VACUUM")

        with csv_yolu.open("w", encoding="utf-8-sig", newline="") as akim:
            yazici = csv.DictWriter(akim, fieldnames=CSV_ALANLARI)
            yazici.writeheader()
            for kayit in kayitlar:
                yazici.writerow({
                    **kayit, "dogrulandi": int(kayit["dogrulandi"]),
                    "ogrenim": json.dumps(kayit["ogrenim"], ensure_ascii=False),
                    "belgeler": json.dumps(kayit["belgeler"], ensure_ascii=False),
                })
        db.replace(hedef / db.name)
        csv_yolu.replace(hedef / csv_yolu.name)
