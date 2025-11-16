#!/usr/bin/env node

/**
 * Backend auction ending processor
 * This script calls the admin endpoint to automatically end expired auctions
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || 'https://backend.motorssooq.com';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:49160'; // Next.js dev server
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

/**
 * Make HTTPS request with proper error handling
 */
function makeRequest(url, options = {}, data = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;

    const reqOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = client.request(reqOptions, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(result);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${result.message || body}`));
          }
        } catch (e) {
          reject(new Error(`Invalid JSON response: ${body}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      const jsonData = JSON.stringify(data);
      req.setHeader('Content-Type', 'application/json');
      req.setHeader('Content-Length', Buffer.byteLength(jsonData));
      req.write(jsonData);
    }

    req.end();
  });
}

/**
 * Process expired auctions via admin endpoint
 */
async function processExpiredAuctions() {
  console.log('Starting expired auction processing via admin endpoint...');

  try {
    const adminUrl = `${FRONTEND_URL}/api/admin/process-expired-auctions`;
    console.log(`Calling admin endpoint: ${adminUrl}`);

    const response = await makeRequest(adminUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ADMIN_TOKEN || 'admin'}`
      }
    });

    console.log('Admin endpoint response:', response);

    if (response.success) {
      console.log(`Successfully processed ${response.stats?.processed || 0} auctions`);
      console.log(`Successful endings: ${response.stats?.successful || 0}`);
      console.log(`Errors: ${response.stats?.errors || 0}`);
    } else {
      console.error('Admin endpoint returned error:', response.message);
    }

  } catch (error) {
    console.error('Error calling admin endpoint:', error.message);
    process.exit(1);
  }
}

// Run the processor
if (require.main === module) {
  processExpiredAuctions()
    .then(() => {
      console.log('Process completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Process failed:', error);
      process.exit(1);
    });
}

module.exports = { processExpiredAuctions };