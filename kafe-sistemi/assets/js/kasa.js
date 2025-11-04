// 1. Adım: Veritabanı bağlantısını içe aktar
// (firebase-init.js dosyasındaki aynı 'db' bağlantısını kullanır)
import { db } from './firebase-init.js';

// 2. Adım: HTML'de siparişlerin listeleneceği alanı seç
const siparisListesiElementi = document.getElementById('yeni-siparisler-listesi');

/**
 * 3. Adım: GERÇEK ZAMANLI DİNLEYİCİ (onSnapshot)
 * Bu fonksiyon, 'siparisler' koleksiyonunu SÜREKLİ dinler.
 * Sadece 'durum'u "Yeni" olanları dinler.
 */
function siparisleriDinle() {
    db.collection('siparisler')
      .where("durum", "==", "Yeni") // Sadece "Yeni" siparişleri getir
      .orderBy("siparis_zamani", "asc") // Eskiden yeniye doğru sırala
      .onSnapshot((querySnapshot) => {
        
        // Dinleyici her tetiklendiğinde (yeni sipariş geldiğinde)
        // paneli temizle ve yeniden doldur
        siparisListesiElementi.innerHTML = ''; 
        
        if (querySnapshot.empty) {
            console.log("Bekleyen 'Yeni' sipariş yok.");
            // (İsteğe bağlı: Ekrana "Bekleyen sipariş yok" yazdırabilirsin)
            return;
        }

        // Konsola ve ekrana "Yeni Sipariş!" yaz
        console.log("YENİ SİPARİŞ GELDİ!");
        // (Buraya bir ses dosyası (BİP!) çalma kodu eklenebilir)

        querySnapshot.forEach((doc) => {
            const siparis = doc.data(); // Gelen sipariş verisi
            const siparisId = doc.id; // Belgenin Firebase ID'si (ÖNEMLİ)

            // Sipariş zamanını daha okunabilir bir formata çevir
            let siparisZamani = 'Bilinmiyor';
            if (siparis.siparis_zamani) {
                // Firebase'in timestamp'ini JavaScript Date objesine çevir
                const date = siparis.siparis_zamani.toDate();
                // Sadece Saati:Dakikayı:Saniyeyi al
                siparisZamani = date.toLocaleTimeString('tr-TR');
            }

            // Siparişi ekrana basacak HTML kartını oluştur
            const siparisKartiHtml = `
                <div class="siparis-karti" id="${siparisId}">
                    <h3>MASA: ${siparis.masa_no}</h3>
                    <p>1x ${siparis.urun_adi} (${siparis.urun_fiyat} TL)</p>
                    <p><small>Sipariş Zamanı: ${siparisZamani}</small></p>
                    <button class="buton-hazirlandi" data-id="${siparisId}">Hazırlandı Olarak İşaretle</button>
                </div>
            `;
            
            // HTML'i listeye ekle
            siparisListesiElementi.innerHTML += siparisKartiHtml;
        });
        
        // "Hazırlandı" butonlarına tıklama özelliği ekle
        hazirlandiButonlariniAyarla();

    }, (error) => {
        console.error("Siparişleri dinlerken hata oluştu:", error);
    });
}

/**
 * 4. Adım: "Hazırlandı" Butonlarına Tıklama Olayı
 */
function hazirlandiButonlariniAyarla() {
    const butonlar = document.querySelectorAll('.buton-hazirlandi');
    butonlar.forEach(buton => {
        // Butona daha önce tıklama olayı eklenmediyse ekle
        if (!buton.dataset.listenerEkli) {
            buton.addEventListener('click', function() {
                const siparisId = this.dataset.id;
                // Siparişin durumunu "Yeni"den "Hazırlandı"ya güncelle
                db.collection('siparisler').doc(siparisId).update({
                    durum: "Hazırlandı"
                })
                .then(() => {
                    console.log(siparisId, " nolu sipariş 'Hazırlandı' olarak güncellendi.");
                    // (onSnapshot dinleyicisi durumu değiştiği için
                    // siparişi ekrandan otomatik olarak kaldıracaktır)
                });
            });
            buton.dataset.listenerEkli = 'true';
        }
    });
}


// --- ANA İŞLEM ---
// Sayfa yüklendiğinde siparişleri dinlemeye başla
siparisleriDinle();