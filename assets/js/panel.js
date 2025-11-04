// 1. Adım: Firebase servislerini (Auth ve DB) içe aktar
import { db, auth } from './firebase-init.js';

// --- GÜVENLİK KONTROLÜ ---
const yukleniyorEkrani = document.getElementById('yukleniyor-ekrani');
const anaPanel = document.getElementById('ana-panel');
const kullaniciEmailElementi = document.getElementById('kullanici-email');
const cikisButonu = document.getElementById('cikis-butonu');

// --- YENİ EKLENDİ: SES DOSYASINI YÜKLE ---
const siparisSesi = new Audio('assets/sounds/notification.mp3');
siparisSesi.preload = 'auto'; // Sesi önceden yükle
// (Tarayıcılar, kullanıcı sayfayla etkileşime girmeden sesi engelleyebilir)

auth.onAuthStateChanged(user => {
    if (user) {
        yukleniyorEkrani.classList.add('gizli');
        anaPanel.classList.remove('gizli');
        kullaniciEmailElementi.textContent = user.email;
        paneliBaslat();
    } else {
        window.location.href = 'login.html';
    }
});
// --- GÜVENLİK KONTROLÜ BİTTİ ---


/**
 * 2. Adım: Panelin ana fonksiyonları
 */
function paneliBaslat() {
    // --- Sekme (Tab) Navigasyon Mantığı ---
    const tabButonlari = document.querySelectorAll('.tab-button');
    const tabIcerikleri = document.querySelectorAll('.tab-content');

    tabButonlari.forEach(buton => {
        buton.addEventListener('click', () => {
            tabButonlari.forEach(btn => btn.classList.remove('active'));
            tabIcerikleri.forEach(content => content.classList.remove('active'));
            buton.classList.add('active');
            document.getElementById(buton.dataset.tab).classList.add('active');
        });
    });

    // --- Çıkış Yap Butonu ---
    cikisButonu.addEventListener('click', () => {
        auth.signOut();
    });

    // Panelin iki ana bölümünü yükle
    siparisAkisiniBaslat(); // KASA PANELİ
    menuDuzenleyiciyiYukle(); // ADMİN PANELİ
}


/**
 * 3. Adım: BÖLÜM A - SİPARİŞ AKIŞI (KASA)
 * (GÜNCELLENDİ: Ses çalma mantığı eklendi)
 */
let ilkYukleme = true; // Bayrak: Sayfa ilk yüklendiğinde ses çalmasın

function siparisAkisiniBaslat() {
    const siparisListesiElementi = document.getElementById('siparis-akisi-listesi');

    db.collection('siparisler')
      .where("durum", "==", "Yeni")
      .orderBy("siparis_zamani", "asc")
      .onSnapshot((querySnapshot) => { 
        
        siparisListesiElementi.innerHTML = ''; 
        
        if (querySnapshot.empty) {
            siparisListesiElementi.innerHTML = '<p>Bekleyen yeni sipariş yok.</p>';
            ilkYukleme = false; // Liste boşsa, bir sonrakini "yeni" say
            return;
        }

        // --- YENİ EKLENEN SES KODU ---
        // 'onSnapshot' tetiklendiğinde, eğer bu ilk yükleme değilse
        // (yani gerçekten YENİ bir sipariş gelmişse) sesi çal.
        if (!ilkYukleme) {
            console.log("YENİ SİPARİŞ GELDİ! SES ÇALINIYOR...");
            siparisSesi.currentTime = 0; // Sesi her seferinde başa sar
            siparisSesi.play().catch(error => {
                // Modern tarayıcılar, kullanıcı sayfaya tıklamadan
                // otomatik ses çalmayı engelleyebilir. Konsola uyarı basarız.
                console.warn("Ses çalınamadı. Kullanıcının önce sayfaya tıklaması gerekebilir.", error);
            });
        }
        // Artık ilk yükleme bitti, bir sonraki tetikleme "yeni" demektir.
        ilkYukleme = false;
        // --- SES KODU BİTTİ ---


        querySnapshot.forEach((doc) => {
            const siparis = doc.data();
            const siparisId = doc.id;
            const siparisZamani = siparis.siparis_zamani ? siparis.siparis_zamani.toDate().toLocaleTimeString('tr-TR') : 'Bilinmiyor';

            const siparisKartiHtml = `
                <div class="siparis-karti" id="${siparisId}">
                    <h3>MASA: ${siparis.masa_no}</h3>
                    <p>1x ${siparis.urun_adi} (${siparis.urun_fiyat} TL)</p>
                    <p><small>Sipariş Zamanı: ${siparisZamani}</small></p>
                    <button class="buton-hazirlandi" data-id="${siparisId}">Hazırlandı Olarak İşaretle</button>
                </div>
            `;
            siparisListesiElementi.innerHTML += siparisKartiHtml;
        });
        
        hazirlandiButonlariniAyarla();

    }, (error) => {
        console.error("Siparişleri dinlerken hata oluştu:", error);
    });
}

function hazirlandiButonlariniAyarla() {
    document.getElementById('siparis-akisi-listesi').addEventListener('click', function(e) {
        if (e.target && e.target.classList.contains('buton-hazirlandi')) {
            const siparisId = e.target.dataset.id;
            db.collection('siparisler').doc(siparisId).update({
                durum: "Hazırlandı"
            })
            .then(() => console.log(siparisId, " nolu sipariş 'Hazırlandı' olarak güncellendi."));
        }
    });
}


/**
 * 4. Adım: BÖLÜM B - MENÜ DÜZENLEYİCİ (ADMİN)
 * (Bu kısım aynı kaldı)
 */
async function menuDuzenleyiciyiYukle() {
    const formElementi = document.getElementById('menu-duzenleme-formu');
    formElementi.innerHTML = '<p>Menü yükleniyor...</p>';

    try {
        const doc = await db.collection('menu').doc('kafe-menusu').get();
        if (!doc.exists) {
            formElementi.innerHTML = '<p>Hata: kafe-menusu belgesi bulunamadı!</p>';
            return;
        }

        const menuData = doc.data();
        let tumKategorilerHtml = ''; 

        for (const kategoriKey in menuData) {
            if (Array.isArray(menuData[kategoriKey])) { 
                const kategoriBaslik = kategoriKey.replace('_', ' ').toUpperCase();
                const urunListesi = menuData[kategoriKey]; 

                let urunlerHtml = '';
                
                urunListesi.forEach((urun, index) => {
                    urunlerHtml += `
                        <div class="urun-form" data-kategori="${kategoriKey}" data-index="${index}">
                            <input type="text" class="urun-ad" value="${urun.ad}">
                            <input type="number" class="urun-fiyat" value="${urun.fiyat}">
                            <input type="text" class="urun-aciklama" value="${urun.açıklama || urun.aciklama || ''}" placeholder="Açıklama">
                            <button class="buton-kaydet">Güncelle</button>
                            <button class="buton-sil">Sil</button> 
                        </div>
                    `;
                });

                tumKategorilerHtml += `
                    <div class="kategori-duzenle">
                        <h3>${kategoriBaslik}</h3>
                        <div id="form-list-${kategoriKey}">
                            ${urunlerHtml}
                        </div>
                        
                        <div class="yeni-urun-form" data-kategori="${kategoriKey}">
                            <h4>Bu Kategoriye Yeni Ürün Ekle</h4>
                            <input type="text" class="yeni-urun-ad" placeholder="Ürün Adı">
                            <input type="number" class="yeni-urun-fiyat" placeholder="Fiyat">
                            <input type="text" class="yeni-urun-aciklama full-width" placeholder="Açıklama">
                            <input type="text" class="yeni-urun-resim full-width" placeholder="Resim Yolu (örn: assets/images/yeni.jpg)">
                            <button class="buton-yeni-kaydet">Yeni Ürünü Kaydet</button>
                        </div>
                    </div>
                `;
            }
        }
        
        formElementi.innerHTML = tumKategorilerHtml; 
        menuGuncelleButonlariniAyarla(); 
        yeniUrunKaydetButonlariniAyarla(); 
        menuSilButonlariniAyarla(); 

    } catch (error) {
        console.error("Menü düzenleyici yüklenirken hata oluştu:", error);
    }
}

function menuGuncelleButonlariniAyarla() {
    document.getElementById('menu-duzenleme-formu').addEventListener('click', async function(e) {
        if (e.target && e.target.classList.contains('buton-kaydet')) {
            e.preventDefault();
            const buton = e.target;
            const formSatiri = buton.closest('.urun-form');
            
            const kategori = formSatiri.dataset.kategori;
            const index = formSatiri.dataset.index;
            
            const yeniAd = formSatiri.querySelector('.urun-ad').value;
            const yeniFiyat = Number(formSatiri.querySelector('.urun-fiyat').value);
            const yeniAciklama = formSatiri.querySelector('.urun-aciklama').value;

            buton.textContent = 'Kaydediliyor...';
            buton.disabled = true;

            try {
                const docRef = db.collection('menu').doc('kafe-menusu');
                const doc = await docRef.get();
                if (!doc.exists) { throw new Error("Belge bulunamadı!"); }
                
                let guncelMenu = doc.data();
                
                guncelMenu[kategori][index] = {
                    ad: yeniAd,
                    fiyat: yeniFiyat,
                    açıklama: yeniAciklama,
                    resim_url: guncelMenu[kategori][index].resim_url 
                };
                
                await docRef.update(guncelMenu);

                buton.textContent = 'Kaydedildi!';
                buton.style.backgroundColor = 'var(--yesil-renk)';
                
                setTimeout(() => {
                    buton.textContent = 'Güncelle';
                    buton.style.backgroundColor = ''; 
                    buton.disabled = false;
                }, 1500);

            } catch (error) {
                console.error("Menü güncellenirken hata:", error);
            }
        }
    });
}

function yeniUrunKaydetButonlariniAyarla() {
    document.getElementById('menu-duzenleme-formu').addEventListener('click', async function(e) {
        if (e.target && e.target.classList.contains('buton-yeni-kaydet')) {
            e.preventDefault();
            const buton = e.target;
            const form = buton.closest('.yeni-urun-form');
            const kategoriKey = form.dataset.kategori;

            const ad = form.querySelector('.yeni-urun-ad').value;
            const fiyat = Number(form.querySelector('.yeni-urun-fiyat').value);
            const aciklama = form.querySelector('.yeni-urun-aciklama').value;
            const resim_url = form.querySelector('.yeni-urun-resim').value;

            if (!ad || !fiyat || !resim_url) {
                alert('Lütfen en azından Ad, Fiyat ve Resim Yolu alanlarını doldurun.');
                return;
            }

            buton.textContent = 'Ekleniyor...';
            buton.disabled = true;

            const yeniUrun = {
                ad: ad,
                fiyat: fiyat,
                açıklama: aciklama,
                resim_url: resim_url
            };

            try {
                const docRef = db.collection('menu').doc('kafe-menusu');
                await docRef.update({
                    [kategoriKey]: firebase.firestore.FieldValue.arrayUnion(yeniUrun)
                });

                await menuDuzenleyiciyiYukle(); 

            } catch (error) {
                console.error("Yeni ürün eklenirken hata:", error);
                buton.textContent = 'Yeni Ürünü Kaydet';
                buton.disabled = false;
            }
        }
    });
}


/**
 * 6. Adım: SİLME FONKSİYONU
 */
function menuSilButonlariniAyarla() {
    document.getElementById('menu-duzenleme-formu').addEventListener('click', async function(e) {
        if (e.target && e.target.classList.contains('buton-sil')) {
            e.preventDefault();
            
            if (!confirm("Bu ürünü SİLMEK istediğinize emin misiniz? Bu işlem geri alınamaz!")) {
                return; 
            }

            const buton = e.target;
            const formSatiri = buton.closest('.urun-form');
            const kategori = formSatiri.dataset.kategori;
            const index = parseInt(formSatiri.dataset.index, 10); 

            buton.textContent = 'Siliniyor...';
            buton.disabled = true;

            try {
                const docRef = db.collection('menu').doc('kafe-menusu');
                const doc = await docRef.get();
                if (!doc.exists) { throw new Error("Belge bulunamadı!"); }
                
                let guncelMenu = doc.data();
                
                if (guncelMenu[kategori] && guncelMenu[kategori][index] !== undefined) {
                    guncelMenu[kategori].splice(index, 1); // Diziden kaldır
                } else {
                    throw new Error("Silinecek ürünün index'i bulunamadı.");
                }
                
                await docRef.update(guncelMenu); // Güncel (silinmiş) diziyi geri yaz
                
                await menuDuzenleyiciyiYukle(); // Arayüzü yenile

            } catch (error) {
                console.error("Ürün silinirken hata:", error);
                buton.textContent = 'Sil';
                buton.disabled = false;
            }
        }
    });
}