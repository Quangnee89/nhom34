/**
 * LAB01 - Client-Server Fundamentals
 * Nhóm 34: Nguyen Ngoc Tue Quang, Mai Xuan Truong, Nguyen Duc Nguyen
 * Static Web Server với Express.js
 */

const express = require('express');
const path = require('path');
const os = require('os');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware để log các request
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url} - ${req.ip}`);
    next();
});

// Middleware để parse JSON
app.use(express.json());

// Custom headers cho tất cả response
app.use((req, res, next) => {
    res.set({
        'X-Lab-Group': 'Nhom-34',
        'X-Server-Info': 'Node.js Express Server',
        'X-Response-Time': Date.now()
    });
    next();
});

// Serve static files từ thư mục public
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint để lấy thông tin server
app.get('/api/server-info', (req, res) => {
    try {
        const serverInfo = {
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            platform: os.platform(),
            architecture: os.arch(),
            nodeVersion: process.version,
            memory: {
                total: Math.round(os.totalmem() / 1024 / 1024) + ' MB',
                free: Math.round(os.freemem() / 1024 / 1024) + ' MB',
                usage: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB'
            },
            cpu: {
                model: os.cpus()[0].model,
                cores: os.cpus().length,
                loadAverage: os.loadavg()
            },
            network: os.networkInterfaces(),
            hostname: os.hostname(),
            requestCount: req.app.locals.requestCount || 0
        };
        
        // Increment request counter
        req.app.locals.requestCount = (req.app.locals.requestCount || 0) + 1;
        
        res.json({
            success: true,
            data: serverInfo,
            message: 'Server information retrieved successfully'
        });
    } catch (error) {
        console.error('Error getting server info:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
});

// API endpoint để test POST request
app.post('/api/test', (req, res) => {
    try {
        const { message, timestamp } = req.body;
        
        res.json({
            success: true,
            received: {
                message,
                timestamp,
                serverTime: new Date().toISOString(),
                clientIP: req.ip,
                userAgent: req.get('User-Agent')
            },
            echo: `Server received: ${message || 'No message provided'}`
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: 'Bad request',
            message: error.message
        });
    }
});

// API endpoint để lấy thống kê file
app.get('/api/file-stats', (req, res) => {
    try {
        const publicDir = path.join(__dirname, 'public');
        const files = fs.readdirSync(publicDir);
        
        const fileStats = files.map(file => {
            const filePath = path.join(publicDir, file);
            const stats = fs.statSync(filePath);
            return {
                name: file,
                size: stats.size,
                modified: stats.mtime,
                type: path.extname(file)
            };
        });
        
        res.json({
            success: true,
            data: {
                totalFiles: files.length,
                files: fileStats,
                directorySize: fileStats.reduce((acc, file) => acc + file.size, 0)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Could not read file statistics',
            message: error.message
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        message: 'Server is running smoothly'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Not Found',
        message: `The requested resource ${req.url} was not found on this server`,
        timestamp: new Date().toISOString()
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Server Error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Something went wrong on the server',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log(`🚀 LAB01 - Client-Server Fundamentals`);
    console.log(`👥 Nhóm 34: Quang, Truong, Nguyen`);
    console.log(`🌐 Server running at http://localhost:${PORT}`);
    console.log(`📊 API endpoints:`);
    console.log(`   GET  /api/server-info - Server information`);
    console.log(`   POST /api/test - Test endpoint`);
    console.log(`   GET  /api/file-stats - File statistics`);
    console.log(`   GET  /api/health - Health check`);
    console.log('='.repeat(50));
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server gracefully...');
    process.exit(0);
});