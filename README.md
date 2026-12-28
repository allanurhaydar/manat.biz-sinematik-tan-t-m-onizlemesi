# MANAT — sinematik tanıtım önizlemesi

Kaydırdıkça ilerleyen interaktif kısa film: bir ışık noktası önce fikre, sonra insanlara, projeye ve büyüyen MANAT dünyasına dönüşür. Hasyl Media ve MANAT App filmin içinde kendi dünyalarıyla yer alır.

Düz HTML, CSS ve WebGL2. Kurulum, derleme ve dış bağımlılık yok.

## Çalıştırma

    python3 -m http.server 8000

Sonra `http://localhost:8000` adresini açın.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | Sahneler, formlar ve Türkmence varsayılan metin |
| `copy.js` | Dört dildeki bütün metinler (tk, en, ru, tr) |
| `film.js` | Zaman çizelgesi, kamera hareketleri, dil, formlar |
| `world.js` | 3D dünya: parçacıklar, ışık, zemin, insanlar |
| `horse.js` | Fotoğraftaki attan üretilen ışık noktaları (ikinci at) |
| `style.css` | Görünüm |

Türkmence bir metni değiştirirken hem `copy.js` hem `index.html` dosyasını güncelleyin.

## Notlar

- Formlar hiçbir yere veri göndermez. Mesajı hazırlar, ziyaretçi WhatsApp'tan kendisi gönderir. Numara `film.js` dosyasının başındadır.
- Düşük hareket tercihinde film, sabit karelerden oluşan sakin bir sayfaya dönüşür.
- Yayın adresi `https://manat.biz/`. Adres değişirse `index.html` içindeki `canonical`, `og:url` ve `og:image` satırlarını da değiştirin.
- Filmdeki "Hasyl Media-ny açyň" düğmesi şu an `https://www.manat.biz/` adresine gider. Film manat.biz'e geçmeden önce Hasyl Media yeni adresine taşınmalı ve bu bağlantı güncellenmeli; yoksa düğme filmin kendisini açar.
