"""MCP sunucusunu veya terminal arayüzünü başlat."""

import argparse
import json
import sys

from .arsiv import ice_aktar, sorgula
from .data import KATEGORILER, OGRENIM, bugun, takvimi_yukle
from .server import sun
from .site import siteyi_derle
from .tools import calistir, tablo


def _ayristirici():
    ayr = argparse.ArgumentParser(description="Burs ve Yurt Takvimi")
    kipler = ayr.add_subparsers(dest="kip")
    kipler.add_parser("build-site", help="Statik site verilerini üret")
    cli = kipler.add_parser("cli", help="Takvimi terminalde sorgula")
    komutlar = cli.add_subparsers(dest="komut", required=True)

    yaklasan = komutlar.add_parser("yaklasan", help="Yaklaşan tarihleri göster")
    yaklasan.set_defaults(arac="yaklasan_tarihler")
    yaklasan.add_argument("--gun", type=int, default=45)
    yaklasan.add_argument("--kategori", choices=KATEGORILER)
    yaklasan.add_argument("--ogrenim", choices=OGRENIM)

    arama = komutlar.add_parser("ara", help="Takvimde ara")
    arama.set_defaults(arac="ara")
    arama.add_argument("sorgu")

    kontrol = komutlar.add_parser("kontrol-listesi", help="Kişisel kontrol listesini göster")
    kontrol.set_defaults(arac="donem_kontrol_listesi")
    kontrol.add_argument("--ogrenim", choices=OGRENIM, required=True)
    kontrol.add_argument("--sinif", type=int)
    kontrol.add_argument("--kyk-yurdunda-mi", action=argparse.BooleanOptionalAction)
    kontrol.add_argument("--burs-aliyor-mu", action=argparse.BooleanOptionalAction)

    komutlar.add_parser("kaynaklar", help="Resmi kaynakları göster").set_defaults(arac="kaynaklar")
    arsiv = kipler.add_parser("arsiv", help="Kişisel duyuru arşivini yönet")
    arsiv_komutlari = arsiv.add_subparsers(dest="komut", required=True)
    aktar = arsiv_komutlari.add_parser("ice-aktar", help="JSON veya CSV dosyasından duyuru ekle")
    aktar.add_argument("dosya")
    sorgu = arsiv_komutlari.add_parser("sorgu", help="Salt okunur SQL sorgusu çalıştır")
    sorgu.add_argument("sql")
    sorgu.add_argument("--json", action="store_true")
    for komut in (aktar, sorgu):
        komut.add_argument("--db", required=True, help="Arşiv veritabanı")
    return ayr


def _cli(sonuc):
    if "kaynaklar" in sonuc:
        print(tablo(("Kurum", "Kaynak"), [
            (k["kurum"], k["kaynak_url"]) for k in sonuc["kaynaklar"]
        ]))
    elif not sonuc["kayitlar"]:
        print("Uygun kayıt bulunamadı.")
    else:
        basliklar = ("Başlık", "Başlangıç", "Bitiş", "Kontrol tarihi", "Durum", "Kaynak")
        satirlar = []
        ilk = sonuc["kayitlar"][0]
        if "olaylar" in ilk:
            basliklar += ("En yakın tarihe kalan gün",)
        if "oncelik" in ilk:
            basliklar += ("Öncelik", "Belgeler")
        for k in sonuc["kayitlar"]:
            satir = (k["baslik"], k["baslangic"] or "—", k["bitis"] or "—",
                     k["kontrol_tarihi"], k["dogrulama_durumu"], k["kaynak_url"])
            if "olaylar" in k:
                satir += (str(k["kalan_gun"]),)
            if "oncelik" in k:
                satir += (k["oncelik"], ", ".join(k["belgeler"]) or "—")
            satirlar.append(satir)
        print(tablo(basliklar, satirlar))
    print(sonuc["uyari"])


def _arsiv(secenekler):
    if secenekler.komut == "ice-aktar":
        print(f"{ice_aktar(secenekler.dosya, secenekler.db)} yeni duyuru eklendi.")
        return
    basliklar, satirlar = sorgula(secenekler.db, secenekler.sql)
    if secenekler.json:
        print(json.dumps([dict(zip(basliklar, satir)) for satir in satirlar],
                         ensure_ascii=False, default=str))
    else:
        print(tablo(basliklar, [
            tuple(str(deger) if deger is not None else "—" for deger in satir)
            for satir in satirlar
        ]))


def main():
    ayristirici = _ayristirici()
    secenekler = ayristirici.parse_args()
    try:
        if secenekler.kip == "build-site":
            siteyi_derle()
            return 0
        if secenekler.kip == "arsiv":
            _arsiv(secenekler)
            return 0
        veri = takvimi_yukle()
        if secenekler.kip == "cli":
            argumanlar = {ad: deger for ad, deger in vars(secenekler).items()
                          if ad not in ("kip", "komut", "arac") and deger is not None}
            _cli(calistir(secenekler.arac, argumanlar, veri)["structuredContent"])
        else:
            bugun()
            sun(veri)
    except (OSError, ValueError) as hata:
        print(f"Burs ve Yurt Takvimi: {hata}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
