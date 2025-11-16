import axios from 'axios';

async function testGetAllAuctions() {
  console.log('Testing getAllAuctions API endpoint...');

  try {
    const response = await axios.get('http://localhost:8000/api/auctions?limit=2');
    console.log('✅ API call successful');
    console.log('Status:', response.status);
    console.log('Data structure check:');

    if (response.data && Array.isArray(response.data)) {
      console.log('✅ Response is an array');

      if (response.data.length > 0) {
        const firstAuction = response.data[0];
        console.log('First auction keys:', Object.keys(firstAuction));

        // Check required fields
        const requiredFields = [
          'auction_id', 'lot_number', 'title', 'main_image', 'main_image_url',
          'remaining_time', 'bids_count', 'current_price', 'starting_price',
          'location', 'seller', 'status', 'seller_avatar'
        ];

        const missingFields = requiredFields.filter(field => !(field in firstAuction));
        if (missingFields.length === 0) {
          console.log('✅ All required fields present');
        } else {
          console.log('❌ Missing fields:', missingFields);
        }

        // Check seller structure
        if (firstAuction.seller && typeof firstAuction.seller === 'object') {
          console.log('✅ Seller is an object');
          if ('seller_name' in firstAuction.seller || 'name' in firstAuction.seller) {
            console.log('✅ Seller has name field');
          } else {
            console.log('❌ Seller missing name field');
          }
        } else {
          console.log('❌ Seller is not an object');
        }

        console.log('Sample auction data:', JSON.stringify(firstAuction, null, 2));
      } else {
        console.log('❌ No auctions returned');
      }
    } else {
      console.log('❌ Response is not an array');
      console.log('Response data:', response.data);
    }

  } catch (error) {
    console.error('❌ API call failed:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testGetAllAuctions();