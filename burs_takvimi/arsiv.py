"""Kişisel duyuru dışa aktarımlarını al ve arşivi salt okunur sorgula."""

import csv
import json
import re
import sqlite3
from contextlib import closing
from pathlib import Path

from .data import iso_tarih

ALANLAR = ("id", "baslik", "kurum", "tur", "tarih", "saat", "kaynak_metin")
SAAT = re.compile(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]")
SQL_BASLANGICI = re.compile(r"SELECT\b|WITH\b", re.IGNORECASE)
SQL_BOSLUK = re.compile(r"[ \t\r\n\f]+|--[^\n]*|/\*.*?\*/", re.DOTALL)
SEMA = """
CREATE TABLE IF NOT EXISTS duyurular (
    id TEXT PRIMARY KEY NOT NULL,
    baslik TEXT NOT NULL,
    kurum TEXT,
    tur TEXT NOT NULL,
    tarih TEXT NOT NULL,
    saat TEXT,
    kaynak_metin TEXT NOT NULL,
    eklenme TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
)
"""


def _oku(dosya):
    uzanti = dosya.suffix.lower()
    if uzanti not in (".json", ".csv"):
        raise ValueError("Arşiv dosyası .json veya .csv uzantılı olmalı.")
    try:
        with dosya.open(encoding="utf-8-sig", newline="") as akim:
            if uzanti == ".json":
                kayitlar = json.load(akim)
                if not isinstance(kayitlar, list):
                    raise ValueError("JSON dosyası bir duyuru listesi içermeli.")
                return kayitlar
            okuyucu = csv.DictReader(akim, strict=True)
            baslik = okuyucu.fieldnames or []
            if len(baslik) != len(ALANLAR) or set(baslik) != set(ALANLAR):
                raise ValueError("CSV başlığı arşiv alanlarıyla uyuşmuyor.")
            return list(okuyucu)
    except (json.JSONDecodeError, UnicodeError, csv.Error, RecursionError) as hata:
        raise ValueError("Arşiv dosyası okunamadı. Geçerli bir UTF-8 JSON veya CSV dosyası seç.") from hata
    except OSError as hata:
        raise ValueError(f"Arşiv dosyası açılamadı ({dosya}).") from hata


def _satir(kayit, sira):
    if not isinstance(kayit, dict) or kayit.keys() != set(ALANLAR):
        raise ValueError(f"{sira}. kaydın alanları arşiv şemasıyla uyuşmuyor.")
    for alan in ALANLAR:
        deger = kayit[alan]
        if alan in ("kurum", "saat") and deger in ("", None):
            continue
        if not isinstance(deger, str) or (alan != "kaynak_metin" and not deger.strip()):
            raise ValueError(f"{sira}. kayıtta {alan} alanı geçersiz.")
    try:
        iso_tarih(kayit["tarih"])
    except ValueError as hata:
        raise ValueError(f"{sira}. kaydın tarihi geçersiz. YYYY-MM-DD biçimini kullan.") from hata
    if kayit["saat"] and not SAAT.fullmatch(kayit["saat"]):
        raise ValueError(f"{sira}. kaydın saati geçersiz. SS:DD biçimini kullan.")
    return tuple((kayit[alan] or None) if alan in ("kurum", "saat") else kayit[alan]
                 for alan in ALANLAR)


def ice_aktar(dosya, db):
    satirlar = [_satir(kayit, sira) for sira, kayit in enumerate(_oku(Path(dosya)), 1)]
    try:
        with closing(sqlite3.connect(db)) as baglanti, baglanti:
            baglanti.execute("BEGIN")
            baglanti.execute(SEMA)
            sonuc = baglanti.executemany(
                "INSERT INTO duyurular (id, baslik, kurum, tur, tarih, saat, kaynak_metin) "
                "VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
                satirlar,
            )
            return sonuc.rowcount
    except (sqlite3.Error, UnicodeError) as hata:
        raise ValueError("Duyurular arşiv veritabanına yazılamadı.") from hata


def _sql_izni(islem, ilk, ikinci, _db, _kaynak):
    if islem in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_RECURSIVE):
        return sqlite3.SQLITE_OK
    if islem == sqlite3.SQLITE_FUNCTION and ikinci != "load_extension":
        return sqlite3.SQLITE_OK
    return sqlite3.SQLITE_DENY


def sorgula(db, sql):
    konum = 0
    while bosluk := SQL_BOSLUK.match(sql, konum):
        konum = bosluk.end()
    if not SQL_BASLANGICI.match(sql, konum):
        raise ValueError("Yalnızca tek bir salt okunur SELECT veya WITH sorgusu çalıştırılabilir.")
    uri = Path(db).absolute().as_uri() + "?mode=ro"
    try:
        baglanti = sqlite3.connect(uri, uri=True)
    except sqlite3.Error as hata:
        raise ValueError("Arşiv veritabanı salt okunur olarak açılamadı.") from hata
    try:
        with closing(baglanti):
            baglanti.set_authorizer(_sql_izni)
            sonuc = baglanti.execute(sql)
            return tuple(sutun[0] for sutun in sonuc.description), sonuc.fetchall()
    except sqlite3.Error as hata:
        raise ValueError(f"SQL sorgusu çalıştırılamadı. Tek bir salt okunur SELECT veya WITH kullan ({hata}).") from hata
