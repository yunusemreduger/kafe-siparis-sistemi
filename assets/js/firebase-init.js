// 1. Adım: Kendi anahtarlarımızı (config) içe aktar
import { firebaseConfig } from './firebase-config.js';

// 2. Adım: Firebase'i bu anahtarlarla başlat
firebase.initializeApp(firebaseConfig);

// 3. Adım: Servisleri değişkenlere ata (EĞER VARSA KONTROL EDEREK)
// Bu, bir sayfa sadece 'auth'u, diğeri sadece 'firestore'u yüklese bile
// bu dosyanın çökmesini engeller.

let db = null;
if (typeof firebase.firestore === 'function') {
    db = firebase.firestore(); // Firestore kütüphanesi yüklüyse veritabanını başlat
}

let auth = null;
if (typeof firebase.auth === 'function') {
    auth = firebase.auth(); // Auth kütüphanesi yüklüyse kimlik doğrulamayı başlat
}

// 4. Adım: İki servisi de diğer dosyalarda kullanabilmek için dışa aktar
export { db, auth };