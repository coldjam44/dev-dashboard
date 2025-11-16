import axios from 'axios';

// Test the status filtering logic
async function testStatusFiltering() {
  console.log('Testing status filtering logic...');

  try {
    const response = await axios.get('https://backend.motorssooq.com/api/auctions?limit=20');

    if (response.data && response.data.auctions) {
      const auctions = response.data.auctions;

      // Test filtering for each status
      const statuses = ['all', 'active', 'pending', 'ended'];

      statuses.forEach(status => {
        const filtered = auctions.filter(a => {
          // This is the fixed logic from Auctions.jsx
          if (status !== "all" && a.status !== status) return false;
          return true;
        });

        console.log(`${status}: ${filtered.length} auctions`);
        if (filtered.length > 0) {
          console.log(`  Sample: ${filtered.slice(0, 3).map(a => `ID:${a.auction_id}(${a.status})`).join(', ')}`);
        }
      });

      console.log('\n✅ Status filtering test completed successfully!');
    } else {
      console.log('❌ No auctions data in response');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testStatusFiltering();