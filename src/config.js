// src/config.js
// Konfigurasi SMARTIFUS Frontend (ES Module + backward compatible ke window)

export const APP_CONFIG = {
  BACKEND_URL: "https://smartifus-backend-production.up.railway.app",

  FIREBASE_CONFIG: {
    apiKey: "AIzaSyBDIRSY2vBMdGK10kGVcj5JYkPOGTI6oGc",
    authDomain: "smartifus.firebaseapp.com",
    databaseURL: "https://smartifus-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "smartifus",
    storageBucket: "smartifus.firebasestorage.app",
    messagingSenderId: "307663183811",
    appId: "1:307663183811:web:e6d783e210038da31d6776"
  },

  ALERT_THRESHOLD: 100,
  RESET_THRESHOLD: 120,

  APP_NAME: "SMARTIFUS",
  VERSION: "1.0.0",

  ALERT_COOLDOWN: 300000
};

// Backward compatibility: tetap expose ke window jika kode lama mengandalkannya
window.APP_CONFIG = APP_CONFIG;

console.log('🔧 SMARTIFUS Config loaded:', APP_CONFIG.APP_NAME, APP_CONFIG.VERSION);
