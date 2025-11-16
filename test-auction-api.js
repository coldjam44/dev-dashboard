const axios = require('axios');

// Test if auction API endpoints are accessible
async function testAuctionEndpoints() {
  const auctionId = 38; // Test auction ID

  console.log('Testing auction API endpoints accessibility...');

  try {
    // Test OPTIONS request to check CORS and endpoint availability
    const endAuctionOptions = await axios.options(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/end`
    );
    console.log('End auction endpoint accessible:', endAuctionOptions.status);

    const extendAuctionOptions = await axios.options(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/extend`
    );
    console.log('Extend auction endpoint accessible:', extendAuctionOptions.status);

  } catch (error) {
    console.error('Endpoint test error:', error.message);
    console.log('This is expected if authentication is required');
  }
}

// Test with mock data (don't actually call the endpoints)
function testMockFunctionality() {
  console.log('Testing mock auction functionality...');

  // Mock successful end auction response
  const mockEndResponse = {
    success: true,
    message: 'Auction ended successfully',
    data: {
      auction_id: 38,
      status: 'ended',
      winner: 'user123',
      end_time: new Date().toISOString()
    }
  };

  // Mock successful extend auction response
  const mockExtendResponse = {
    success: true,
    message: 'Auction extended successfully',
    data: {
      auction_id: 38,
      new_end_time: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      extension_minutes: 5
    }
  };

  console.log('Mock end auction response:', JSON.stringify(mockEndResponse, null, 2));
  console.log('Mock extend auction response:', JSON.stringify(mockExtendResponse, null, 2));
}

// Run tests
testAuctionEndpoints();
testMockFunctionality();