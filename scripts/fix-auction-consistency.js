#!/usr/bin/env node

/**
 * Cron job script to fix auction status consistency
 * This script calls the admin endpoint to automatically fix inconsistent auction states
 * including very old expired auctions that should have been ended long ago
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
 * Fix auction status consistency via admin endpoint
 */
async function fixAuctionConsistency() {
  console.log('Starting auction status consistency fix...');

  try {
    const adminUrl = `${FRONTEND_URL}/api/admin/fix-auction-consistency`;
    console.log(`Calling consistency fix endpoint: ${adminUrl}`);

    const payload = {
      dryRun: false, // Actually fix the issues
      includeOldAuctions: true, // Include very old expired auctions
      oldAuctionThresholdHours: 24 // Consider auctions expired > 24 hours ago as "old"
    };

    const response = await makeRequest(adminUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ADMIN_TOKEN || 'admin'}`
      }
    }, payload);

    console.log('Consistency fix response:', response);

    if (response.success) {
      console.log(`Successfully processed ${response.stats?.total || 0} auctions`);
      console.log(`Fixed: ${response.stats?.fixed || 0}`);
      console.log(`Inconsistent auctions: ${response.stats?.inconsistentCount || 0}`);
      console.log(`Old expired auctions: ${response.stats?.oldExpiredCount || 0}`);
    } else {
      console.error('Consistency fix returned error:', response.message);
    }

  } catch (error) {
    console.error('Error calling consistency fix endpoint:', error.message);
    process.exit(1);
  }
}

// Run the consistency fix
if (require.main === module) {
  fixAuctionConsistency()
    .then(() => {
      console.log('Consistency fix process completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Consistency fix process failed:', error);
      process.exit(1);
    });
}

module.exports = { fixAuctionConsistency };