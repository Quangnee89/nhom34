/**
 * LAB01 - HTTP Client Implementation
 * Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen
 * Custom HTTP Client sử dụng built-in Node.js modules
 */

const http = require('http');
const https = require('https');
const url = require('url');
const querystring = require('querystring');

class HTTPClient {
    constructor() {
        this.requestCount = 0;
        this.defaultTimeout = 10000; // 10 seconds
        this.userAgent = 'Lab01-HTTPClient/1.0 (Node.js)';
    }

    /**
     * Thực hiện HTTP/HTTPS request
     * @param {string} requestUrl - URL để request
     * @param {object} options - Tùy chọn request
     * @returns {Promise} Promise với response data
     */
    request(requestUrl, options = {}) {
        return new Promise((resolve, reject) => {
            this.requestCount++;
            const requestId = this.requestCount;
            
            console.log(`\n🔄 [Request #${requestId}] Starting: ${options.method || 'GET'} ${requestUrl}`);
            const startTime = Date.now();

            try {
                const parsedUrl = new URL(requestUrl);
                const isHttps = parsedUrl.protocol === 'https:';
                const httpModule = isHttps ? https : http;

                const requestOptions = {
                    hostname: parsedUrl.hostname,
                    port: parsedUrl.port || (isHttps ? 443 : 80),
                    path: parsedUrl.pathname + parsedUrl.search,
                    method: options.method || 'GET',
                    headers: {
                        'User-Agent': this.userAgent,
                        'Accept': 'application/json, text/html, */*',
                        'Connection': 'keep-alive',
                        ...options.headers
                    },
                    timeout: options.timeout || this.defaultTimeout
                };

                // Thêm Content-Length cho POST requests
                if (options.data) {
                    const postData = typeof options.data === 'string' 
                        ? options.data 
                        : JSON.stringify(options.data);
                    
                    requestOptions.headers['Content-Type'] = options.headers?.['Content-Type'] || 'application/json';
                    requestOptions.headers['Content-Length'] = Buffer.byteLength(postData);
                }

                console.log(`📤 [Request #${requestId}] Headers:`, requestOptions.headers);

                const req = httpModule.request(requestOptions, (res) => {
                    console.log(`📥 [Request #${requestId}] Response: ${res.statusCode} ${res.statusMessage}`);
                    console.log(`📋 [Request #${requestId}] Response Headers:`, res.headers);

                    let responseData = '';
                    
                    res.on('data', (chunk) => {
                        responseData += chunk;
                    });

                    res.on('end', () => {
                        const endTime = Date.now();
                        const duration = endTime - startTime;
                        
                        console.log(`✅ [Request #${requestId}] Completed in ${duration}ms`);
                        console.log(`📊 [Request #${requestId}] Response size: ${responseData.length} bytes`);

                        let parsedData;
                        try {
                            parsedData = JSON.parse(responseData);
                        } catch (e) {
                            parsedData = responseData;
                        }

                        const response = {
                            statusCode: res.statusCode,
                            statusMessage: res.statusMessage,
                            headers: res.headers,
                            data: parsedData,
                            rawData: responseData,
                            duration: duration,
                            requestId: requestId
                        };

                        if (res.statusCode >= 200 && res.statusCode < 300) {
                            resolve(response);
                        } else {
                            reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
                        }
                    });
                });

                req.on('error', (error) => {
                    console.error(`❌ [Request #${requestId}] Error:`, error.message);
                    reject(error);
                });

                req.on('timeout', () => {
                    console.error(`⏱️ [Request #${requestId}] Timeout after ${this.defaultTimeout}ms`);
                    req.destroy();
                    reject(new Error(`Request timeout after ${this.defaultTimeout}ms`));
                });

                // Gửi data nếu có (POST request)
                if (options.data) {
                    const postData = typeof options.data === 'string' 
                        ? options.data 
                        : JSON.stringify(options.data);
                    req.write(postData);
                }

                req.end();

            } catch (error) {
                console.error(`❌ [Request #${requestId}] Setup Error:`, error.message);
                reject(error);
            }
        });
    }

    /**
     * GET request
     */
    get(url, options = {}) {
        return this.request(url, { ...options, method: 'GET' });
    }

    /**
     * POST request
     */
    post(url, data, options = {}) {
        return this.request(url, { 
            ...options, 
            method: 'POST', 
            data,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });
    }

    /**
     * PUT request
     */
    put(url, data, options = {}) {
        return this.request(url, { 
            ...options, 
            method: 'PUT', 
            data,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });
    }

    /**
     * DELETE request
     */
    delete(url, options = {}) {
        return this.request(url, { ...options, method: 'DELETE' });
    }

    /**
     * Lấy thống kê client
     */
    getStats() {
        return {
            totalRequests: this.requestCount,
            userAgent: this.userAgent,
            defaultTimeout: this.defaultTimeout
        };
    }
}

// Test functions
async function runTests() {
    const client = new HTTPClient();
    
    console.log('🧪 LAB01 - HTTP Client Test Suite');
    console.log('👥 Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen');
    console.log('=' * 60);

    // Test 1: GET request to local server
    console.log('\n🧪 Test 1: GET request to local server');
    try {
        const response = await client.get('http://localhost:3000/api/server-info');
        console.log('✅ Local server test successful');
        console.log('📊 Server uptime:', response.data.data.uptime, 'seconds');
    } catch (error) {
        console.error('❌ Local server test failed:', error.message);
        console.log('💡 Make sure server.js is running on port 3000');
    }

    // Test 2: GET request to external API (GitHub)
    console.log('\n🧪 Test 2: GET request to GitHub API');
    try {
        const response = await client.get('https://api.github.com/users/github');
        console.log('✅ GitHub API test successful');
        console.log('📊 GitHub user:', response.data.name);
        console.log('📊 Public repos:', response.data.public_repos);
    } catch (error) {
        console.error('❌ GitHub API test failed:', error.message);
    }

    // Test 3: POST request to JSONPlaceholder
    console.log('\n🧪 Test 3: POST request to JSONPlaceholder');
    try {
        const postData = {
            title: 'Lab01 Test Post',
            body: 'This is a test from Nhom 34 HTTP Client',
            userId: 34
        };
        
        const response = await client.post('https://jsonplaceholder.typicode.com/posts', postData);
        console.log('✅ JSONPlaceholder POST test successful');
        console.log('📊 Created post ID:', response.data.id);
        console.log('📊 Response title:', response.data.title);
    } catch (error) {
        console.error('❌ JSONPlaceholder POST test failed:', error.message);
    }

    // Test 4: POST request to local server
    console.log('\n🧪 Test 4: POST request to local server');
    try {
        const testData = {
            message: 'Hello from HTTP Client!',
            timestamp: new Date().toISOString(),
            group: 'Nhom 34'
        };
        
        const response = await client.post('http://localhost:3000/api/test', testData);
        console.log('✅ Local POST test successful');
        console.log('📊 Server echo:', response.data.echo);
    } catch (error) {
        console.error('❌ Local POST test failed:', error.message);
    }

    // Test 5: Error handling - non-existent server
    console.log('\n🧪 Test 5: Error handling - non-existent server');
    try {
        await client.get('http://localhost:9999/non-existent');
        console.log('❌ This should have failed!');
    } catch (error) {
        console.log('✅ Error handling test successful');
        console.log('📊 Expected error:', error.message);
    }

    // Test 6: HTTPS with invalid certificate (timeout test)
    console.log('\n🧪 Test 6: Timeout test');
    try {
        const client_short_timeout = new HTTPClient();
        client_short_timeout.defaultTimeout = 1; // 1ms timeout
        await client_short_timeout.get('https://httpbin.org/delay/1');
        console.log('❌ This should have timed out!');
    } catch (error) {
        if (error.message.includes('timeout')) {
            console.log('✅ Timeout test successful');
            console.log('📊 Timeout error:', error.message);
        } else {
            console.log('⚠️ Different error than expected:', error.message);
        }
    }

    // Client statistics
    console.log('\n📈 Client Statistics:');
    console.log(client.getStats());
    
    console.log('\n🏁 Test suite completed!');
}

// Export cho sử dụng khác
module.exports = HTTPClient;

// Chạy tests nếu file được execute trực tiếp
if (require.main === module) {
    runTests().catch(console.error);
}