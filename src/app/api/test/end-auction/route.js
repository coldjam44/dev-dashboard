import auctionEndingManager from '@/services/auctionEndingManager';

export async function POST(req) {
  try {
    const { auctionId } = await req.json();
    
    if (!auctionId) {
      return Response.json({ success: false, message: 'auctionId is required' }, { status: 400 });
    }

    // Mock auction data based on what we know about auction 65
    const mockAuction = {
      id: auctionId,
      auction_info: {
        remaining_time: { expired: true },
        is_active: false,
        status: 'active'
      }
    };

    // Mock auth data (empty for testing)
    const mockAuthData = null;

    console.log(`Testing auction ending for auction ${auctionId}`);

    // Try to trigger the ending process
    try {
      await auctionEndingManager.handleManualEnding(mockAuction, mockAuthData, {
        onSuccess: (result) => {
          console.log(`Auction ${auctionId} ending completed:`, result);
        },
        onError: (error) => {
          console.error(`Auction ${auctionId} ending failed:`, error);
        }
      });

      return Response.json({ success: true, message: `Ending process triggered for auction ${auctionId}` });
    } catch (error) {
      console.error(`Error triggering ending for auction ${auctionId}:`, error);
      return Response.json({ success: false, message: error.message }, { status: 500 });
    }

  } catch (error) {
    console.error('Test endpoint error:', error);
    return Response.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
