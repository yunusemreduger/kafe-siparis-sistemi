// 1. Adım: Firebase-init dosyamızdan 'db' (veritabanı) bağlantısını içe aktar
import { db } from './firebase-init.js';

// YENİ EKLENEN KISIM: MASA NUMARASINI URL'DEN AL
const urlParams = new URLSearchParams(window.location.search);
// '?masa=5' parametresini arar, bulamazsa "Bilinmiyor" yazar
const mevcutMasaNumarasi = urlParams.get('masa') || "Bilinmiyor"; 

// 2. Adım: HTML elementlerini seç
const kategoriEkrani = document.getElementById('kategori-secim-ekrani');
const urunEkrani = document.getElementById('urun-listeleme-ekrani');
const geriButonu = document.getElementById('geri-butonu');
const kategoriKartlari = document.querySelectorAll('.kategori-kart');
const urunListesiHedefi = document.getElementById('urun-listesi-hedef');
const kategoriBasligiElementi = document.getElementById('secilen-kategori-basligi');

// Menü verisini saklamak için bir değişken
let tumMenuVerisi = null;

/**
 * 3. Adım: Firebase'den menüyü çeken ana fonksiyon
 */
function menuyuYukle() {
    db.collection('menu').doc('kafe-menusu').get()
        .then(doc => {
            if (doc.exists) {
                tumMenuVerisi = doc.data();
                kategoriKartlarinaDinleyiciEkle();
            } else {
                console.error("Hata: 'kafe-menusu' belgesi Firebase'de bulunamadı!");
                alert("Menü veritabanı bulunamadı. Lütfen Firebase kurulumunu kontrol edin.");
            }
        })
        .catch(error => {
            console.error("Firebase veritabanı okunurken hata oluştu:", error);
            alert("Veritabanına bağlanırken bir hata oluştu: " + error.message);
        });
}

/**
 * 4. Adım: Kategori kartlarına tıklama dinleyicilerini ekler
 */
function kategoriKartlarinaDinleyiciEkle() {
    kategoriKartlari.forEach(kart => {
        kart.addEventListener('click', function() {
            const kategoriKey = kart.dataset.kategori;
            const kategoriBaslik = kart.querySelector('.kategori-baslik').textContent;
            urunleriGoster(kategoriKey, kategoriBaslik);
        });
    });
}

/**
 * 5. Adım: Seçilen kategorinin ürünlerini ekrana basar
 */
function urunleriGoster(kategoriKey, kategoriBaslik) {
    if (!tumMenuVerisi) { return; }
    const urunDizisi = tumMenuVerisi[kategoriKey];
    if (!urunDizisi) {
        console.error(`Hata: '${kategoriKey}' adında bir kategori veritabanında bulunamadı.`);
        alert(`'${kategoriKey}' kategorisi yüklenemedi. Lütfen Firebase veritabanını (kafe-menusu belgesi) kontrol et.`);
        return;
    }

    kategoriBasligiElementi.textContent = kategoriBaslik;
    let htmlIcerik = '';
    urunDizisi.forEach(urun => {
        const aciklama = urun.açıklama || urun.aciklama || '';
        htmlIcerik += `
            <div class="urun-karti">
                <img src="${urun.resim_url}" alt="${urun.ad}">
                <div class="urun-karti-icerik">
                    <h3>${urun.ad}</h3>
                    <p>${aciklama}</p> 
                    <div class="fiyat-ve-sepet">
                        <span class="fiyat">${urun.fiyat} TL</span>
                        <button class="buton-sepet" 
                                data-urun-ad="${urun.ad}" 
                                data-urun-fiyat="${urun.fiyat}">
                            Sepete Ekle
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    urunListesiHedefi.innerHTML = htmlIcerik;
    sepetButonlarinaDinleyiciEkle();
    kategoriEkrani.classList.add('gizli');
    urunEkrani.classList.remove('gizli');
}

/**
 * 6. Adım: Geri butonuna tıklama olayını ayarlar
 */
geriButonu.addEventListener('click', function() {
    urunEkrani.classList.add('gizli');
    kategoriEkrani.classList.remove('gizli');
    urunListesiHedefi.innerHTML = '';
    kategoriBasligiElementi.textContent = '';
});

/**
 * 7. Adım: "Sepete Ekle" butonlarına tıklama olayı ekler
 */
function sepetButonlarinaDinleyiciEkle() {
    const sepetButonlari = document.querySelectorAll('.buton-sepet');
    sepetButonlari.forEach(buton => {
        buton.addEventListener('click', function(event) {
            event.stopPropagation(); 
            
            const urunAdi = this.dataset.urunAd;
            const urunFiyati = Number(this.dataset.urunFiyat); // Fiyatı sayıya çevir
            
            // Siparişi veritabanına gönder!
            siparisVer(urunAdi, urunFiyati);

            // Butonun metnini geçici olarak değiştir
            this.textContent = 'Eklendi!';
            this.disabled = true; 
            setTimeout(() => {
                this.textContent = 'Sepete Ekle';
                this.disabled = false;
            }, 1000);
        });
    });
}

/**
 * 8. Adım: Siparişi Firebase'e gönderen fonksiyon
 * (GÜNCELLENDİ: Artık masa numarasını da gönderiyor)
 */
function siparisVer(ad, fiyat) {
    
    // Hata Kontrolü: Eğer masa numarası yoksa (QR kod okutulmamışsa) siparişi engelle
    if (mevcutMasaNumarasi === "Bilinmiyor") {
        alert("HATA: Geçerli bir masa numarası (QR Kod) okutulmadı. Sipariş gönderilemez.");
        // Butonları tekrar aktif hale getir (opsiyonel)
        document.querySelectorAll('.buton-sepet').forEach(b => {
            b.textContent = 'Sepete Ekle';
            b.disabled = false;
        });
        return; // Fonksiyonu durdur
    }

    db.collection('siparisler').add({
        urun_adi: ad,
        urun_fiyat: fiyat,
        masa_no: mevcutMasaNumarasi, // YENİ EKLENEN ALAN
        siparis_zamani: firebase.firestore.FieldValue.serverTimestamp(), 
        durum: "Yeni" 
    })
    .then((docRef) => {
        // Başarıyla eklendiğinde konsola bunu yaz
        console.log("Sipariş başarıyla Firebase'e gönderildi, Masa:", mevcutMasaNumarasi);
    })
    .catch((error) => {
        // Bir hata olursa konsola bunu yaz
        console.error("Sipariş gönderilirken hata oluştu:", error);
        alert("Siparişiniz gönderilemedi, lütfen tekrar deneyin.");
    });
}


// --- ANA İŞLEM ---
// Her şey hazır, menüyü yüklemeyi başlat
menuyuYukle();