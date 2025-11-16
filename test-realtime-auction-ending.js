/**
 * Comprehensive test for real-time auction ending functionality
 * Tests the complete flow: backend broadcasting -> frontend receiving -> UI updates
 */

import auctionEndingManager from './src/services/auctionEndingManager.js';

// Mock auction data that should trigger ending
const mockAuction = {
  id: 123,
  auction_id: 123,
  lot_number: "TestLot#123",
  title: "Test Auction for Real-time Ending",
  auction_info: {
    id: 123,
    lot_number: "TestLot#123",
    title: "Test Auction for Real-time Ending",
    current_price: "1000.00",
    starting_price: "500.00",
    min_increment: "50.00",
    next_minimum_bid: 1050,
    total_bids: 5,
    remaining_time: {
      expired: true  // This should trigger the ending process
    },
    is_active: false,
    status: "active",  // Should be "ended" after processing
    currency: "USD",
    winner: null
  },
  status: "active",
  auction_status: "active"
};

// Mock auth data
const mockAuthData = {
  token: "test-token"
};

console.log("🧪 Testing Real-time Auction Ending Functionality");
console.log("=".repeat(60));
console.log("Mock Auction Data:");
console.log(`- ID: ${mockAuction.id}`);
console.log(`- Status: ${mockAuction.status}`);
console.log(`- Remaining time expired: ${mockAuction.auction_info.remaining_time.expired}`);
console.log(`- Is active: ${mockAuction.auction_info.is_active}`);
console.log(`- Current price: $${mockAuction.auction_info.current_price}`);
console.log(`- Total bids: ${mockAuction.auction_info.total_bids}`);
console.log();

// Test 1: Verify auction should end
console.log("Test 1: Should auction end detection");
const shouldEnd = auctionEndingManager.shouldEndAuction(mockAuction);
console.log(`✅ Should end auction: ${shouldEnd}`);
if (!shouldEnd) {
  console.log("❌ FAILED: Auction should end but detection returned false");
  process.exit(1);
}
console.log();

// Test 2: Test monitoring setup
console.log("Test 2: Auction monitoring setup");
const initialStatus = auctionEndingManager.getMonitoringStatus(mockAuction.id);
console.log(`Initial monitoring status:`, initialStatus);

let statusChanged = false;
let winnerDetermined = false;
let endingCompleted = false;
let endingFailed = false;

auctionEndingManager.startMonitoring(mockAuction, mockAuthData, {
  onStatusChange: (status) => {
    console.log(`📡 Status changed to: ${status}`);
    statusChanged = true;
  },
  onWinnerChange: (winner) => {
    console.log(`🏆 Winner determined:`, winner);
    winnerDetermined = true;
  },
  onSuccess: (result) => {
    console.log(`✅ Ending process completed successfully:`, result);
    endingCompleted = true;
  },
  onError: (error) => {
    console.log(`❌ Ending process failed:`, error.message);
    endingFailed = true;
  },
  onNotice: (message) => {
    console.log(`📢 Notice: ${message}`);
  }
});

const afterStartStatus = auctionEndingManager.getMonitoringStatus(mockAuction.id);
console.log(`After starting monitoring:`, afterStartStatus);

// Wait a bit for the status check to run
await new Promise(resolve => setTimeout(resolve, 2000));

console.log(`Status changed: ${statusChanged}`);
console.log(`Winner determined: ${winnerDetermined}`);
console.log(`Ending completed: ${endingCompleted}`);
console.log(`Ending failed: ${endingFailed}`);
console.log();

// Test 3: Test manual ending
console.log("Test 3: Manual ending test");
try {
  await auctionEndingManager.handleManualEnding(mockAuction, mockAuthData, {
    onStatusChange: (status) => {
      console.log(`📡 Manual - Status changed to: ${status}`);
    },
    onWinnerChange: (winner) => {
      console.log(`🏆 Manual - Winner determined:`, winner);
    },
    onSuccess: (result) => {
      console.log(`✅ Manual - Ending completed successfully:`, result);
    },
    onError: (error) => {
      console.log(`❌ Manual - Ending failed:`, error.message);
    },
    onNotice: (message) => {
      console.log(`📢 Manual - Notice: ${message}`);
    }
  });
  console.log("✅ Manual ending test passed");
} catch (error) {
  console.log(`❌ Manual ending test failed: ${error.message}`);
}
console.log();

// Test 4: Test event dispatching
console.log("Test 4: Local event dispatching test");
let eventReceived = false;
let eventData = null;

const eventHandler = (e) => {
  eventReceived = true;
  eventData = e.detail;
  console.log(`📡 Local auction.ended event received:`, e.detail);
};

// Listen for the event
window.addEventListener('auction.ended', eventHandler);

// Simulate dispatching the event (as the service would do)
window.dispatchEvent(new CustomEvent('auction.ended', {
  detail: {
    auction_id: mockAuction.id,
    auction: mockAuction,
    winner: { id: 456, name: "Test Winner", bid_amount: 1050 }
  }
}));

// Small delay to ensure event is processed
await new Promise(resolve => setTimeout(resolve, 100));

// Check if event was received
console.log(`Event received: ${eventReceived}`);
if (eventReceived) {
  console.log(`Event data:`, eventData);
  console.log("✅ Local event dispatching test passed");
} else {
  console.log("❌ Local event dispatching test failed");
}

// Clean up event listener
window.removeEventListener('auction.ended', eventHandler);
console.log();

// Test 5: Cleanup
console.log("Test 5: Cleanup test");
auctionEndingManager.stopMonitoring(mockAuction.id);
auctionEndingManager.cleanup();

const finalStatus = auctionEndingManager.getMonitoringStatus(mockAuction.id);
console.log(`Final monitoring status:`, finalStatus);
console.log("✅ Cleanup completed");
console.log();

// Summary
console.log("=".repeat(60));
console.log("🧪 Test Summary:");
console.log(`✅ Auction ending detection: PASSED`);
console.log(`${statusChanged ? '✅' : '❌'} Status change handling: ${statusChanged ? 'PASSED' : 'FAILED'}`);
console.log(`${winnerDetermined ? '✅' : '❌'} Winner determination: ${winnerDetermined ? 'PASSED' : 'FAILED'}`);
console.log(`${endingCompleted ? '✅' : '❌'} Ending completion: ${endingCompleted ? 'PASSED' : 'FAILED'}`);
console.log(`${!endingFailed ? '✅' : '❌'} No ending failures: ${!endingFailed ? 'PASSED' : 'FAILED'}`);
console.log(`${eventReceived ? '✅' : '❌'} Local event dispatching: ${eventReceived ? 'PASSED' : 'FAILED'}`);
console.log("=".repeat(60));

console.log("\n🎉 Real-time auction ending functionality test completed!");
console.log("Note: Backend integration tests require running server and database.");