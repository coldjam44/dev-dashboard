import logger from '../utils/logger.js';
import auctionEndingService from './auctionEndingService.js';
import { extractAuctionStatus } from '../utils/auctionWinnerUtils.js';

/**
 * Auction Ending Manager
 * Handles all auction ending scenarios automatically:
 * - Time-based automatic ending
 * - Manual ending
 * - Edge cases (expired but status still active)
 * - Status synchronization
 */
class AuctionEndingManager {
  constructor() {
    this.activeTimers = new Map();
    this.statusCheckIntervals = new Map();
    this.endingPromises = new Map();
  }

  /**
   * Start monitoring an auction for ending conditions
   * @param {Object} auction - Auction object
   * @param {Object} authData - Authentication data
   * @param {Object} options - Options with callbacks
   */
  startMonitoring(auction, authData = null, options = {}) {
    if (!auction?.id) {
      logger.warn('Cannot monitor auction without ID');
      return;
    }

    const auctionId = auction.id;

    // Clear any existing monitoring for this auction
    this.stopMonitoring(auctionId);

    logger.info(`Starting auction ending monitoring for auction ${auctionId}`);

    // Set up time-based ending
    this.setupTimeBasedEnding(auction, authData, options);

    // Set up status synchronization check
    this.setupStatusSynchronization(auction, authData, options);
  }

  /**
   * Stop monitoring an auction
   * @param {number} auctionId - Auction ID
   */
  stopMonitoring(auctionId) {
    // Clear timeout
    if (this.activeTimers.has(auctionId)) {
      clearTimeout(this.activeTimers.get(auctionId));
      this.activeTimers.delete(auctionId);
    }

    // Clear interval
    if (this.statusCheckIntervals.has(auctionId)) {
      clearInterval(this.statusCheckIntervals.get(auctionId));
      this.statusCheckIntervals.delete(auctionId);
    }

    // Clear any pending promises
    if (this.endingPromises.has(auctionId)) {
      this.endingPromises.delete(auctionId);
    }

    logger.info(`Stopped monitoring auction ${auctionId}`);
  }

  /**
   * Set up time-based automatic ending
   */
  setupTimeBasedEnding(auction, authData, options) {
    const auctionId = auction.id;
    const endTime = this.extractEndTime(auction);

    if (!endTime) {
      logger.warn(`No end time found for auction ${auctionId}`);
      return;
    }

    const now = Date.now();
    const timeUntilEnd = Math.max(0, endTime - now);

    if (timeUntilEnd <= 0) {
      // Auction should have already ended
      logger.info(`Auction ${auctionId} end time has passed, triggering immediate ending`);
      this.handleAuctionEnding(auction, authData, { ...options, isManual: false });
      return;
    }

    // Set timeout for automatic ending
    const timeoutId = setTimeout(() => {
      logger.info(`Time-based ending triggered for auction ${auctionId}`);
      this.handleAuctionEnding(auction, authData, { ...options, isManual: false });
    }, timeUntilEnd + 100); // Small buffer

    this.activeTimers.set(auctionId, timeoutId);
    logger.info(`Set time-based ending timer for auction ${auctionId} in ${Math.round(timeUntilEnd / 1000)} seconds`);
  }

  /**
   * Set up status synchronization to handle edge cases
   */
  setupStatusSynchronization(auction, authData, options) {
    const auctionId = auction.id;

    // Check every 30 seconds for status inconsistencies
    const intervalId = setInterval(() => {
      this.checkAndFixStatusInconsistency(auction, authData, options);
    }, 30000);

    this.statusCheckIntervals.set(auctionId, intervalId);

    // Also check immediately
    setTimeout(() => {
      this.checkAndFixStatusInconsistency(auction, authData, options);
    }, 1000);
  }

  /**
   * Check for and fix status inconsistencies (expired but still active)
   */
  async checkAndFixStatusInconsistency(auction, authData, options) {
    const auctionId = auction.id;
    const endTime = this.extractEndTime(auction);

    if (!endTime) return;

    const now = Date.now();
    const hasExpired = endTime <= now;
    const currentStatus = extractAuctionStatus(auction);
    const isActive = currentStatus === 'active';

    // Check if auction has expired but status is still active
    if (hasExpired && isActive) {
      logger.warn(`Detected status inconsistency for auction ${auctionId}: expired but status is still 'active'`);

      // Prevent multiple simultaneous ending attempts
      if (this.endingPromises.has(auctionId)) {
        logger.info(`Ending already in progress for auction ${auctionId}`);
        return;
      }

      // Trigger the ending process
      const endingPromise = this.handleAuctionEnding(auction, authData, {
        ...options,
        isManual: false,
        reason: 'status_sync'
      });

      this.endingPromises.set(auctionId, endingPromise);

      try {
        await endingPromise;
        logger.info(`Successfully fixed status inconsistency for auction ${auctionId}`);
      } catch (error) {
        logger.error(`Failed to fix status inconsistency for auction ${auctionId}:`, error);
      } finally {
        this.endingPromises.delete(auctionId);
      }
    }
  }

  /**
   * Handle manual auction ending
   */
  async handleManualEnding(auction, authData, options = {}) {
    const auctionId = auction.id;

    logger.info(`Manual ending requested for auction ${auctionId}`);

    // Prevent multiple simultaneous ending attempts
    if (this.endingPromises.has(auctionId)) {
      logger.warn(`Ending already in progress for auction ${auctionId}`);
      throw new Error('Auction ending already in progress');
    }

    const endingPromise = this.handleAuctionEnding(auction, authData, {
      ...options,
      isManual: true
    });

    this.endingPromises.set(auctionId, endingPromise);

    try {
      const result = await endingPromise;
      // Stop monitoring since auction is ended
      this.stopMonitoring(auctionId);
      return result;
    } finally {
      this.endingPromises.delete(auctionId);
    }
  }

  /**
   * Core auction ending logic
   */
  async handleAuctionEnding(auction, authData, options = {}) {
    const auctionId = auction.id;
    const { isManual = false, reason = 'automatic' } = options;

    logger.info(`Processing auction ending for ${auctionId} (manual: ${isManual}, reason: ${reason})`);

    try {
      // Use the existing auction ending service
      const result = await auctionEndingService.endAuction(auction, authData, {
        isManual,
        onStatusChange: (status) => {
          logger.info(`Auction ${auctionId} status changed to: ${status}`);
          if (options.onStatusChange) options.onStatusChange(status);
        },
        onWinnerChange: (winner) => {
          logger.info(`Auction ${auctionId} winner determined:`, winner);
          if (options.onWinnerChange) options.onWinnerChange(winner);
        },
        onUpdate: () => {
          logger.debug(`Auction ${auctionId} data updated`);
          if (options.onUpdate) options.onUpdate();
        },
        onNotice: (message) => {
          logger.info(`Auction ${auctionId} notice: ${message}`);
          if (options.onNotice) options.onNotice(message);
        },
        onSuccess: (result) => {
          logger.info(`Auction ${auctionId} ending completed successfully`);
          if (options.onSuccess) options.onSuccess(result);
        },
        onError: (error) => {
          logger.error(`Auction ${auctionId} ending failed:`, error);
          if (options.onError) options.onError(error);
        }
      });

      return result;

    } catch (error) {
      logger.error(`Error ending auction ${auctionId}:`, error);
      throw error;
    }
  }

  /**
   * Extract end time from auction object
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
   * Check if auction should be ended based on current data
   */
  shouldEndAuction(auction) {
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

    // Check direct expired flag
    if (auction?.expired === true) {
      return true;
    }

    // Check is_active flag
    if (auction?.is_active === false && status === 'active') {
      return true;
    }

    return false;
  }

  /**
   * Get monitoring status for an auction
   */
  getMonitoringStatus(auctionId) {
    return {
      hasTimer: this.activeTimers.has(auctionId),
      hasInterval: this.statusCheckIntervals.has(auctionId),
      isEnding: this.endingPromises.has(auctionId)
    };
  }

  /**
   * Clean up all monitoring
   */
  cleanup() {
    logger.info('Cleaning up auction ending manager');

    // Clear all timers
    for (const [auctionId, timeoutId] of this.activeTimers) {
      clearTimeout(timeoutId);
    }
    this.activeTimers.clear();

    // Clear all intervals
    for (const [auctionId, intervalId] of this.statusCheckIntervals) {
      clearInterval(intervalId);
    }
    this.statusCheckIntervals.clear();

    // Clear all promises
    this.endingPromises.clear();
  }
}

// Create singleton instance
const auctionEndingManager = new AuctionEndingManager();

export default auctionEndingManager;