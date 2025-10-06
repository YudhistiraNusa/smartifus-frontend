// Import modular Firebase API
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.4/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/9.6.4/firebase-database.js";
import { APP_CONFIG } from '../config.js';
const FIREBASE_CONFIG = APP_CONFIG.FIREBASE_CONFIG;

console.log('executing services/firebase.js');

// Firebase Service untuk SMARTIFUS
class FirebaseService {
    constructor() {
        this.db = null;
        this.weightRef = null;
        this.isConnected = false;
        this.init();
    }

    init() {
        try {
            // Inisialisasi Firebase
            const app = initializeApp(FIREBASE_CONFIG)
            this.db = getDatabase(app);

            // Pantau status koneksi
            this.setupConnectionMonitoring();

            console.log('🔥 Firebase initialized successfully');
            this.logSystem('Firebase connected', 'success');

        } catch (error) {
            console.error('❌ Firebase initialization failed:', error);
            this.logSystem('Firebase connection failed: ' + error.message, 'error');
        }
    }

    setupConnectionMonitoring() {
        const connectedRef = ref(this.db, ".info/connected");

        onValue(connectedRef, (snap) => {
            this.isConnected = snap.val() === true;

            if (this.isConnected) {
                console.log('📡 Firebase: Connected');
                this.logSystem('Terhubung ke database real-time', 'success');
            } else {
                console.log('🔌 Firebase: Disconnected');
                this.logSystem('Koneksi database terputus', 'warning');
            }
        });
    }

    // Listen untuk perubahan data berat infus
    startWeightMonitoring(callback) {
        if (!this.db) {
            console.error('Firebase not initialized');
            return;
        }

        this.weightRef = ref(this.db, 'infusionWeight');

        onValue(this.weightRef, (snapshot) => {
            const weight = snapshot.val();
            const timestamp = new Date().toLocaleString('id-ID');

            if (weight !== null) {
                console.log(`📊 Weight update: ${weight}g`);
                callback(parseFloat(weight), timestamp);
            } else {
                console.log('📊 No weight data available');
                this.logSystem('Data berat tidak tersedia', 'warning');
            }
        }, {
            onlyOnce: false
        });

        console.log('👂 Started weight monitoring');
    }

    stopWeightMonitoring() {
        if (this.weightRef) {
            // Firebase modular API belum punya .off() langsung, jadi bisa dibiarkan kosong atau pakai workaround
            console.log('🛑 Stopped weight monitoring (manual cleanup may be needed)');
        }
    }

    logSystem(message, type = 'info') {
        if (window.smartifusApp) {
            window.smartifusApp.showNotification(message, type);
        }
    }
}

// Singleton instance
const firebaseService = new FirebaseService();
export { firebaseService };
console.log('firebaseService exported');


