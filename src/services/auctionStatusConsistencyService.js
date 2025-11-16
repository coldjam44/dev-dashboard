import axios from 'axios';
import logger from '../utils/logger';
import auctionEndingService from './auctionEndingService';
import { extractAuctionStatus } from '../utils/auctionWinnerUtils';

/**
 * Auction Status Consistency Service
 * Handles detection and fixing of inconsistent auction states
 * (e.g., expired auctions that are still marked as active)
 */
class AuctionStatusConsistencyService {
  constructor() {
    this.isProcessing = false;
  }

  /**
   * Scan for and fix inconsistent auction states
   * @param {Object} options - Options for the scan
   * @param {number} options.batchSize - Number of auctions to process per batch
   * @param {boolean} options.dryRun - If true, only log inconsistencies without fixing
   * @param {boolean} options.includeOldAuctions - If true, also check very old expired auctions
   * @param {number} options.oldAuctionThresholdHours - Hours threshold for considering auctions "old" (default: 24)
   * @param {Object} authData - Authentication data for ending auctions
   */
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
      oldAuctionThresholdHours = 24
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

  /**
   * Find auctions with inconsistent states
   * @param {number} limit - Maximum number of auctions to check
   */
  async findInconsistentAuctions(limit = 50) {
    try {
      // Fetch active auctions (assuming the API supports filtering by status)
      const response = await axios.get('/api/auctions', {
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

  /**
   * Find very old auctions that have been expired for a long time but are still active
   * @param {number} thresholdHours - Hours threshold for considering auctions "old"
   */
  async findOldExpiredAuctions(thresholdHours = 24) {
    try {
      // Fetch active auctions
      const response = await axios.get('/api/auctions', {
        params: {
          status: 'active',
          per_page: 100, // Check more auctions for old ones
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

        // Check if auction expired more than thresholdHours ago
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

  /**
   * Check if an auction has an inconsistent state
   * @param {Object} auction - Auction object
   */
  isInconsistent(auction) {
    if (!auction) return false;

    // Check if already ended
    const status = extractAuctionStatus(auction);
    if (status === 'ended' || status === 'closed') {
      return false;
    }

    // Check if time has expired
    const endTime = this.extractEndTime(auction);
    if (endTime && endTime <= Date.now()) {
      return true;
    }

    // Check remaining_time.expired flag
    if (auction?.auction_info?.remaining_time?.expired) {
      return true;
    }

    // Check is_active flag
    if (auction?.auction_info?.is_active === false && status === 'active') {
      return true;
    }

    return false;
  }

  /**
   * Fix an inconsistent auction by ending it
   * @param {Object} auction - Auction object
   * @param {Object} authData - Authentication data
   */
  async fixInconsistentAuction(auction, authData) {
    const auctionId = auction.id;

    logger.info(`Fixing inconsistent auction ${auctionId}`);

    // Use the existing auction ending service
    await auctionEndingService.endAuction(auction, authData, {
      isManual: false,
      reason: 'status_consistency_fix',
      onStatusChange: (status) => {
        logger.info(`Auction ${auctionId} status changed to: ${status}`);
      },
      onWinnerChange: (winner) => {
        logger.info(`Auction ${auctionId} winner determined:`, winner);
      },
      onSuccess: (result) => {
        logger.info(`Successfully fixed auction ${auctionId}`);
      },
      onError: (error) => {
        logger.error(`Failed to fix auction ${auctionId}:`, error);
      }
    });
  }

  /**
   * Extract end time from auction object
   * @param {Object} auction - Auction object
   */
  extractEndTime(auction) {
    if (!auction) return null;

    // Try different possible field names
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

    // If server sent remaining time, calculate end time
    if (!endMs && auction?.auction_info?.remaining_time?.total_seconds) {
      const total = Number(auction.auction_info.remaining_time.total_seconds || 0);
      endMs = Date.now() + total * 1000;
    }

    return endMs;
  }

  /**
   * Get the current processing status
   */
  getStatus() {
    return {
      isProcessing: this.isProcessing
    };
  }
}

// Create singleton instance
const auctionStatusConsistencyService = new AuctionStatusConsistencyService();

export default auctionStatusConsistencyService;