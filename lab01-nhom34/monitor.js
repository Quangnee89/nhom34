/**
 * LAB01 - Network Monitoring Tool
 * Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen
 * Advanced network monitoring và performance analysis
 */

const HTTPClient = require('./client');
const fs = require('fs').promises;
const path = require('path');

class NetworkMonitor {
    constructor() {
        this.client = new HTTPClient();
        this.monitoringActive = false;
        this.stats = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            totalResponseTime: 0,
            minResponseTime: Infinity,
            maxResponseTime: 0,
            averageResponseTime: 0,
            requestsPerSecond: 0,
            bytesTransferred: 0,
            errorTypes: {},
            statusCodes: {},
            endpoints: {}
        };
        this.monitoringInterval = null;
        this.logFile = path.join(__dirname, 'logs', `network-monitor-${new Date().toISOString().split('T')[0]}.log`);
        
        this.initializeLogging();
    }

    /**
     * Utility functions
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Export statistics to CSV
     */
    async exportStatsToCSV() {
        const csvFile = path.join(path.dirname(this.logFile), `network-stats-${Date.now()}.csv`);
        
        const csvHeader = 'Endpoint,Requests,Success,Failed,SuccessRate,AvgResponseTime,TotalTime\n';
        const csvRows = Object.entries(this.stats.endpoints).map(([endpoint, stats]) => {
            const successRate = (stats.success / stats.requests * 100).toFixed(2);
            return `"${endpoint}",${stats.requests},${stats.success},${stats.failed},${successRate}%,${stats.avgTime.toFixed(2)}ms,${stats.totalTime}ms`;
        }).join('\n');
        
        const csvContent = csvHeader + csvRows;
        
        try {
            await fs.writeFile(csvFile, csvContent);
            await this.log(`📊 Stats exported to CSV: ${csvFile}`);
            return csvFile;
        } catch (error) {
            await this.log(`❌ Failed to export CSV: ${error.message}`);
            throw error;
        }
    }

    /**
     * Generate HTML report
     */
    async generateHTMLReport() {
        const htmlFile = path.join(path.dirname(this.logFile), `network-report-${Date.now()}.html`);
        
        const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Network Monitor Report - Nhóm 34</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; color: #2563eb; margin-bottom: 30px; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .stat-card { background: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #2563eb; }
        .stat-card h3 { margin: 0 0 10px 0; color: #1e293b; }
        .stat-card .value { font-size: 24px; font-weight: bold; color: #2563eb; }
        .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .table th, .table td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        .table th { background: #f1f5f9; font-weight: bold; color: #374151; }
        .success { color: #10b981; }
        .error { color: #ef4444; }
        .footer { text-align: center; margin-top: 30px; color: #64748b; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Network Monitor Report</h1>
            <p>Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen</p>
            <p>Generated: ${new Date().toLocaleString('vi-VN')}</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <h3>Total Requests</h3>
                <div class="value">${this.stats.totalRequests}</div>
            </div>
            <div class="stat-card">
                <h3>Success Rate</h3>
                <div class="value success">${(this.stats.successfulRequests / this.stats.totalRequests * 100).toFixed(1)}%</div>
            </div>
            <div class="stat-card">
                <h3>Average Response Time</h3>
                <div class="value">${this.stats.averageResponseTime.toFixed(2)}ms</div>
            </div>
            <div class="stat-card">
                <h3>Data Transferred</h3>
                <div class="value">${this.formatBytes(this.stats.bytesTransferred)}</div>
            </div>
        </div>

        <h2>Endpoint Statistics</h2>
        <table class="table">
            <thead>
                <tr>
                    <th>Endpoint</th>
                    <th>Requests</th>
                    <th>Success</th>
                    <th>Failed</th>
                    <th>Success Rate</th>
                    <th>Avg Response Time</th>
                </tr>
            </thead>
            <tbody>
                ${Object.entries(this.stats.endpoints).map(([endpoint, stats]) => `
                    <tr>
                        <td>${endpoint}</td>
                        <td>${stats.requests}</td>
                        <td class="success">${stats.success}</td>
                        <td class="error">${stats.failed}</td>
                        <td>${(stats.success / stats.requests * 100).toFixed(1)}%</td>
                        <td>${stats.avgTime.toFixed(2)}ms</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        ${Object.keys(this.stats.statusCodes).length > 0 ? `
        <h2>Status Code Distribution</h2>
        <table class="table">
            <thead>
                <tr><th>Status Code</th><th>Count</th><th>Percentage</th></tr>
            </thead>
            <tbody>
                ${Object.entries(this.stats.statusCodes).map(([code, count]) => `
                    <tr>
                        <td>${code}</td>
                        <td>${count}</td>
                        <td>${(count / this.stats.totalRequests * 100).toFixed(1)}%</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        ` : ''}

        ${Object.keys(this.stats.errorTypes).length > 0 ? `
        <h2>Error Distribution</h2>
        <table class="table">
            <thead>
                <tr><th>Error Type</th><th>Count</th><th>Percentage</th></tr>
            </thead>
            <tbody>
                ${Object.entries(this.stats.errorTypes).map(([error, count]) => `
                    <tr>
                        <td class="error">${error}</td>
                        <td>${count}</td>
                        <td>${(count / this.stats.failedRequests * 100).toFixed(1)}%</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        ` : ''}

        <div class="footer">
            <p>LAB01 - Client-Server Fundamentals | Network Monitoring Tool</p>
        </div>
    </div>
</body>
</html>`;

        try {
            await fs.writeFile(htmlFile, htmlContent);
            await this.log(`📊 HTML report generated: ${htmlFile}`);
            return htmlFile;
        } catch (error) {
            await this.log(`❌ Failed to generate HTML report: ${error.message}`);
            throw error;
        }
    }
}

// CLI Interface
async function main() {
    const monitor = new NetworkMonitor();
    const args = process.argv.slice(2);
    const command = args[0];

    console.log('🔍 LAB01 - Network Monitor');
    console.log('👥 Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen');
    console.log('=' * 70);

    switch (command) {
        case 'single':
            const url = args[1] || 'http://localhost:3000/api/health';
            const method = args[2] || 'GET';
            console.log(`🔄 Testing single request: ${method} ${url}`);
            
            const result = await monitor.monitorRequest(url, { method });
            if (result.success) {
                console.log(`✅ Success: ${result.response.statusCode} - ${result.responseTime}ms`);
            } else {
                console.log(`❌ Failed: ${result.error.message} - ${result.responseTime}ms`);
            }
            break;

        case 'batch':
            console.log('🔄 Running batch monitoring...');
            const batchRequests = [
                { url: 'http://localhost:3000/api/health', options: { method: 'GET' } },
                { url: 'http://localhost:3000/api/server-info', options: { method: 'GET' } },
                { url: 'https://api.github.com/users/github', options: { method: 'GET' } }
            ];
            
            await monitor.batchMonitor(batchRequests, { concurrency: 2, iterations: 3 });
            monitor.printFinalStats();
            break;

        case 'load':
            const loadUrl = args[1] || 'http://localhost:3000/api/health';
            const duration = parseInt(args[2]) || 30;
            const rps = parseInt(args[3]) || 5;
            
            console.log(`🚀 Starting load test: ${rps} RPS for ${duration}s`);
            const loadResult = await monitor.loadTest(loadUrl, { duration, rps });
            console.log(`📊 Load test completed: ${loadResult.actualRPS.toFixed(2)} actual RPS`);
            break;

        case 'benchmark':
            console.log('🎯 Running comprehensive benchmark...');
            await monitor.benchmark();
            break;

        case 'monitor':
            const interval = parseInt(args[1]) || 5000;
            monitor.startRealTimeMonitoring(interval);
            break;

        case 'report':
            console.log('📊 Generating reports...');
            
            // Run some sample requests first
            const sampleRequests = [
                { url: 'http://localhost:3000/api/health', options: { method: 'GET' } },
                { url: 'http://localhost:3000/api/server-info', options: { method: 'GET' } },
                { url: 'https://jsonplaceholder.typicode.com/posts/1', options: { method: 'GET' } }
            ];
            
            await monitor.batchMonitor(sampleRequests, { iterations: 5 });
            
            const csvFile = await monitor.exportStatsToCSV();
            const htmlFile = await monitor.generateHTMLReport();
            
            console.log(`📊 Reports generated:`);
            console.log(`   CSV: ${csvFile}`);
            console.log(`   HTML: ${htmlFile}`);
            break;

        default:
            console.log(`
📖 Usage: node monitor.js <command> [options]

Commands:
  single [url] [method]     - Test single request (default: GET localhost:3000/api/health)
  batch                     - Run batch monitoring with predefined requests
  load <url> <duration> <rps> - Load test (default: localhost:3000/api/health 30s 5rps)
  benchmark                 - Run comprehensive benchmark suite  
  monitor [interval]        - Real-time monitoring (default: 5000ms interval)
  report                    - Generate CSV and HTML reports

Examples:
  node monitor.js single http://localhost:3000/api/health GET
  node monitor.js load http://localhost:3000/api/health 60 10
  node monitor.js monitor 3000
  node monitor.js benchmark
  node monitor.js report

💡 Make sure your server is running on localhost:3000 before testing!
            `);
            break;
    }
}

// Export for use in other modules
module.exports = NetworkMonitor;

// Run CLI if this file is executed directly
if (require.main === module) {
    main().catch(console.error);
}
     * Khởi tạo logging directory
     */
    async initializeLogging() {
        try {
            await fs.mkdir(path.dirname(this.logFile), { recursive: true });
            await this.log('🚀 Network Monitor initialized');
            console.log(`📝 Logging to: ${this.logFile}`);
        } catch (error) {
            console.error('Failed to initialize logging:', error.message);
        }
    }

    /**
     * Ghi log với timestamp
     */
    async log(message) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] ${message}\n`;
        
        try {
            await fs.appendFile(this.logFile, logEntry);
            console.log(logEntry.trim());
        } catch (error) {
            console.error('Failed to write log:', error.message);
        }
    }

    /**
     * Theo dõi single request với detailed metrics
     */
    async monitorRequest(url, options = {}) {
        const startTime = Date.now();
        const requestId = Date.now() + Math.random();
        
        await this.log(`🔄 [${requestId}] Starting request: ${options.method || 'GET'} ${url}`);
        
        try {
            const response = await this.client.request(url, options);
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            // Update statistics
            this.updateStats(url, options, response, responseTime, true);
            
            await this.log(`✅ [${requestId}] Success: ${response.statusCode} - ${responseTime}ms`);
            
            return {
                success: true,
                response,
                responseTime,
                requestId
            };
            
        } catch (error) {
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            // Update statistics
            this.updateStats(url, options, null, responseTime, false, error);
            
            await this.log(`❌ [${requestId}] Failed: ${error.message} - ${responseTime}ms`);
            
            return {
                success: false,
                error,
                responseTime,
                requestId
            };
        }
    }

    /**
     * Cập nhật thống kê
     */
    updateStats(url, options, response, responseTime, success, error = null) {
        const method = options.method || 'GET';
        const endpoint = `${method} ${url}`;
        
        this.stats.totalRequests++;
        this.stats.totalResponseTime += responseTime;
        
        if (success) {
            this.stats.successfulRequests++;
            this.stats.statusCodes[response.statusCode] = (this.stats.statusCodes[response.statusCode] || 0) + 1;
            
            // Estimate bytes transferred (rough calculation)
            const responseSize = response.rawData ? response.rawData.length : 0;
            this.stats.bytesTransferred += responseSize;
        } else {
            this.stats.failedRequests++;
            const errorType = error.code || error.message.split(' ')[0];
            this.stats.errorTypes[errorType] = (this.stats.errorTypes[errorType] || 0) + 1;
        }
        
        // Update response time stats
        this.stats.minResponseTime = Math.min(this.stats.minResponseTime, responseTime);
        this.stats.maxResponseTime = Math.max(this.stats.maxResponseTime, responseTime);
        this.stats.averageResponseTime = this.stats.totalResponseTime / this.stats.totalRequests;
        
        // Update endpoint stats
        if (!this.stats.endpoints[endpoint]) {
            this.stats.endpoints[endpoint] = {
                requests: 0,
                success: 0,
                failed: 0,
                totalTime: 0,
                avgTime: 0
            };
        }
        
        const endpointStat = this.stats.endpoints[endpoint];
        endpointStat.requests++;
        endpointStat.totalTime += responseTime;
        endpointStat.avgTime = endpointStat.totalTime / endpointStat.requests;
        
        if (success) {
            endpointStat.success++;
        } else {
            endpointStat.failed++;
        }
    }

    /**
     * Batch monitoring với load testing capabilities
     */
    async batchMonitor(requests, options = {}) {
        const {
            concurrency = 5,
            delay = 1000,
            iterations = 1
        } = options;
        
        await this.log(`🔄 Starting batch monitoring: ${requests.length} requests x ${iterations} iterations`);
        await this.log(`⚙️  Concurrency: ${concurrency}, Delay: ${delay}ms`);
        
        const allResults = [];
        
        for (let iteration = 0; iteration < iterations; iteration++) {
            await this.log(`🔁 Iteration ${iteration + 1}/${iterations}`);
            
            // Execute requests in batches with controlled concurrency
            for (let i = 0; i < requests.length; i += concurrency) {
                const batch = requests.slice(i, i + concurrency);
                const batchPromises = batch.map(req => this.monitorRequest(req.url, req.options));
                
                const batchResults = await Promise.allSettled(batchPromises);
                allResults.push(...batchResults);
                
                // Delay between batches
                if (i + concurrency < requests.length && delay > 0) {
                    await this.sleep(delay);
                }
            }
            
            // Delay between iterations
            if (iteration < iterations - 1 && delay > 0) {
                await this.sleep(delay);
            }
        }
        
        await this.log(`✅ Batch monitoring completed: ${allResults.length} total requests`);
        return allResults;
    }

    /**
     * Load testing cho server
     */
    async loadTest(url, options = {}) {
        const {
            duration = 60, // seconds
            rps = 10, // requests per second
            method = 'GET',
            data = null
        } = options;
        
        await this.log(`🚀 Starting load test: ${url}`);
        await this.log(`⚙️  Duration: ${duration}s, RPS: ${rps}, Method: ${method}`);
        
        const startTime = Date.now();
        const endTime = startTime + (duration * 1000);
        const interval = 1000 / rps;
        
        const results = [];
        let requestCount = 0;
        
        while (Date.now() < endTime) {
            const batchStart = Date.now();
            
            // Send requests for this second
            const promises = [];
            for (let i = 0; i < rps && Date.now() < endTime; i++) {
                promises.push(this.monitorRequest(url, { method, data }));
                requestCount++;
            }
            
            const batchResults = await Promise.allSettled(promises);
            results.push(...batchResults);
            
            // Calculate how long to wait for next batch
            const batchDuration = Date.now() - batchStart;
            const remainingTime = Math.max(0, 1000 - batchDuration);
            
            if (remainingTime > 0) {
                await this.sleep(remainingTime);
            }
        }
        
        const totalDuration = Date.now() - startTime;
        const actualRPS = (requestCount * 1000) / totalDuration;
        
        await this.log(`✅ Load test completed: ${requestCount} requests in ${totalDuration}ms`);
        await this.log(`📊 Actual RPS: ${actualRPS.toFixed(2)}`);
        
        return {
            totalRequests: requestCount,
            duration: totalDuration,
            actualRPS,
            results
        };
    }

    /**
     * Performance benchmark cho different scenarios
     */
    async benchmark() {
        await this.log('🎯 Starting comprehensive benchmark');
        
        const scenarios = [
            {
                name: 'Local Server Health Check',
                url: 'http://localhost:3000/api/health',
                options: { method: 'GET' }
            },
            {
                name: 'Local Server Info',
                url: 'http://localhost:3000/api/server-info',
                options: { method: 'GET' }
            },
            {
                name: 'Local POST Test',
                url: 'http://localhost:3000/api/test',
                options: {
                    method: 'POST',
                    data: {
                        message: 'Benchmark test from Nhom 34',
                        timestamp: new Date().toISOString()
                    }
                }
            },
            {
                name: 'External API - GitHub',
                url: 'https://api.github.com/users/github',
                options: { method: 'GET' }
            },
            {
                name: 'External API - JSONPlaceholder',
                url: 'https://jsonplaceholder.typicode.com/posts/1',
                options: { method: 'GET' }
            }
        ];
        
        const benchmarkResults = {};
        
        for (const scenario of scenarios) {
            await this.log(`🧪 Benchmarking: ${scenario.name}`);
            
            // Reset stats for this scenario
            const originalStats = { ...this.stats };
            this.resetStats();
            
            // Run multiple requests for this scenario
            const requests = Array(10).fill(scenario);
            const results = await this.batchMonitor(requests, { concurrency: 3, delay: 100 });
            
            benchmarkResults[scenario.name] = {
                scenario,
                stats: { ...this.stats },
                results
            };
            
            // Restore original stats
            this.stats = originalStats;
        }
        
        await this.generateBenchmarkReport(benchmarkResults);
        return benchmarkResults;
    }

    /**
     * Generate detailed benchmark report
     */
    async generateBenchmarkReport(benchmarkResults) {
        const report = {
            timestamp: new Date().toISOString(),
            summary: {
                totalScenarios: Object.keys(benchmarkResults).length,
                overall: this.stats
            },
            scenarios: benchmarkResults
        };
        
        const reportFile = path.join(path.dirname(this.logFile), `benchmark-report-${Date.now()}.json`);
        
        try {
            await fs.writeFile(reportFile, JSON.stringify(report, null, 2));
            await this.log(`📊 Benchmark report saved: ${reportFile}`);
            
            // Generate human-readable summary
            await this.printBenchmarkSummary(benchmarkResults);
            
        } catch (error) {
            await this.log(`❌ Failed to save benchmark report: ${error.message}`);
        }
    }

    /**
     * Print human-readable benchmark summary
     */
    async printBenchmarkSummary(benchmarkResults) {
        console.log('\n' + '='.repeat(80));
        console.log('📊 BENCHMARK SUMMARY - NHÓM 34');
        console.log('='.repeat(80));
        
        for (const [name, result] of Object.entries(benchmarkResults)) {
            const stats = result.stats;
            const successRate = (stats.successfulRequests / stats.totalRequests * 100).toFixed(1);
            
            console.log(`\n🎯 ${name}`);
            console.log(`   Requests: ${stats.totalRequests} | Success: ${successRate}%`);
            console.log(`   Avg Time: ${stats.averageResponseTime.toFixed(2)}ms`);
            console.log(`   Min Time: ${stats.minResponseTime}ms | Max Time: ${stats.maxResponseTime}ms`);
            
            if (stats.failedRequests > 0) {
                console.log(`   Errors: ${JSON.stringify(stats.errorTypes)}`);
            }
        }
        
        console.log('\n' + '='.repeat(80));
    }

    /**
     * Real-time monitoring với live dashboard
     */
    startRealTimeMonitoring(interval = 5000) {
        if (this.monitoringActive) {
            console.log('⚠️  Monitoring already active');
            return;
        }
        
        this.monitoringActive = true;
        console.log('🔄 Starting real-time monitoring...');
        console.log('Press Ctrl+C to stop monitoring');
        
        const urls = [
            'http://localhost:3000/api/health',
            'http://localhost:3000/api/server-info'
        ];
        
        let urlIndex = 0;
        
        this.monitoringInterval = setInterval(async () => {
            const url = urls[urlIndex % urls.length];
            urlIndex++;
            
            await this.monitorRequest(url);
            this.printRealTimeStats();
            
        }, interval);
        
        // Graceful shutdown
        process.on('SIGINT', () => {
            this.stopRealTimeMonitoring();
        });
    }

    /**
     * Stop real-time monitoring
     */
    stopRealTimeMonitoring() {
        if (!this.monitoringActive) return;
        
        this.monitoringActive = false;
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
        }
        
        console.log('\n🛑 Monitoring stopped');
        this.printFinalStats();
        process.exit(0);
    }

    /**
     * Print real-time statistics
     */
    printRealTimeStats() {
        console.clear();
        console.log('🔄 REAL-TIME NETWORK MONITOR - NHÓM 34');
        console.log('='.repeat(50));
        console.log(`Requests: ${this.stats.totalRequests} | Success: ${this.stats.successfulRequests} | Failed: ${this.stats.failedRequests}`);
        console.log(`Avg Response: ${this.stats.averageResponseTime.toFixed(2)}ms`);
        console.log(`Min: ${this.stats.minResponseTime}ms | Max: ${this.stats.maxResponseTime}ms`);
        console.log(`Bytes Transferred: ${this.formatBytes(this.stats.bytesTransferred)}`);
        
        if (Object.keys(this.stats.statusCodes).length > 0) {
            console.log(`Status Codes: ${JSON.stringify(this.stats.statusCodes)}`);
        }
        
        if (Object.keys(this.stats.errorTypes).length > 0) {
            console.log(`Errors: ${JSON.stringify(this.stats.errorTypes)}`);
        }
        
        console.log('\nPress Ctrl+C to stop monitoring...');
    }

    /**
     * Print final statistics
     */
    printFinalStats() {
        console.log('\n📊 FINAL STATISTICS');
        console.log('='.repeat(50));
        console.log(JSON.stringify(this.stats, null, 2));
    }

    /**
     * Reset statistics
     */
    resetStats() {
        this.stats = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            totalResponseTime: 0,
            minResponseTime: Infinity,
            maxResponseTime: 0,
            averageResponseTime: 0,
            requestsPerSecond: 0,
            bytesTransferred: 0,
            errorTypes: {},
            statusCodes: {},
            endpoints: {}
        };
    }

    /**