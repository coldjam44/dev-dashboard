/**
 * Test script to verify auction status consistency service functionality
 * Run this to test the detection and fixing of inconsistent auction states
 */

// Simple logger for Node.js environment
const logger = {
  log: (...args) => console.log('[LOG]', ...args),
  warn: (...args) => console.warn('[WARN]', ...args),
  error: (...args) => console.error('[ERROR]', ...args),
  info: (...args) => console.info('[INFO]', ...args),
  debug: (...args) => console.debug('[DEBUG]', ...args)
};

// Mock axios for testing
const mockAxios = {
  get: async (url, config) => {
    console.log(`[MOCK] GET ${url}`);
    // Return mock data for testing
    return {
      data: {
        data: [
          {
            id: 65,
            auction_info: {
              title: "Test Auction",
              status: "active",
              end_time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
              remaining_time: { expired: true }
            }
          }
        ]
      }
    };
  }
};

// Mock auctionEndingService
const mockAuctionEndingService = {
  endAuction: async (auction, authData, options) => {
    console.log(`[MOCK] Ending auction ${auction.id}`);
    return { success: true, auction: { id: auction.id, status: 'ended', winner: null } };
  }
};

// Simple version of the service for testing
class AuctionStatusConsistencyService {
  constructor() {
    this.isProcessing = false;
  }

  async scanAndFixInconsistencies(options = {}, authData = null) {
    if (this.isProcessing) {
      logger.warn('Auction status consistency scan already in progress');
      return { success: false, message: 'Scan already in progress' };
    }

    this.isProcessing = true;
    const {
      batchSize = 50,
      dryRun = false,
      includeOldAuctions = true,
      oldAuctionThresholdHours = 1 // Use 1 hour for testing
    } = options;

    try {
      logger.info('Starting auction status consistency scan', {
        batchSize,
        dryRun,
        includeOldAuctions,
        oldAuctionThresholdHours
      });

      const inconsistentAuctions = await this.findInconsistentAuctions(batchSize);

      let oldExpiredAuctions = [];
      if (includeOldAuctions) {
        oldExpiredAuctions = await this.findOldExpiredAuctions(oldAuctionThresholdHours);
        logger.info(`Found ${oldExpiredAuctions.length} old expired auctions`);
      }

      const allAuctionsToFix = [...inconsistentAuctions, ...oldExpiredAuctions];

      if (allAuctionsToFix.length === 0) {
        logger.info('No auctions requiring fixes found');
        return { success: true, fixed: 0, total: 0 };
      }

      logger.warn(`Found ${allAuctionsToFix.length} auctions requiring fixes (${inconsistentAuctions.length} inconsistent, ${oldExpiredAuctions.length} old expired)`);

      let fixedCount = 0;

      if (!dryRun) {
        for (const auction of allAuctionsToFix) {
          try {
            await this.fixInconsistentAuction(auction, authData);
            fixedCount++;
          } catch (error) {
            logger.error(`Failed to fix auction ${auction.id}:`, error);
          }
        }
      }

      logger.info(`Auction status consistency scan completed. Fixed: ${fixedCount}/${allAuctionsToFix.length}`);

      return {
        success: true,
        fixed: fixedCount,
        total: allAuctionsToFix.length,
        dryRun,
        inconsistentCount: inconsistentAuctions.length,
        oldExpiredCount: oldExpiredAuctions.length
      };

    } catch (error) {
      logger.error('Error during auction status consistency scan:', error);
      return { success: false, error: error.message };
    } finally {
      this.isProcessing = false;
    }
  }

  async findInconsistentAuctions(limit = 50) {
    try {
      const response = await mockAxios.get('/api/auctions', {
        params: {
          status: 'active',
          per_page: limit,
          page: 1
        }
      });

      const auctions = response.data.data || response.data.auctions || response.data;

      if (!Array.isArray(auctions)) {
        logger.warn('Unexpected API response format for auctions list');
        return [];
      }

      const inconsistent = auctions.filter(auction => this.isInconsistent(auction));
      return inconsistent;

    } catch (error) {
      logger.error('Error fetching auctions for consistency check:', error);
      return [];
    }
  }

  async findOldExpiredAuctions(thresholdHours = 24) {
    try {
      const response = await mockAxios.get('/api/auctions', {
        params: {
          status: 'active',
          per_page: 100,
          page: 1
        }
      });

      const auctions = response.data.data || response.data.auctions || response.data;

      if (!Array.isArray(auctions)) {
        logger.warn('Unexpected API response format for old auctions check');
        return [];
      }

      const now = Date.now();
      const thresholdMs = thresholdHours * 60 * 60 * 1000;

      const oldExpired = auctions.filter(auction => {
        const endTime = this.extractEndTime(auction);
        if (!endTime) return false;

        const expiredAgo = now - endTime;
        const isVeryOld = expiredAgo > thresholdMs;

        if (isVeryOld) {
          logger.warn(`Found very old expired auction ${auction.id}: expired ${Math.round(expiredAgo / (1000 * 60 * 60))} hours ago`);
        }

        return isVeryOld;
      });

      return oldExpired;

    } catch (error) {
      logger.error('Error fetching auctions for old expired check:', error);
      return [];
    }
  }

  isInconsistent(auction) {
    if (!auction) return false;

    const status = this.extractAuctionStatus(auction);
    if (status === 'ended' || status === 'closed') {
      return false;
    }

    const endTime = this.extractEndTime(auction);
    if (endTime && endTime <= Date.now()) {
      return true;
    }

    if (auction?.auction_info?.remaining_time?.expired) {
      return true;
    }

    if (auction?.auction_info?.is_active === false && status === 'active') {
      return true;
    }

    return false;
  }

  async fixInconsistentAuction(auction, authData) {
    const auctionId = auction.id;
    logger.info(`Fixing inconsistent auction ${auctionId}`);
    await mockAuctionEndingService.endAuction(auction, authData, {
      isManual: false,
      reason: 'status_consistency_fix'
    });
  }

  extractEndTime(auction) {
    if (!auction) return null;

    const endStr = auction?.auction_info?.end_time ||
                   auction?.end_time ||
                   auction?.ends_at ||
                   auction?.end_timestamp ||
                   auction?.end_ts;

    if (!endStr) return null;

    let endMs = null;

    if (typeof endStr === 'number') {
      endMs = endStr > 1e12 ? endStr : endStr * 1000;
    } else if (typeof endStr === 'string') {
      const parsed = Date.parse(endStr);
      if (!Number.isNaN(parsed)) endMs = parsed;
    }

    if (!endMs && auction?.auction_info?.remaining_time?.total_seconds) {
      const total = Number(auction.auction_info.remaining_time.total_seconds || 0);
      endMs = Date.now() + total * 1000;
    }

    return endMs;
  }

  extractAuctionStatus(auction) {
    return auction?.auction_info?.status ||
           auction?.status ||
           'unknown';
  }
}

const auctionStatusConsistencyService = new AuctionStatusConsistencyService();

// Mock auth data
const mockAuthData = {
  token: "test-token",
  user: { id: 'admin', role: 'admin', is_admin: true }
};

console.log("Testing Auction Status Consistency Service (Mock Version)");

// Test dry run first
auctionStatusConsistencyService.scanAndFixInconsistencies({
  dryRun: true,
  includeOldAuctions: true,
  oldAuctionThresholdHours: 1
}, mockAuthData)
  .then(result => {
    console.log("Dry run result:", result);

    if (result.total > 0) {
      console.log(`Found ${result.total} auctions requiring fixes:`);
      console.log(`  - Inconsistent: ${result.inconsistentCount || 0}`);
      console.log(`  - Old expired: ${result.oldExpiredCount || 0}`);
      console.log("To fix them, run the service without dryRun: true");
    } else {
      console.log("No auctions requiring fixes found.");
    }
  })
  .catch(error => {
    console.error("Dry run failed:", error);
  })
  .finally(() => {
    console.log("Test completed");
  });