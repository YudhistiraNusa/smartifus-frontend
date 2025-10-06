// Aplikasi Principal SMARTIFUS
import { firebaseService } from './services/firebase.js';
import { apiService } from './services/api.js';

// Main Application Class

class SMARTIFUSApp {
    constructor() {
        this.currentWeight = null;
        this.telegramAlertSent = false;
        this.lastAlertTime = null;
        this.weightHistory = [];
        this.maxHistoryPoints = 20;
        this.chart = null;
        
        this.init();
    }

    async init() {
        try {
            console.log('🚀 Initializing SMARTIFUS App...');
            
            // Initialize chart
            this.initializeChart();
            
            // Start Firebase monitoring
            firebaseService.startWeightMonitoring((weight, timestamp) => {
                this.handleWeightUpdate(weight, timestamp);
            });
            
            // Test backend connection
            const isBackendHealthy = await apiService.healthCheck();
            if (isBackendHealthy) {
                this.showNotification('Backend terhubung', 'success');
            } else {
                this.showNotification('Backend tidak merespons', 'warning');
            }
            
            console.log('✅ SMARTIFUS App initialized successfully');
            this.showNotification('Sistem monitoring aktif', 'success');
            
        } catch (error) {
            console.error('❌ Failed to initialize app:', error);
            this.showNotification('Gagal menginisialisasi aplikasi: ' + error.message, 'error');
        }
    }

    handleWeightUpdate(weight, timestamp) {
        this.currentWeight = weight;
        
        // Update UI
        this.updateWeightDisplay(weight);
        this.updateStatus(weight);
        
        // Update history and chart
        this.updateHistory(weight, timestamp);
        
        // Check for alerts
        this.checkAlerts(weight, timestamp);
        
        // Update last update time
        document.getElementById('lastUpdate').textContent = timestamp;
    }

    updateWeightDisplay(weight) {
        const element = document.getElementById('currentWeight');
        if (element) {
            element.textContent = weight.toFixed(2);
            
            // Visual feedback berdasarkan berat
            if (weight < 100) {
                element.className = 'weight-value warning';
            } else if (weight < 150) {
                element.className = 'weight-value caution';
            } else {
                element.className = 'weight-value normal';
            }
        }
    }

    updateStatus(weight) {
        const element = document.getElementById('currentStatus');
        if (!element) return;

        if (weight < 100) {
            element.textContent = 'HAMPIR HABIS 🚨';
            element.className = 'status-value warning';
        } else if (weight < 150) {
            element.textContent = 'MENIPIS ⚠️';
            element.className = 'status-value caution';
        } else {
            element.textContent = 'NORMAL ✅';
            element.className = 'status-value normal';
        }
    }

    updateHistory(weight, timestamp) {
        // Add to history
        this.weightHistory.push({
            weight: weight,
            timestamp: timestamp,
            time: new Date().toLocaleTimeString('id-ID', { 
                hour: '2-digit', 
                minute: '2-digit',
                second: '2-digit'
            })
        });

        // Maintain history size
        if (this.weightHistory.length > this.maxHistoryPoints) {
            this.weightHistory.shift();
        }

        // Update chart
        this.updateChart();
    }

    initializeChart() {
        const ctx = document.getElementById('weightChart');
        if (!ctx) return;

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Berat Infus (g)',
                    data: [],
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'Berat (gram)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Waktu'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true
                    }
                }
            }
        });
    }

    updateChart() {
        if (!this.chart || this.weightHistory.length === 0) return;

        const labels = this.weightHistory.map(entry => entry.time);
        const data = this.weightHistory.map(entry => entry.weight);

        this.chart.data.labels = labels;
        this.chart.data.datasets[0].data = data;
        this.chart.update();
    }

    checkAlerts(weight, timestamp) {
        const now = Date.now();
        const cooldown = window.APP_CONFIG.ALERT_COOLDOWN;

        // Check jika sudah melewati cooldown period atau belum pernah kirim alert
        const canSendAlert = !this.lastAlertTime || (now - this.lastAlertTime) > cooldown;

        // Trigger alert jika berat di bawah threshold dan boleh kirim alert
        if (weight < window.APP_CONFIG.ALERT_THRESHOLD && !this.telegramAlertSent && canSendAlert) {
            this.sendTelegramAlert(weight, timestamp);
            this.telegramAlertSent = true;
            this.lastAlertTime = now;
        }

        // Reset alert flag jika berat kembali di atas reset threshold
        if (weight > window.APP_CONFIG.RESET_THRESHOLD && this.telegramAlertSent) {
            this.telegramAlertSent = false;
            this.showNotification('Status infus: Normal', 'success');
        }
    }

    async sendTelegramAlert(weight, timestamp) {
        this.showNotification(`Mengirim alert Telegram: ${weight.toFixed(2)}g`, 'warning');
        
        try {
            this.showNotification('Mengirim peringatan ke Telegram...', 'info');
            
            const result = await apiService.sendTelegramAlert(weight, timestamp);
            
            if (result.success) {
                this.showNotification('✅ Peringatan terkirim ke Telegram', 'success');
                console.log('📨 Telegram alert sent successfully:', result);
            } else {
                throw new Error(result.error || 'Unknown error from backend');
            }
            
        } catch (error) {
            console.error('❌ Failed to send Telegram alert:', error);
            this.showNotification(`❌ Gagal mengirim alert: ${error.message}`, 'error');
            
            // Fallback: Browser notification
            this.showBrowserNotification(weight, timestamp);
        }
    }

    showBrowserNotification(weight, timestamp) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('⚠️ PERINGATAN SMARTIFUS', {
                body: `Berat infus: ${weight.toFixed(2)}g - HAMPIR HABIS!\nWaktu: ${timestamp}`,
                icon: '/icons/icon-192.png',
                tag: 'smartifus-alert'
            });
        }
    }

    showNotification(message, type = 'info') {
        const container = document.getElementById('alertsContainer');
        if (!container) return;

        const notification = document.createElement('div');
        notification.className = `alert-item ${type}`;
        
        const timestamp = new Date().toLocaleTimeString('id-ID');
        
        notification.innerHTML = `
            <div class="alert-content">${message}</div>
            <div class="alert-time">${timestamp}</div>
        `;

        // Add to top
        container.insertBefore(notification, container.firstChild);

        // Auto remove setelah 10 detik untuk pesan info/success
        if (type === 'info' || type === 'success') {
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.style.opacity = '0';
                    setTimeout(() => {
                        if (notification.parentNode) {
                            notification.parentNode.removeChild(notification);
                        }
                    }, 300);
                }
            }, 10000);
        }

        // Log ke console
        console.log(`[${type.toUpperCase()}] ${message}`);
    }
}

// Initialize app ketika DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.smartifusApp = new SMARTIFUSApp();
});

// Request notification permission
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}


// Testing Telegram

// Fungsi testing manual
window.testTelegramAlert = async function() {
    if (window.smartifusApp) {
        const weight = 95.5;
        const timestamp = new Date().toLocaleString('id-ID');
        window.smartifusApp.showNotification('Mengirim test Telegram...', 'info');
        await window.smartifusApp.sendTelegramAlert(weight, timestamp);
    }
};

window.simulateWeightChange = function(weight) {
    if (window.smartifusApp) {
        const timestamp = new Date().toLocaleString('id-ID');
        window.smartifusApp.handleWeightUpdate(weight, timestamp);
        window.smartifusApp.showNotification(`Simulasi berat: ${weight}g`, 'info');
    }
};

// Testing Telegram