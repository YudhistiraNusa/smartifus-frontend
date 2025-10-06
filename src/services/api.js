// API Service untuk komunikasi dengan backend SMARTIFUS

class ApiService {
    constructor() {
        this.baseURL = window.APP_CONFIG.BACKEND_URL;
        this.requestTimeout = 10000; // 10 detik
        console.log('🌐 API Service initialized:', this.baseURL);
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

        try {
            const config = {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                body: JSON.stringify(options.body),
                signal: controller.signal
            };

            console.log(`📤 Sending request to: ${url}`, options.body);

            const response = await fetch(url, config);
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('📥 Response received:', data);
            
            return data;

        } catch (error) {
            clearTimeout(timeoutId);
            
            if (error.name === 'AbortError') {
                throw new Error('Request timeout - backend tidak merespons');
            }
            
            console.error(`❌ API Request failed [${endpoint}]:`, error);
            throw error;
        }
    }

    async sendTelegramAlert(weight, timestamp) {
        return this.request('/api/telegram/send-alert', {
            body: {
                weight: parseFloat(weight).toFixed(2),
                timestamp: timestamp
            }
        });
    }

    async healthCheck() {
        try {
            const response = await fetch(`${this.baseURL}/health`);
            return response.ok;
        } catch (error) {
            return false;
        }
    }
}

// Singleton instance
const apiService = new ApiService();

// Export named export untuk digunakan oleh module lain
export { apiService };