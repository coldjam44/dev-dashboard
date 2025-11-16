/**
 * Test script to verify auction ending manager functionality
 * Run this to test the automatic ending for auction ID 65
 */

import auctionEndingManager from './src/services/auctionEndingManager.js';

// Mock auction data for testing (based on real data from auction 65)
const mockAuction = {
  id: 65,
  auction_id: 65,
  lot_number: "Lot#124790",
  title: "sdasda",
  auction_info: {
    id: 65,
    lot_number: "Lot#124790",
    title: "sdasda",
    current_price: "1161615.00",
    starting_price: "232323.00",
    min_increment: "232323.00",
    next_minimum_bid: 1393938,
    total_bids: 4,
    remaining_time: {
      expired: true  // This should trigger the ending process
    },
    is_active: false,
    status: "active",  // This is the problematic field - should be "ended"
    currency: "دينار أردني",
    winner: null
  }
};

// Mock auth data
const mockAuthData = {
  token: "test-token"  // In real scenario, this would be a valid JWT
};

console.log("Testing Auction Ending Manager for Auction ID 65");
console.log("Current auction status:", mockAuction.auction_info.status);
console.log("Remaining time expired:", mockAuction.auction_info.remaining_time.expired);
console.log("Is active:", mockAuction.auction_info.is_active);
console.log("Winner:", mockAuction.auction_info.winner);

// Test the manager's shouldEndAuction method
const shouldEnd = auctionEndingManager.shouldEndAuction(mockAuction);
console.log("Should end auction:", shouldEnd);

// Test monitoring status
const monitoringStatus = auctionEndingManager.getMonitoringStatus(65);
console.log("Initial monitoring status:", monitoringStatus);

// Start monitoring (this would normally be done by the hook)
console.log("Starting monitoring...");
auctionEndingManager.startMonitoring(mockAuction, mockAuthData, {
  onStatusChange: (status) => {
    console.log("Status changed to:", status);
  },
  onWinnerChange: (winner) => {
    console.log("Winner determined:", winner);
  },
  onSuccess: (result) => {
    console.log("Ending process completed successfully:", result);
  },
  onError: (error) => {
    console.log("Ending process failed:", error);
  }
});

// Check monitoring status after starting
setTimeout(() => {
  const monitoringStatusAfter = auctionEndingManager.getMonitoringStatus(65);
  console.log("Monitoring status after starting:", monitoringStatusAfter);

  // Clean up
  auctionEndingManager.stopMonitoring(65);
  console.log("Monitoring stopped");

  // Final cleanup
  setTimeout(() => {
    auctionEndingManager.cleanup();
    console.log("Test completed");
  }, 1000);
}, 2000);