import auctionEndingManager from '@/services/auctionEndingManager';

/**
 * Admin endpoint to automatically end expired auctions
 * This endpoint can be called by cron jobs or background processes
 * without requiring user authentication
 */
export async function POST(req) {
  try {
    console.log('Processing expired auctions via admin endpoint');

    // Get all auctions that need to be ended
    // This would typically come from a database query, but for now we'll use the manager's logic
    // In a real implementation, you'd query the database directly for expired auctions

    // For now, we'll create a mock implementation that demonstrates the concept
    // In production, this should query the database for auctions where:
    // - remaining_time.expired = true
    // - status != 'ended'

    const mockExpiredAuctions = [
      // This would be populated from database query
      // Example: { id: 65, auction_info: { remaining_time: { expired: true }, is_active: false, status: 'active' } }
    ];

    let processedCount = 0;
    let successCount = 0;
    let errorCount = 0;

    for (const auction of mockExpiredAuctions) {
      try {
        console.log(`Processing expired auction ${auction.id}`);

        // Create mock auth data for admin operations
        const adminAuthData = {
          token: process.env.ADMIN_TOKEN || 'admin-token-placeholder',
          user: { id: 'admin', role: 'admin' }
        };

        // Use the auction ending manager to handle the ending
        await new Promise((resolve, reject) => {
          auctionEndingManager.handleManualEnding(auction, adminAuthData, {
            onSuccess: (result) => {
              console.log(`Successfully ended auction ${auction.id}`);
              successCount++;
              resolve(result);
            },
            onError: (error) => {
              console.error(`Failed to end auction ${auction.id}:`, error);
              errorCount++;
              reject(error);
            }
          });
        });

        processedCount++;

        // Small delay to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`Error processing auction ${auction.id}:`, error.message);
        errorCount++;
      }
    }

    return Response.json({
      success: true,
      message: `Processed ${processedCount} auctions`,
      stats: {
        processed: processedCount,
        successful: successCount,
        errors: errorCount
      }
    });

  } catch (error) {
    console.error('Admin auction processing error:', error);
    return Response.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 });
  }
}