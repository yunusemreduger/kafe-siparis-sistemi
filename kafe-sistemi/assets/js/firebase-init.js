// 1. Adım: Kendi anahtarlarımızı (config) içe aktar
import { firebaseConfig } from './firebase-config.js';

// 2. Adım: Firebase'i bu anahtarlarla başlat (initialize)
// (Bu kod, index.html'deki Firebase kütüphanelerinin (compat.js) 
// yüklenmiş olmasını bekler ve 'firebase' objesini tanır)
firebase.initializeApp(firebaseConfig);

// 3. Adım: Veritabanı servisini (Firestore) bir değişkene ata
// 'compat' sürümünü kullandığımız için firebase.firestore() diyoruz.
const db = firebase.firestore();

// 4. Adım: 'db' değişkenini 'main.js' gibi diğer dosyalarda kullanabilmek için dışa aktar
export { db };