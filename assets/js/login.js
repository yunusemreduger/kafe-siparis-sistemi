// 1. Adım: Firebase-init'ten 'auth' servisini içe aktar
import { auth } from './firebase-init.js';

// 2. Adım: HTML elementlerini seç
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('login-email');
const sifreInput = document.getElementById('login-sifre');
const hataMesaji = document.getElementById('login-hata-mesaji');

// 3. Adım: Forma "gönderme" (submit) dinleyicisi ekle
loginForm.addEventListener('submit', (e) => {
    // Sayfanın yeniden yüklenmesini engelle
    e.preventDefault(); 
    
    // Hata mesajını temizle
    hataMesaji.style.display = 'none';

    // Formdaki e-posta ve şifreyi al
    const email = emailInput.value;
    const sifre = sifreInput.value;

    // 4. Adım: Firebase Authentication ile kullanıcı girişi yap
    auth.signInWithEmailAndPassword(email, sifre)
        .then((userCredential) => {
            // BAŞARILI GİRİŞ!
            // Kullanıcı başarıyla giriş yaptı
            console.log('Giriş başarılı:', userCredential.user.email);
            
            // Kullanıcıyı hemen "panel.html" sayfasına yönlendir
            window.location.href = 'panel.html';
        })
        .catch((error) => {
            // BAŞARISIZ GİRİŞ!
            // Hata oluştu (örn: şifre yanlış, kullanıcı bulunamadı)
            console.error('Giriş hatası:', error.message);
            
            // Hata mesajını ekranda göster
            hataMesaji.style.display = 'block';
            
            // Hata mesajını daha spesifik yapabiliriz (opsiyonel)
            if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
                hataMesaji.textContent = 'Hatalı e-posta veya şifre.';
            } else {
                hataMesaji.textContent = 'Bir hata oluştu: ' + error.message;
            }
        });
});