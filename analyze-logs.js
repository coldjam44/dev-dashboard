#!/usr/bin/env node

/**
 * Auction Dashboard Log Analyzer
 * Reads the auction-debug.log file and analyzes the auction dashboard flow
 */

const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'logs', 'auction-debug.log');

function analyzeLogs() {
  if (!fs.existsSync(logFile)) {
    console.log('❌ No log file found at:', logFile);
    console.log('Please run the auction extension test first to generate logs.');
    return;
  }

  console.log('📄 Reading auction debug logs...\n');

  const logContent = fs.readFileSync(logFile, 'utf8');
  const logLines = logContent.split('\n').filter(line => line.trim());

  if (logLines.length === 0) {
    console.log('📭 Log file is empty. No auction extension activity detected.');
    return;
  }

  console.log(`📊 Found ${logLines.length} log entries\n`);

  // Parse and categorize logs
  const categories = {
    pageLoads: [],
    apiRequests: [],
    apiResponses: [],
    realtimeEvents: [],
    countdownUpdates: [],
    auctionUpdates: [],
    errors: []
  };

  logLines.forEach((line, index) => {
    const logNumber = index + 1;

    if (line.includes('/api/auctions response:')) {
      categories.apiResponses.push({ line, number: logNumber });
    } else if (line.includes('🔄 [AuctionCard] Updating countdown display')) {
      categories.countdownUpdates.push({ line, number: logNumber });
    } else if (line.includes('✅ [AuctionCard] Using Pusher timer data') ||
               line.includes('✅ [AuctionCard] Setting countdown from Pusher data') ||
               line.includes('✅ [AuctionCard] Fallback countdown calculation')) {
      categories.realtimeEvents.push({ line, number: logNumber });
    } else if (line.includes('⏰ [AuctionCard] Setting countdown to')) {
      categories.countdownUpdates.push({ line, number: logNumber });
    } else if (line.includes('Auction extended, updating end time') ||
               line.includes('Auction ended, updating winner')) {
      categories.auctionUpdates.push({ line, number: logNumber });
    } else if (line.includes('Realtime payload (auction):')) {
      categories.realtimeEvents.push({ line, number: logNumber });
    } else if (line.includes('[ERROR]') || line.includes('❌') || line.includes('Failed to')) {
      categories.errors.push({ line, number: logNumber });
    }
  });

  // Analyze the flow
  console.log('🔍 AUCTION DASHBOARD FLOW ANALYSIS\n');

  console.log('� PAGE LOADS:');
  if (categories.pageLoads.length === 0) {
    console.log('   ❌ No page load events detected');
  } else {
    categories.pageLoads.forEach(load => {
      console.log(`   ✅ Line ${load.number}: ${load.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('📡 API REQUESTS:');
  if (categories.apiRequests.length === 0) {
    console.log('   ❌ No API requests detected');
  } else {
    categories.apiRequests.forEach(req => {
      console.log(`   ✅ Line ${req.number}: ${req.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('📥 API RESPONSES:');
  if (categories.apiResponses.length === 0) {
    console.log('   ❌ No API responses detected');
  } else {
    categories.apiResponses.forEach(res => {
      console.log(`   ✅ Line ${res.number}: ${res.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('🔄 REALTIME EVENTS:');
  if (categories.realtimeEvents.length === 0) {
    console.log('   ❌ No realtime events detected');
  } else {
    categories.realtimeEvents.forEach(event => {
      console.log(`   ✅ Line ${event.number}: ${event.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('📊 COUNTDOWN UPDATES:');
  if (categories.countdownUpdates.length === 0) {
    console.log('   ❌ No countdown updates detected');
  } else {
    categories.countdownUpdates.forEach(countdown => {
      console.log(`   ✅ Line ${countdown.number}: ${countdown.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('� AUCTION UPDATES:');
  if (categories.auctionUpdates.length === 0) {
    console.log('   ❌ No auction updates detected');
  } else {
    categories.auctionUpdates.forEach(update => {
      console.log(`   ✅ Line ${update.number}: ${update.line.split('] ')[1]}`);
    });
  }
  console.log('');

  console.log('❌ ERRORS:');
  if (categories.errors.length === 0) {
    console.log('   ✅ No errors detected');
  } else {
    categories.errors.forEach(error => {
      console.log(`   ❌ Line ${error.number}: ${error.line.split('] ')[1]}`);
    });
  }
  console.log('');

  // Flow analysis
  console.log('🎯 FLOW ANALYSIS:\n');

  const hasApiResponse = categories.apiResponses.length > 0;
  const hasRealtimeEvents = categories.realtimeEvents.length > 0;
  const hasCountdownUpdates = categories.countdownUpdates.length > 0;
  const hasAuctionUpdates = categories.auctionUpdates.length > 0;
  const hasErrors = categories.errors.length > 0;

  if (!hasApiResponse) {
    console.log('❌ ISSUE: No API responses detected. The auction dashboard may not be loading data.');
  } else if (hasErrors) {
    console.log('❌ ISSUE: Errors detected in the logs. Check the error messages above.');
  } else if (!hasRealtimeEvents && !hasCountdownUpdates) {
    console.log('⚠️  WARNING: API loaded but no realtime events or countdown updates detected.');
    console.log('   This could mean Pusher connection issues or timer calculation problems.');
  } else if (hasRealtimeEvents && hasCountdownUpdates) {
    console.log('✅ Auction dashboard is working properly!');
    console.log('   - API data loading: ✅');
    console.log('   - Realtime events: ✅');
    console.log('   - Countdown updates: ✅');
    if (hasAuctionUpdates) {
      console.log('   - Auction updates: ✅');
    }
  } else {
    console.log('🤔 Partial functionality detected. Some components may not be working correctly.');
  }

  console.log('\n📋 RAW LOGS (last 10 entries):');
  const lastEntries = logLines.slice(-10);
  lastEntries.forEach((line, i) => {
    console.log(`${logLines.length - 10 + i + 1}: ${line}`);
  });
}

// Clear logs function
function clearLogs() {
  if (fs.existsSync(logFile)) {
    fs.unlinkSync(logFile);
    console.log('🗑️  Logs cleared successfully');
  } else {
    console.log('📭 No log file to clear');
  }
}

// Main execution
const command = process.argv[2];

if (command === 'clear') {
  clearLogs();
} else {
  analyzeLogs();
}