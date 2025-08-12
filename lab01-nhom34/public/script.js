/**
 * LAB01 - Client-side JavaScript
 * Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen
 * Interactive frontend với AJAX và real-time updates
 */

class ClientApp {
    constructor() {
        this.requestCount = 0;
        this.responseTimes = [];
        this.isOnline = false;
        this.serverTime = null;
        this.timeInterval = null;
        
        this.initializeApp();
        this.setupEventListeners();
        this.startHealthCheck();
        this.updateServerTime();
    }

    /**
     * Khởi tạo ứng dụng
     */
    initializeApp() {
        console.log('🚀 LAB01 Client App Initialized');
        console.log('👥 Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen');
        
        this.showToast('Ứng dụng đã khởi tạo thành công!', 'success');
        this.loadServerInfo();
        this.logActivity('Ứng dụng client khởi tạo thành công');
    }

    /**
     * Thiết lập event listeners
     */
    setupEventListeners() {
        // Refresh button
        const refreshBtn = document.getElementById('refreshBtn');
        refreshBtn?.addEventListener('click', () => this.loadServerInfo());

        // API Test button
        const testApiBtn = document.getElementById('testApiBtn');
        testApiBtn?.addEventListener('click', () => this.testAPI());

        // File Stats button
        const fileStatsBtn = document.getElementById('fileStatsBtn');
        fileStatsBtn?.addEventListener('click', () => this.loadFileStats());

        // Enter key cho API tester
        const testMessage = document.getElementById('testMessage');
        testMessage?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.testAPI();
            }
        });
    }

    /**
     * Thực hiện AJAX request
     */
    async makeRequest(url, options = {}) {
        const startTime = Date.now();
        this.requestCount++;
        
        try {
            const defaultOptions = {
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-Client-Info': 'Lab01-WebClient'
                }
            };

            const requestOptions = {
                ...defaultOptions,
                ...options,
                headers: { ...defaultOptions.headers, ...options.headers }
            };

            const response = await fetch(url, requestOptions);
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            this.responseTimes.push(responseTime);
            this.updateNetworkStats();
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            this.logActivity(`✅ ${options.method || 'GET'} ${url} - ${response.status} (${responseTime}ms)`, 'success');
            
            return {
                data,
                status: response.status,
                statusText: response.statusText,
                responseTime,
                headers: Object.fromEntries(response.headers.entries())
            };
            
        } catch (error) {
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            this.logActivity(`❌ ${options.method || 'GET'} ${url} - Error: ${error.message}`, 'error');
            this.showToast(`Request failed: ${error.message}`, 'error');
            
            throw error;
        }
    }

    /**
     * Load server information
     */
    async loadServerInfo() {
        const loadingCard = document.getElementById('loadingCard');
        const serverInfoGrid = document.getElementById('serverInfoGrid');
        
        if (loadingCard) {
            loadingCard.style.display = 'block';
        }
        
        try {
            const response = await this.makeRequest('/api/server-info');
            const serverInfo = response.data.data;
            
            this.displayServerInfo(serverInfo);
            this.isOnline = true;
            this.updateServerStatus();
            
        } catch (error) {
            console.error('Error loading server info:', error);
            this.isOnline = false;
            this.updateServerStatus();
            this.displayErrorCard('Không thể tải thông tin server');
        }
        
        if (loadingCard) {
            loadingCard.style.display = 'none';
        }
    }

    /**
     * Hiển thị thông tin server
     */
    displayServerInfo(serverInfo) {
        const serverInfoGrid = document.getElementById('serverInfoGrid');
        
        const infoCards = [
            {
                title: 'System Information',
                icon: 'fas fa-desktop',
                items: {
                    'Platform': serverInfo.platform,
                    'Architecture': serverInfo.architecture,
                    'Node Version': serverInfo.nodeVersion,
                    'Hostname': serverInfo.hostname
                }
            },
            {
                title: 'Memory Usage',
                icon: 'fas fa-memory',
                items: {
                    'Total Memory': serverInfo.memory.total,
                    'Free Memory': serverInfo.memory.free,
                    'Process Usage': serverInfo.memory.usage
                }
            },
            {
                title: 'Performance',
                icon: 'fas fa-tachometer-alt',
                items: {
                    'Uptime': this.formatUptime(serverInfo.uptime),
                    'CPU Cores': serverInfo.cpu.cores,
                    'CPU Model': serverInfo.cpu.model.split(' ').slice(0, 3).join(' '),
                    'Load Average': serverInfo.cpu.loadAverage[0].toFixed(2)
                }
            },
            {
                title: 'Request Statistics',
                icon: 'fas fa-chart-line',
                items: {
                    'Server Time': new Date(serverInfo.timestamp).toLocaleString('vi-VN'),
                    'Request Count': serverInfo.requestCount || 0,
                    'Client Requests': this.requestCount,
                    'Avg Response': this.getAverageResponseTime() + 'ms'
                }
            }
        ];

        serverInfoGrid.innerHTML = infoCards.map(card => `
            <div class="info-card">
                <h3><i class="${card.icon}"></i> ${card.title}</h3>
                <div class="info-grid">
                    ${Object.entries(card.items).map(([key, value]) => `
                        <div class="info-item">
                            <span class="info-label">${key}:</span>
                            <span class="info-value">${value}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    /**
     * Hiển thị error card
     */
    displayErrorCard(message) {
        const serverInfoGrid = document.getElementById('serverInfoGrid');
        serverInfoGrid.innerHTML = `
            <div class="info-card">
                <div class="loading-spinner">
                    <i class="fas fa-exclamation-triangle" style="color: var(--danger-color)"></i>
                    <p style="color: var(--danger-color)">${message}</p>
                    <button class="btn btn-primary" onclick="app.loadServerInfo()">
                        <i class="fas fa-retry"></i> Thử lại
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Test API endpoint
     */
    async testAPI() {
        const testMessage = document.getElementById('testMessage');
        const apiResponse = document.getElementById('apiResponse');
        const testApiBtn = document.getElementById('testApiBtn');
        
        const message = testMessage?.value || 'Hello from Nhom 34!';
        
        // Disable button during request
        if (testApiBtn) {
            testApiBtn.disabled = true;
            testApiBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Testing...';
        }
        
        try {
            const testData = {
                message: message,
                timestamp: new Date().toISOString(),
                group: 'Nhom 34',
                members: [
                    '2212447 Nguyen Ngoc Tue Quang',
                    '2212484 Mai Xuan Truong', 
                    '2212429 Nguyen Duc Nguyen'
                ]
            };
            
            const response = await this.makeRequest('/api/test', {
                method: 'POST',
                body: JSON.stringify(testData)
            });
            
            if (apiResponse) {
                apiResponse.innerHTML = `
                    <strong>✅ API Test Successful!</strong><br>
                    <strong>Echo:</strong> ${response.data.echo}<br>
                    <strong>Server Time:</strong> ${new Date(response.data.received.serverTime).toLocaleString('vi-VN')}<br>
                    <strong>Client IP:</strong> ${response.data.received.clientIP}<br>
                    <strong>Response Time:</strong> ${response.responseTime}ms
                `;
                apiResponse.classList.add('show');
            }
            
            this.showToast('API test thành công!', 'success');
            
        } catch (error) {
            if (apiResponse) {
                apiResponse.innerHTML = `
                    <strong>❌ API Test Failed!</strong><br>
                    <strong>Error:</strong> ${error.message}
                `;
                apiResponse.style.borderLeftColor = 'var(--danger-color)';
                apiResponse.classList.add('show');
            }
        } finally {
            // Re-enable button
            if (testApiBtn) {
                testApiBtn.disabled = false;
                testApiBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Test API';
            }
        }
    }

    /**
     * Load file statistics
     */
    async loadFileStats() {
        const fileStats = document.getElementById('fileStats');
        const fileStatsBtn = document.getElementById('fileStatsBtn');
        
        // Disable button during request
        if (fileStatsBtn) {
            fileStatsBtn.disabled = true;
            fileStatsBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        }
        
        try {
            const response = await this.makeRequest('/api/file-stats');
            const stats = response.data.data;
            
            if (fileStats) {
                fileStats.innerHTML = `
                    <div class="file-summary">
                        <strong>📊 File Summary:</strong><br>
                        Total Files: ${stats.totalFiles}<br>
                        Directory Size: ${this.formatBytes(stats.directorySize)}<br><br>
                    </div>
                    ${stats.files.map(file => `
                        <div class="file-item">
                            <div class="file-info">
                                <span class="file-name">📄 ${file.name}</span>
                                <small>${new Date(file.modified).toLocaleString('vi-VN')}</small>
                            </div>
                            <span class="file-size">${this.formatBytes(file.size)}</span>
                        </div>
                    `).join('')}
                `;
                fileStats.classList.add('show');
            }
            
            this.showToast('File statistics loaded successfully!', 'success');
            
        } catch (error) {
            if (fileStats) {
                fileStats.innerHTML = `
                    <div style="color: var(--danger-color)">
                        ❌ Could not load file statistics: ${error.message}
                    </div>
                `;
                fileStats.classList.add('show');
            }
        } finally {
            // Re-enable button
            if (fileStatsBtn) {
                fileStatsBtn.disabled = false;
                fileStatsBtn.innerHTML = '<i class="fas fa-chart-bar"></i> Get File Stats';
            }
        }
    }

    /**
     * Update server status indicator
     */
    updateServerStatus() {
        const serverStatus = document.getElementById('serverStatus');
        if (serverStatus) {
            if (this.isOnline) {
                serverStatus.className = 'status-indicator online';
                serverStatus.innerHTML = '<i class="fas fa-circle"></i><span>Online</span>';
            } else {
                serverStatus.className = 'status-indicator offline';
                serverStatus.innerHTML = '<i class="fas fa-circle"></i><span>Offline</span>';
            }
        }
    }

    /**
     * Update network statistics
     */
    updateNetworkStats() {
        const requestCount = document.getElementById('requestCount');
        const avgResponseTime = document.getElementById('avgResponseTime');
        const lastRequest = document.getElementById('lastRequest');
        
        if (requestCount) {
            requestCount.textContent = this.requestCount;
        }
        
        if (avgResponseTime) {
            avgResponseTime.textContent = this.getAverageResponseTime() + 'ms';
        }
        
        if (lastRequest) {
            lastRequest.textContent = new Date().toLocaleTimeString('vi-VN');
        }
    }

    /**
     * Start health check interval
     */
    startHealthCheck() {
        setInterval(async () => {
            try {
                await this.makeRequest('/api/health');
                if (!this.isOnline) {
                    this.isOnline = true;
                    this.updateServerStatus();
                    this.showToast('Server connection restored', 'success');
                }
            } catch (error) {
                if (this.isOnline) {
                    this.isOnline = false;
                    this.updateServerStatus();
                    this.showToast('Server connection lost', 'warning');
                }
            }
        }, 30000); // Check every 30 seconds
    }

    /**
     * Update server time display
     */
    updateServerTime() {
        this.timeInterval = setInterval(() => {
            const now = new Date();
            const timeElement = document.querySelector('.time-display .time');
            const dateElement = document.querySelector('.time-display .date');
            
            if (timeElement) {
                timeElement.textContent = now.toLocaleTimeString('vi-VN');
            }
            
            if (dateElement) {
                dateElement.textContent = now.toLocaleDateString('vi-VN', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
            }
        }, 1000);
    }

    /**
     * Log activity to monitor
     */
    logActivity(message, type = 'info') {
        const activityList = document.getElementById('activityList');
        if (!activityList) return;
        
        const logEntry = document.createElement('li');
        logEntry.className = `log-entry ${type}`;
        logEntry.textContent = `[${new Date().toLocaleTimeString('vi-VN')}] ${message}`;
        
        // Insert at the beginning
        activityList.insertBefore(logEntry, activityList.firstChild);
        
        // Keep only last 10 entries
        while (activityList.children.length > 10) {
            activityList.removeChild(activityList.lastChild);
        }
    }

    /**
     * Show toast notification
     */
    showToast(message, type = 'info', duration = 3000) {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) return;
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'fa-check-circle' : 
                    type === 'error' ? 'fa-exclamation-circle' :
                    type === 'warning' ? 'fa-exclamation-triangle' : 
                    'fa-info-circle';
        
        toast.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="fas ${icon}"></i>
                <span>${message}</span>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after duration
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toastContainer.removeChild(toast);
                    }
                }, 300);
            }
        }, duration);
    }

    /**
     * Utility functions
     */
    getAverageResponseTime() {
        if (this.responseTimes.length === 0) return 0;
        const sum = this.responseTimes.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.responseTimes.length);
    }

    formatUptime(seconds) {
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m ${secs}s`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * Performance monitoring
     */
    startPerformanceMonitoring() {
        // Monitor page load performance
        window.addEventListener('load', () => {
            const perfData = performance.getEntriesByType('navigation')[0];
            const loadTime = perfData.loadEventEnd - perfData.loadEventStart;
            
            this.logActivity(`Page loaded in ${loadTime.toFixed(2)}ms`, 'success');
            
            // Monitor resource loading
            const resources = performance.getEntriesByType('resource');
            const totalSize = resources.reduce((total, resource) => {
                return total + (resource.transferSize || 0);
            }, 0);
            
            this.logActivity(`Total resources: ${resources.length}, Size: ${this.formatBytes(totalSize)}`);
        });
        
        // Monitor network connectivity
        window.addEventListener('online', () => {
            this.showToast('Network connection restored', 'success');
            this.logActivity('Network connection restored', 'success');
        });
        
        window.addEventListener('offline', () => {
            this.showToast('Network connection lost', 'warning');
            this.logActivity('Network connection lost', 'error');
        });
    }

    /**
     * Keyboard shortcuts
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl + R for refresh
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.loadServerInfo();
                this.showToast('Data refreshed via keyboard shortcut', 'info');
            }
            
            // Ctrl + T for API test
            if (e.ctrlKey && e.key === 't') {
                e.preventDefault();
                this.testAPI();
            }
            
            // Ctrl + F for file stats
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.loadFileStats();
            }
        });
    }

    /**
     * Debug mode
     */
    enableDebugMode() {
        window.debugApp = {
            stats: () => ({
                requestCount: this.requestCount,
                responseTimes: this.responseTimes,
                averageResponseTime: this.getAverageResponseTime(),
                isOnline: this.isOnline
            }),
            makeRequest: (url, options) => this.makeRequest(url, options),
            showToast: (message, type) => this.showToast(message, type),
            logActivity: (message, type) => this.logActivity(message, type)
        };
        
        console.log('🐛 Debug mode enabled. Use window.debugApp to access debug functions.');
    }

    /**
     * Error handling
     */
    setupErrorHandling() {
        window.addEventListener('error', (e) => {
            this.logActivity(`JavaScript Error: ${e.message}`, 'error');
            console.error('Global error:', e.error);
        });
        
        window.addEventListener('unhandledrejection', (e) => {
            this.logActivity(`Unhandled Promise Rejection: ${e.reason}`, 'error');
            console.error('Unhandled promise rejection:', e.reason);
        });
    }

    /**
     * Initialize additional features
     */
    initializeExtras() {
        this.startPerformanceMonitoring();
        this.setupKeyboardShortcuts();
        this.enableDebugMode();
        this.setupErrorHandling();
        
        // Add smooth scrolling
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
        
        // Add loading states to all buttons
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', function() {
                if (!this.disabled) {
                    this.style.transform = 'scale(0.95)';
                    setTimeout(() => {
                        this.style.transform = '';
                    }, 100);
                }
            });
        });
    }
}

// CSS Animation keyframes for toast slide out
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
    
    .info-card, .feature-card, .tech-card {
        animation: fadeInUp 0.6s ease forwards;
        opacity: 0;
        transform: translateY(30px);
    }
    
    .info-card:nth-child(1) { animation-delay: 0.1s; }
    .info-card:nth-child(2) { animation-delay: 0.2s; }
    .info-card:nth-child(3) { animation-delay: 0.3s; }
    .info-card:nth-child(4) { animation-delay: 0.4s; }
    
    @keyframes fadeInUp {
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(style);

// Initialize the application when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ClientApp();
    app.initializeExtras();
    
    console.log('🎉 LAB01 Client Application fully loaded!');
    console.log('👥 Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen');
    console.log('⌨️  Keyboard shortcuts:');
    console.log('   Ctrl + R: Refresh data');
    console.log('   Ctrl + T: Test API');
    console.log('   Ctrl + F: Get file stats');
    console.log('🐛 Use window.debugApp for debug functions');
});