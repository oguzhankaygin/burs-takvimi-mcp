# Burs ve Yurt Takvimi

Türk üniversite öğrencileri için yerel bir MCP sunucusu. Claude, KYK burs ve kredi başvuruları, yurt, VGM, ÖSYM, AÖF, Erasmus+, geçiş, Ulusal Staj Programı ve TÜBİTAK 2209-A duyurularını aynı takvimden sorgulayabilir. Kayıtlar kaynak adresini, kontrol tarihini ve doğrulama durumunu taşır.

## Tarayıcıda kullan

[Burs ve Yurt Takvimi’ni aç](https://oguzhankaygin.github.io/burs-takvimi-mcp/).

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsiniz; bir kez açıldıktan sonra internetsiz de çalışır.

Takvimi kurulum ve hesap gerekmeksizin inceleyebilir, başvuruları filtreleyebilir ve
kişisel kontrol listeni oluşturabilirsin. Tek bir kaydı indirebilir veya tüm takvime
abone olabilirsin. İlk çevrimiçi yüklemeden sonra takvim çevrimdışı açılabilir.
Claude’a sor özelliği, filtrelenen kayıtları kopyalayıp kendi Claude hesabında kullanman için
Claude’u ayrı sekmede açar.

- Duyurulardan tarih ve kurum ayıkla, olayları düzenle ve takvimine aktar.
- Seçtiğin olayları ve kişisel kayıtlarını hazırlık hatırlatmalarıyla birlikte haftalık listede gör, Markdown olarak kopyala veya yazdır.

Kaynak veri değiştiğinde GitHub Pages için dosyaları proje dizininde yeniden üret:

```sh
python3 -m burs_takvimi build-site
```

GitHub Pages yayın kaynağı olarak deponun yayın dalındaki `/docs` klasörünü kullanır.

## Duyurudan ekle

1. **Duyurudan ekle** sekmesine duyuru metnini yapıştır ve **Tarihleri ayıkla** düğmesine bas. Bu işlem çevrimdışı çalışır. Yılı belirtilmeyen tarih için duyuru tarihinden (boşsa Türkiye saatine göre bugünden) itibaren ilk uygun yılı önerir.
2. Önizlemede kaynak cümleleri ve uyarıları incele. Başlığı, tarihi, saati, türü ve önerilen kurumu düzenleyip eklemek istediğin olayları seç. **Seçilenleri .ics olarak indir** düğmesi bir ve yedi gün öncesine hatırlatıcı ekler ve kurum seçiliyse etkinlik başlığının başına ekler.
3. **Kişisel listeme ekle** düğmesiyle güncel olayları **Yaklaşan** sekmesinde **Benim eklediğim** rozetiyle gör. **Kişisel listemi bu tarayıcıda sakla** kutusunu işaretlersen liste sonraki ziyaretlere kalır. Saklama onayı olmadan liste oturumluk çalışır. Her kaydı ayrı ayrı silebilir veya **Verilerimi sil** ile duyuru alanlarını ve kişisel listeyi temizleyebilirsin.
4. **Haftalık hatırlatma listesi**, seçili önizleme olaylarını ve kişisel kayıtlarını Türkiye takvimine göre Pazartesi başlayan haftalarda gösterir. Varsayılan 8 haftayı 4 veya 16 olarak değiştirebilirsin. Liste sınavdan 7, son başvurudan 3, ödemeden 2 gün önce hazırlık maddesi ekler. Aynı kurumun sınav giriş belgesi kaydı varsa sınav için o kayıt kullanılır. Listeyi **Markdown olarak kopyala** veya **Yazdır** ile dışa aktarabilirsin.

İstersen **Claude’da aç** ile hazırlanan istemi panoya kopyalayıp kendi Claude hesabına yapıştır. Tarayıcı panoya yazamazsa istemi elle kopyalayabilirsin. Claude’un JSON yanıtını **Claude’un yanıtını yapıştır** alanından içe aktar. Geçerli tarih ve duyuruda karşılığı bulunan alıntı içeren olaylar **Claude** rozetiyle önizlemeye eklenir. Duyuru ayıklaması için API anahtarı gerekmez. Metni Claude’a yapıştırırsan Claude ile paylaşmış olursun. Takvime eklemeden önce tarihleri resmi duyurudan kontrol et.

### Kimlik son haneme göre ödeme ve başvuru günü

1. **Duyurudan ekle** sekmesindeki duyuru alanına resmî metni yapıştır. **Kimlik son haneme göre** bölümünde tarihleri, kaynak alıntılarını, kapsanmayan haneleri ve çakışmaları gör.
2. **Son hane (0–9)** alanına tek rakam yaz. Tam T.C. kimlik numaran hiçbir zaman istenmez ve hiçbir alana girilmemelidir. Son hane cihazında kalır. Yalnızca **Kişisel listemi bu tarayıcıda sakla** onayıyla sonraki ziyaretlerde hatırlanır. **Verilerimi sil** seçimi de temizler.
3. Vurgulanan günü **Kişisel listeye ekle** ile kaydet veya **Günümü .ics olarak indir** ile takvimine aktar. Metinde yıl yoksa en yakın yıl bağlamı kullanılır. Yıl bağlamı bulunamazsa gün ve ayın bugünden itibaren ilk tekrarına göre yıl tahmin edilir. Yıl tahmini veya birden fazla gün gösterildiğinde resmî duyuruyu kontrol et.
4. Kural sonuç vermediğinde veya karşılaştırmak istediğinde bu bölümdeki **Claude’da aç** seçeneğini kullan. İstem yalnızca duyuru metnini içerir ve seçtiğin son haneyi eklemez. İstemi Claude’a kendin yapıştırır ve JSON yanıtını geri alırsın. Geçersiz satırlar atlanır, farklı sonuçlar tabloda gösterilir.

Tarihleri ve kademeleri resmî duyurudan kontrol et. Son hane kuralı her yıl değişebilir. Yerel ayrıştırıcı yaygın metin ve tablo biçimlerini destekler.

### Duyuruları karşılaştır

**Duyurudan ekle** sekmesinde iki kaynak metnini yan yana yapıştır. Kaynak adreslerini girersen alan adına göre bir güven ipucu görürsün. **Karşılaştır**, çelişen tarihleri, aynı tarihleri ve tek kaynakta geçen olayları alıntılarıyla gösterir. Bu işlem çevrimdışı çalışır. **Örnekle doldur** ile kurgusal bir burs duyurusunu deneyebilirsin. Benzer başlık araması sınıra ulaşırsa kalan olayları karşılaştırmak için uzun duyuruları böl.

İstersen **Claude’da aç** ile karşılaştırma istemini kopyala ve dönen JSON’u **Claude’un yanıtını yapıştır** alanında kontrol et. Alıntısı kaynak metninde bulunamayan veya geçersiz tarih içeren maddeler atlanır. Sonuçları **Markdown olarak kopyala** ile alabilir, tarihleri kurumun son resmi duyurusundan kontrol edebilirsin.

Tarayıcı mantığının testlerini Node.js 22 ile `npm test` komutundan çalıştırabilirsin. Python testleri, sitedeki SQL örneklerini okumak ve dışa aktarım biçimini doğrulamak için Node.js kullanır.

## Aylık bütçe

1. **Bütçe** sekmesinde bugünkü bakiyeni ve 1–3 aylık hesap süresini gir. Gelir ve giderlerini aylık veya tek seferlik ekle. Aylık kalem 29, 30 ya da 31’e ayarlanmışsa kısa aylarda ayın son günü kullanılır. **Kimlik son haneme göre** bölümünde KYK ödeme günü bulunduğunda **Bu günü gelir olarak ekle** ile günü bütçe formuna aktar ve tutarı kendin gir.
2. **Gelir aralarındaki dönemler** tablosunda bir sonraki gelire kalan günleri, sabit giderlerden sonra kalan bakiyeyi ve günlük harcanabilir tutarı gör. Bakiye yetmiyorsa ilgili giderin yanında açığı görürsün. Hesap Türkiye saatine göre bugünden başlayıp seçilen ay sayısının sonuna denk gelen günü de kapsar. Aynı gün gelirler önce işlenir. Bugünkü bakiye bir işlemi zaten içeriyorsa o işlemi tekrar saymamak için kaydını buna göre düzenle. Sonuçlar, girdiğin işlemlere dayalı bir tahmindir.
3. **Zam / değişiklik uygula** ile bir kaleme yürürlük tarihi, yüzde değişim veya yeni TL tutarı gir. **Haberden zam veya destek önerisi al** bölümündeki **Claude’da aç** seçeneği haberle birlikte kalem adlarını içeren bir istemi kopyalar. İstemi kendin yapıştırır ve JSON yanıtını geri alırsın. Geçerli önerileri önizle ve her birini ayrı ayrı uygula. Yeni destek önerisi kaydetmeden önce gözden geçirebileceğin bir gelir formu açar.
4. Seçili dönemin giderlerini iki gün önceden hatırlatmalı **.ics**, dönem tablosunu ve günlük nakit akışını **CSV** ve özeti **Markdown** olarak alabilirsin.
5. **Kişisel listemi bu tarayıcıda sakla** aynı cihazda bütçeni hatırlar. **Verilerimi sil** bütçeyi, kişisel duyuru listesini ve son haneyi temizler. Haber ve JSON yanıtı sayfa kapanınca temizlenir. Claude istemine bakiye ve kayıtlı tutarlar eklenmez. Resmî tutarları ve ödeme tarihlerini duyurudan kontrol et.

## SQL ile sorgula

Sitede **SQL ile sorgula** sekmesini aç. **Takvimi Datasette Lite’ta aç** ile
takvimin SQLite kopyasını tarayıcıda inceleyebilirsin. Bunun için sunucu
kiralamak veya hesap açmak gerekmez. Hazır bağlantılar yaklaşan başvuruları,
30 gün içinde biten KYK ve ÖSYM kayıtlarını, kurum ve kategoriye göre sayıları,
doğrulanmamış kayıtları ve lisansa uygun kayıtları sorgular. Her örneğin SQL’ini
kopyalayıp düzenleyebilirsin. [Datasette Lite belgeleri](https://github.com/simonw/datasette-lite#loading-sqlite-databases)

Datasette Lite ilk açılışta tarayıcına yaklaşık 14 MB’lık bir Python ortamı indirir ve 15-20 saniyede açılır. Mobil veri
kullanıyorsan bunu göz önünde bulundur. Datasette Lite internet bağlantısı
gerektirir. Site bir kez çevrimiçi açılıp önbellek hazırlandıktan sonra
**Takvimi indir** bağlantılarıyla SQLite ve Excel için BOM’lu UTF-8 CSV
dosyalarını çevrimdışı da alabilirsin.

`kayitlar` tablosu takvim alanlarını, `kayit_ogrenim` ve `kayit_belge`
tabloları öğrenim düzeylerini ve belgeleri içerir. CSV’de bu iki liste JSON
dizisi olarak yer alır. `yaklasan` görünümü bitiş tarihi SQLite’ın UTC gününe
göre bugün veya ileride olan kayıtları gösterir. Bitiş tarihi bilinmeyenleri
`kayitlar` tablosunda bulabilirsin. Yayın verisindeki tarihleri ve başvuru
koşullarını kurumun son resmî duyurusundan kontrol et.

### Kişisel duyuru arşivi

1. **Duyurudan ekle** sekmesinden **Arşiv için dışa aktar** bölümüne git. JSON
   veya CSV olarak kişisel listendeki kayıtları ve önizlemede seçili olayları indir.
2. Dosyayı arşive aktar ve SQL ile sorgula. Arşiv yerel dosya olarak tutulur.
   Aynı kimliği bir daha içe aktarırsan mevcut kayıt korunur. `eklenme` alanı ilk
   içe aktarmanın UTC zamanını tutar. Tarih aralığı içeren bir son başvuru
   olayında arşiv tarihi bitiş günüdür. Diğer olaylarda başlangıç günü kullanılır.

```sh
python3 -m burs_takvimi arsiv ice-aktar duyuru-arsivi.json --db arsiv.db
python3 -m burs_takvimi arsiv ice-aktar duyuru-arsivi.csv --db arsiv.db
python3 -m burs_takvimi arsiv sorgu --db arsiv.db "SELECT kurum, count(*) AS adet FROM duyurular GROUP BY kurum"
python3 -m burs_takvimi arsiv sorgu --db arsiv.db --json "SELECT baslik, tarih, saat FROM duyurular ORDER BY tarih"
```

`arsiv sorgu` tek bir salt okunur `SELECT` veya `WITH … SELECT` ifadesi
çalıştırır. Varsayılan çıktı tablodur. `--json` her satırı bir JSON nesnesi
olarak verir. Datasette’i isteğe bağlı olarak kurduysan `datasette arsiv.db`
ile arşivi yerel tarayıcı arayüzünde de açabilirsin.

## Kurulum

Python 3.10 veya üzeri yeterli. Proje dizininde aşağıdaki komutlarla çalıştırabilirsin.

```sh
python3 -m burs_takvimi
python3 -m burs_takvimi cli yaklasan --gun 60
python3 -m burs_takvimi cli ara "yatay gecis"
python3 -m burs_takvimi cli kontrol-listesi --ogrenim lisans --sinif 1 --no-kyk-yurdunda-mi
python3 -m burs_takvimi cli kaynaklar
```

İlk komut MCP istemcisinden satır başına bir UTF-8 JSON-RPC mesajı bekler. Günlükler ve veri uyarıları stderr'e gider.

### Claude Code

Proje dizininde sunucuyu ekle ve Claude Code'u aynı dizinden aç.

```sh
claude mcp add burs-takvimi -- python3 -m burs_takvimi
claude mcp list
```

Claude Code'u başka bir çalışma dizininden açıyorsan ve yapılandırma o oturumda erişilebilirse, kayıt komutunda `--env PYTHONPATH=/mutlak/yol/proje` seçeneğini `--` ayırıcısından önce ekle. Yol, `burs_takvimi/` paketini içeren dizine işaret etmeli. [Claude Code MCP belgeleri](https://code.claude.com/docs/en/mcp)

### Claude Desktop

Claude Desktop ayarlarında **Developer → Edit Config** üzerinden `claude_desktop_config.json` dosyasını aç. Aşağıdaki sunucuyu mevcut `mcpServers` nesnesine ekle ve uygulamayı yeniden başlat.

```json
{
  "mcpServers": {
    "burs-takvimi": {
      "command": "/mutlak/yol/python3",
      "args": ["-m", "burs_takvimi"],
      "env": {
        "PYTHONPATH": "/mutlak/yol/proje"
      }
    }
  }
}
```

`command` alanına Python çalıştırılabilir dosyasının yolunu, `PYTHONPATH` alanına proje kökünü yaz. Bu ayar, Desktop farklı bir çalışma dizininden başlasa da paketi bulmasını sağlar. [Yerel MCP sunucusu yapılandırması](https://modelcontextprotocol.io/docs/develop/connect-local-servers)

## Claude'a şunu sor

| Araç | Örnek soru |
| --- | --- |
| `yaklasan_tarihler` | “Önümüzdeki 60 gün içinde başlayacak veya bitecek KYK yurt başvuruları var mı? Kaynağı ve kontrol tarihini ekle.” |
| `ara` | “Takvimde yatay gecis ara.” |
| `donem_kontrol_listesi` | “Birinci sınıf lisans öğrencisiyim, KYK yurdunda kalmıyorum ve burs almıyorum. Bu dönem hangi başvuruları, ne zamana kadar ve hangi belgelerle takip etmeliyim?” |
| `kaynaklar` | “Burs ve sınav tarihlerini hangi resmi sitelerden kontrol edebilirim?” |

MCP istemcisi `takvim://tum` kaynağından doğrulamadan geçen tüm kayıtları JSON olarak okuyabilir. Araçlar Türkçe metin ile yapılandırılmış veriyi birlikte döndürür.

## Veri katkısı

`burs_takvimi/data/takvim.json` dosyasının üst düzeyinde `version: 1`, `updated` ve `entries` bulunur. Başka bir dosyayı kullanmak için sunucunun ortamında `BURS_TAKVIMI_DATA` değişkenine dosyanın mutlak yolunu ver.

1. `entries` listesine benzersiz ve kalıcı bir `id` ile kayıt ekle. `baslik` ve `kurum` alanlarını doldur.
2. `kategori` için `kyk-burs`, `kyk-yurt`, `vgm`, `osym`, `aof`, `erasmus`, `gecis`, `staj` veya `diger` kullan. `ogrenim` listesine uygun düzeyleri ekle. Geçerli değerler `onlisans`, `lisans`, `yuksek-lisans`, `doktora` ve `hepsi`.
3. `kaynak_url` alanına resmi duyurunun HTTPS bağlantısını, `kontrol_tarihi` alanına duyuruyu incelediğin tarihi yaz. Tarih biçimi `YYYY-MM-DD`. Örnek kayıtlardaki kontrol tarihi, örnek verinin hazırlandığı gündür.
4. Resmi duyurudan kesinleşen `baslangic` ve `bitis` tarihlerini gir. Bilinmeyen tarihler için `null` kullan. `dogrulandi` alanını yalnızca tarihleri ve kayıt ayrıntılarını resmi duyuruyla karşılaştırdığında `true` yap.
5. `tekrar` alanı için `yillik` veya `null` kullan. `notlar` alanına başvuru koşullarını ya da duyuruya ilişkin ayrıntıları ekle. `belgeler` alanına duyuruda istenen belgeleri metin listesi olarak yaz. Bilgi yoksa boş liste kullan.
6. Veri dosyasının `updated` tarihini güncelle ve testleri çalıştır. Yükleyici şemaya uymayan kayıtları uyarıyla atlar.

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v
BURS_TAKVIMI_TODAY=2026-11-24 python3 -m burs_takvimi cli yaklasan --gun 60
```

## Sınırlamalar

- Veri dosyası 31 kayıt içerir; 26’sı resmi duyurularla karşılaştırılıp `dogrulandi: true` yapıldı (ÖSYM, AÖF, VGM, KYK yurt, Ulusal Staj Programı, TÜBİTAK 2209-A). ÖSYM sınavlarının başvuru dönemleri (YÖKDİL/1-2, YDS/1, ALES/1-2, MEB-AGS, KPSS A) ayrı kayıt olarak yer alır; böylece son başvuru günü takvime ve hatırlatmalara girer (ÖSYM 2027 takviminden, 2026-12-17). KYK burs/kredi, Erasmus+, yatay geçiş, İBB Genç Üniversiteli ve Anadolu Vakfı kayıtları henüz doğrulanmadı; araç bu kayıtlarda "⚠ doğrulanmamış" uyarısı gösterir.
- Sunucu yerel dosyayı başlangıçta yükler. Veri değiştiğinde yeniden başlat. Resmi duyuruları otomatik çekme ve yıllık olaylara tarih atama bu sürümün kapsamı dışındadır.
- Yaklaşan tarihler sorgusu bugünü ve pencerenin son gününü kapsar. Varsayılan gün hesabı Türkiye saatine (UTC+3) göre yapılır.
- Kontrol listesi öğrenim düzeyine göre filtreler, geçmiş tarihli kayıtları eler ve öğrenci profilinden öncelik belirler. Erasmus+ ve geçiş tarihleri kurum ve programa göre değişebilir. Başvuru koşullarını ve son tarihleri resmi duyurudan kontrol et.

## Gerekli bilgiler

Projeyi yayına almadan önce şunlar gerekiyor:

- **Tarih doğrulaması:** `burs_takvimi/data/takvim.json` içindeki tarihler resmi duyurularla karşılaştırılmalı. Doğrulanan kayıtlarda `dogrulandi: true` yapılmalı, `kaynak_url` alanına da ana sayfa yerine duyurunun kendi bağlantısı yazılmalı.
- **Yayın kararı:** GitHub deposu şimdilik gizli. Herkese açık yapılıp yapılmayacağına karar verilmeli.
- **Üniversiteye özel veri (isteğe bağlı):** Belirli bir üniversitenin akademik takvimi (kayıt yenileme, ders ekle-bırak, bütünleme) eklenecekse hangi üniversite olduğu belirtilmeli.
