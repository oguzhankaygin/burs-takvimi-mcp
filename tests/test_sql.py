import codecs
import csv
import json
import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from burs_takvimi.data import VARSAYILAN_VERI
from burs_takvimi.site import DOCS, siteyi_derle
from burs_takvimi.sqlite import CSV_ALANLARI

KOK = DOCS.parent


def js_calistir(metin):
    return subprocess.check_output(["node", "--input-type=module", "-e", metin], cwd=KOK)


class TakvimSQLTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        gecici = TemporaryDirectory()
        cls.addClassCleanup(gecici.cleanup)
        cls.hedef = Path(gecici.name)
        with patch("burs_takvimi.site.DOCS", cls.hedef):
            siteyi_derle()
        cls.db = sqlite3.connect(cls.hedef / "takvim.db")
        cls.addClassCleanup(cls.db.close)
        cls.kayitlar = json.loads((cls.hedef / "takvim.json").read_text(encoding="utf-8"))["entries"]

    def test_sema_ve_icerik(self):
        nesneler = dict(self.db.execute("SELECT name, type FROM sqlite_master"))
        self.assertEqual({ad for ad, tur in nesneler.items() if tur == "table"},
                         {"kayitlar", "kayit_ogrenim", "kayit_belge"})
        self.assertEqual(nesneler["yaklasan"], "view")
        self.assertEqual(self.db.execute("PRAGMA foreign_key_check").fetchall(), [])
        sutunlar = tuple(row[1] for row in self.db.execute("PRAGMA table_info(kayitlar)"))
        self.assertEqual(set(sutunlar), self.kayitlar[0].keys() - {"ogrenim", "belgeler"})
        self.assertEqual(
            self.db.execute("SELECT * FROM kayitlar ORDER BY id").fetchall(),
            [tuple(k[alan] for alan in sutunlar) for k in sorted(self.kayitlar, key=lambda k: k["id"])],
        )
        self.assertEqual(
            set(self.db.execute("SELECT kayit_id, ogrenim FROM kayit_ogrenim")),
            {(k["id"], ogrenim) for k in self.kayitlar for ogrenim in k["ogrenim"]},
        )
        self.assertEqual(
            set(self.db.execute("SELECT kayit_id, belge FROM kayit_belge")),
            {(k["id"], belge) for k in self.kayitlar for belge in k["belgeler"]},
        )
        self.assertEqual(self.db.execute("SELECT DISTINCT typeof(dogrulandi) FROM kayitlar").fetchall(),
                         [("integer",)])
        with closing(sqlite3.connect(DOCS / "takvim.db")) as yayin:
            self.assertEqual(list(self.db.iterdump()), list(yayin.iterdump()))

    def test_site_dogrulamadan_gecmeyen_kaydi_yayinlamaz(self):
        veri = json.loads(VARSAYILAN_VERI.read_text(encoding="utf-8"))
        veri["entries"].append({"id": "eksik"})
        with TemporaryDirectory() as gecici:
            hedef = Path(gecici)
            kaynak = hedef / "kaynak.json"
            kaynak.write_text(json.dumps(veri), encoding="utf-8")
            with patch("burs_takvimi.site.DOCS", hedef), patch("burs_takvimi.site.VARSAYILAN_VERI", kaynak):
                with patch("sys.stderr"):
                    siteyi_derle()
            yayindaki = json.loads((hedef / "takvim.json").read_text(encoding="utf-8"))
            with closing(sqlite3.connect(hedef / "takvim.db")) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM kayitlar").fetchone()[0],
                                 len(yayindaki["entries"]))
            self.assertEqual(yayindaki["entries"], veri["entries"][:-1])

    def test_yaklasan_bugunu_icerir_gecmisi_ve_tarihsizi_eler(self):
        with closing(sqlite3.connect(":memory:")) as db:
            self.db.backup(db)
            for kimlik, bitis in (("dun", "date('now', '-1 day')"), ("bugun", "date('now')"),
                                  ("yarin", "date('now', '+1 day')"), ("bos", "NULL")):
                db.execute(f"""
                    INSERT INTO kayitlar (id, baslik, kurum, kategori, bitis, kaynak_url,
                                          kontrol_tarihi, dogrulandi, notlar)
                    VALUES (?, 'Örnek', 'Örnek', 'diger', {bitis}, '', date('now'), 0, '')
                """, (kimlik,))
            self.assertEqual(db.execute(
                "SELECT id FROM yaklasan WHERE id IN ('dun', 'bugun', 'yarin', 'bos') ORDER BY id"
            ).fetchall(), [("bugun",), ("yarin",)])

    def test_csv_bom_baslik_ve_icerik(self):
        dosya = self.hedef / "takvim.csv"
        self.assertTrue(dosya.read_bytes().startswith(codecs.BOM_UTF8))
        with dosya.open(encoding="utf-8-sig", newline="") as akim:
            okuyucu = csv.DictReader(akim)
            self.assertEqual(tuple(okuyucu.fieldnames), CSV_ALANLARI)
            satirlar = list(okuyucu)
            self.assertEqual(len(satirlar), len(self.kayitlar))
        with (DOCS / dosya.name).open(encoding="utf-8-sig", newline="") as akim:
            self.assertEqual(satirlar, list(csv.DictReader(akim)))

    def test_sql_ornekleri_ve_baglantilari(self):
        ornekler = json.loads(js_calistir("""
            import { datasetteLiteBaglantisi, SQL_ORNEKLERI } from './docs/lib/sql-ornekleri.js';
            const db = 'https://example.org/üniversite/takvim.db?x=a+b&y=%20';
            console.log(JSON.stringify(SQL_ORNEKLERI.map(ornek => ({
              ...ornek, db, url: datasetteLiteBaglantisi(db, ornek.sql),
            }))));
        """))
        self.assertEqual(len(ornekler), 5)
        for ornek in ornekler:
            with self.subTest(baslik=ornek["baslik"]):
                self.db.execute(ornek["sql"]).fetchall()
                url = urlsplit(ornek["url"])
                self.assertEqual((url.scheme, url.netloc, url.path), ("https", "lite.datasette.io", "/"))
                self.assertEqual(parse_qs(url.query), {"url": [ornek["db"]]})
                yol, sorgu = url.fragment.split("?", 1)
                self.assertEqual(yol, "/takvim")
                self.assertEqual(parse_qs(sorgu), {"sql": [ornek["sql"]]})
                self.assertNotRegex(url.fragment, r"\s")


class ArsivTest(unittest.TestCase):
    def setUp(self):
        gecici = TemporaryDirectory()
        self.addCleanup(gecici.cleanup)
        self.hedef = Path(gecici.name)
        self.db = self.hedef / "arşiv #1?.db"

    def cli(self, *argumanlar):
        return subprocess.run(
            [sys.executable, "-m", "burs_takvimi", "arsiv", *argumanlar, "--db", str(self.db)],
            capture_output=True, text=True, cwd=KOK,
        )

    def aktar(self):
        veri = json.loads(js_calistir("""
            import { arsivCsv, arsivKayitlari } from './docs/lib/arsiv.js';
            const olay = { baslik: 'Burs "A", başvuru', kurum: 'ÖSYM', tur: 'son_basvuru',
              baslangic: '2027-01-01', bitis: '2027-02-01', saat: null, alinti: 'İlk\\" satır\\nİkinci satır' };
            const ilk = arsivKayitlari([olay, olay]);
            const ikinci = arsivKayitlari([olay, { ...olay, baslik: 'Sınav', kurum: null, saat: '17:30' }]);
            console.log(JSON.stringify({ ilk, ikinci, csv: arsivCsv(ikinci) }));
        """))
        self.assertEqual(len(veri["ilk"]), 1)
        for uzanti, icerik, sayi in (("json", json.dumps(veri["ilk"]), 1), ("csv", veri["csv"], 1),
                                     ("json", json.dumps(veri["ilk"]), 0), ("csv", veri["csv"], 0)):
            yol = self.hedef / f"liste.{uzanti}"
            yol.write_text(icerik, encoding="utf-8")
            sonuc = self.cli("ice-aktar", str(yol))
            self.assertEqual(sonuc.returncode, 0, sonuc.stderr)
            self.assertEqual(sonuc.stdout.strip(), f"{sayi} yeni duyuru eklendi.")
        return veri["ikinci"]

    def test_json_csv_tekrar_ve_sorgu_ciktilari(self):
        beklenen = self.aktar()
        sorgu = "SELECT * FROM duyurular ORDER BY baslik"
        sonuc = self.cli("sorgu", sorgu, "--json")
        self.assertEqual(sonuc.returncode, 0, sonuc.stderr)
        kayitlar = json.loads(sonuc.stdout)
        for kayit in kayitlar:
            self.assertRegex(kayit.pop("eklenme"), r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")
        self.assertEqual(kayitlar, beklenen)
        self.assertEqual(kayitlar[0]["tarih"], "2027-02-01")
        tablo = self.cli("sorgu", "SELECT baslik, tarih FROM duyurular")
        self.assertIn("baslik", tablo.stdout)
        self.assertIn("Sınav", tablo.stdout)

    def test_hatalar_turkce_ve_dosyanin_tamami_dogrulanir(self):
        kayit = {"id": "a", "baslik": "Duyuru", "kurum": None, "tur": "sinav",
                 "tarih": "2027-02-01", "saat": None, "kaynak_metin": ""}
        for ad, icerik, mesaj in (
            ("hata.json", "{", "Arşiv dosyası okunamadı"),
            ("hata.csv", "id,yanlis\na,b", "CSV başlığı"),
            ("tarih.json", json.dumps([kayit, dict(kayit, tarih="2027-02-29")]), "2. kaydın tarihi"),
            ("kisa.csv", "id,baslik,kurum,tur,tarih,saat,kaynak_metin\na,b,c,d,2027-01-01,",
             "kaynak_metin alanı geçersiz"),
        ):
            yol = self.hedef / ad
            yol.write_text(icerik, encoding="utf-8")
            sonuc = self.cli("ice-aktar", str(yol))
            self.assertEqual(sonuc.returncode, 1)
            self.assertIn(mesaj, sonuc.stderr)
            self.assertFalse(self.db.exists())

    def test_yalnizca_tek_salt_okunur_sorgu(self):
        self.aktar()
        for sql in (
            "INSERT INTO duyurular (id) VALUES ('yeni')",
            "DELETE FROM duyurular",
            "WITH x AS (SELECT 1) DELETE FROM duyurular RETURNING id",
            "ATTACH DATABASE 'tesadufi.db' AS diger",
            "PRAGMA user_version = 99",
            "SELECT 1; SELECT 2",
            "SELECT 1; DELETE FROM duyurular",
        ):
            with self.subTest(sql=sql):
                sonuc = self.cli("sorgu", sql)
                self.assertEqual(sonuc.returncode, 1)
                self.assertIn("salt okunur", sonuc.stderr)
        sonuc = self.cli("sorgu", "/* test */ WITH x AS (SELECT count(*) AS n FROM duyurular) SELECT n FROM x;", "--json")
        self.assertEqual(json.loads(sonuc.stdout), [{"n": 2}])

    def test_olmayan_arsiv_sorguyla_yaratilmaz(self):
        sonuc = self.cli("sorgu", "SELECT 1")
        self.assertEqual(sonuc.returncode, 1)
        self.assertIn("salt okunur olarak açılamadı", sonuc.stderr)
        self.assertFalse(self.db.exists())
