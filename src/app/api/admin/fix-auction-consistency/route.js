import auctionStatusConsistencyService from '@/services/auctionStatusConsistencyService';

/**
 * API endpoint to run auction status consistency check
 * Can be called by cron jobs or manually to fix inconsistent auction states
 * including very old expired auctions
 */
export async function POST(req) {
  try {
    const { dryRun = false, includeOldAuctions = true, oldAuctionThresholdHours = 24 } = await req.json();

    console.log('Starting auction status consistency check via API', {
      dryRun,
      includeOldAuctions,
      oldAuctionThresholdHours
    });

    // Create mock admin auth data for the service
    const adminAuthData = {
      token: process.env.ADMIN_TOKEN || 'admin-token-placeholder',
      user: { id: 'admin', role: 'admin', is_admin: true }
    };

    const result = await auctionStatusConsistencyService.scanAndFixInconsistencies({
      dryRun,
      includeOldAuctions,
      oldAuctionThresholdHours,
      batchSize: 100 // Process more in automated runs
    }, adminAuthData);

    console.log('Auction status consistency check completed:', result);

    return Response.json({
      success: result.success,
      message: result.success
        ? `Processed ${result.total} auctions, fixed ${result.fixed}`
        : `Failed: ${result.error}`,
      stats: result
    });

  } catch (error) {
    console.error('API auction consistency check error:', error);
    return Response.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 });
  }
}