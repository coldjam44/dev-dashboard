import logger from '../utils/logger.js';
import { closeAuction, autoCloseAuction } from './auctionApi.js';

/**
 * Centralized service for handling auction ending logic
 * Works for both manual (button) and automatic (timer) ending
 */
class AuctionEndingService {
  constructor() {
    this.pendingEnds = new Set();
  }

  /**
   * End an auction (manual or automatic)
   * @param {Object} auction - Auction object
   * @param {Object} authData - Authentication data (required for manual ending, optional for automatic)
   * @param {Object} options - Options for ending
   * @param {Function} options.onSuccess - Callback for successful ending
   * @param {Function} options.onError - Callback for errors
   * @param {Function} options.onUpdate - Callback to refresh auction data
   * @param {Function} options.onNotice - Callback to show notifications
   * @param {boolean} options.isManual - Whether this is a manual end (button click)
   */
  async endAuction(auction, authData, options = {}) {
    const auctionId = auction?.auction_id || auction?.id;
    if (!auctionId) {
      logger.error("AuctionEndingService: No auction ID provided");
      return;
    }

    // Prevent duplicate ending requests
    if (this.pendingEnds.has(auctionId)) {
      logger.warn(`AuctionEndingService: Auction ${auctionId} is already being ended`);
      return;
    }

    this.pendingEnds.add(auctionId);

    try {
      logger.log(`AuctionEndingService: ${options.isManual ? 'Manual' : 'Automatic'} ending auction ${auctionId}`);

      // Call the close API
      const result = await this._closeAuctionAPI(auctionId, authData, { isManual: options.isManual });

      // Handle successful ending
      await this._handleSuccessfulEnding(auctionId, result, options);

      if (options.onSuccess) {
        options.onSuccess(result);
      }

    } catch (error) {
      logger.error(`AuctionEndingService: Failed to end auction ${auctionId}:`, error);
      this._handleEndingError(error, options);

      // For automatic ending, don't throw auth errors - let the backend handle it
      const status = error?.response?.status;
      if (!options.isManual && (status === 401 || status === 403)) {
        logger.warn(`AuctionEndingService: Skipping automatic ending due to auth error (status ${status})`);
        return; // Don't throw, just return
      }

      throw error; // Re-throw for manual ending or other errors
    } finally {
      this.pendingEnds.delete(auctionId);
    }
  }

  /**
   * Close auction via API
   */
  async _closeAuctionAPI(auctionId, authData, options = {}) {
    const { isManual = false } = options;

    // For automatic closing, use the auto-close endpoint (no auth required)
    if (!isManual) {
      logger.log(`AuctionEndingService: Using auto-close endpoint for auction ${auctionId}`);
      return await this._callAutoCloseAPI(auctionId);
    }

    // For manual closing, require authentication
    if (isManual && !authData?.token) {
      throw new Error("Authentication required to close auction");
    }

    return await this._callManualCloseAPI(auctionId, authData.token);
  }

  /**
   * Call auto-close API (no authentication)
   */
  async _callAutoCloseAPI(auctionId) {
    // Call the frontend's auto-close API route, which proxies to backend
    const url = `/api/auctions/${auctionId}/auto-close`;

    try {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(`Auto-close API failed: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      logger.error(`AuctionEndingService: Auto-close API error for auction ${auctionId}:`, error);
      throw error;
    }
  }

  /**
   * Call manual close API (with authentication)
   */
  async _callManualCloseAPI(auctionId, token) {
    // Call the frontend's close API route, which proxies to backend
    const url = `/api/auctions/${auctionId}/close`;

    try {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(`Manual close API failed: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      logger.error(`AuctionEndingService: Manual close API error for auction ${auctionId}:`, error);
      throw error;
    }
  }

  /**
   * Handle successful auction ending
   */
  async _handleSuccessfulEnding(auctionId, result, options) {
    const { auction, winner } = this._extractEndingData(result);

    // Update local state if callbacks provided
    if (options.onStatusChange) {
      options.onStatusChange('ended');
    }

    if (winner && options.onWinnerChange) {
      options.onWinnerChange(winner);
    }

    // Send notifications to admins, winner, and bidders
    // Notifications are now handled by the backend

    // Refresh auction data
    if (options.onUpdate) {
      try {
        await options.onUpdate();
      } catch (error) {
        logger.warn("AuctionEndingService: Failed to refresh auction data:", error);
      }
    }

    // Show success notification
    if (options.onNotice) {
      const message = winner
        ? `Auction ended. Winner: ${winner.name}`
        : "Auction ended";
      options.onNotice(message);
    }

    // Dispatch local event for other components
    this._dispatchLocalEndingEvent(auctionId, { auction, winner });

    logger.log(`AuctionEndingService: Successfully ended auction ${auctionId}`, { winner: winner?.name });
  }

  /**
   * Extract auction and winner data from API response
   */
  _extractEndingData(result) {
    const auction = result?.auction;
    const winner = auction?.winner;

    return { auction, winner };
  }

  /**
   * Handle ending errors
   */
  _handleEndingError(error, options) {
    const status = error?.response?.status;
    const message = error?.response?.data?.message ||
                   error?.message ||
                   "Failed to end auction";

    // For automatic ending, treat 401/403 as non-fatal since frontend shouldn't auto-end auctions
    if (!options.isManual && (status === 401 || status === 403)) {
      logger.warn(`AuctionEndingService: Authentication error for automatic ending (expected): ${message}`);
      // Don't call onError for auth failures in automatic mode
      return;
    }

    if (options.onError) {
      options.onError(error);
    }

    if (options.onNotice) {
      options.onNotice(message);
    }
  }

  /**
   * Dispatch local ending event for real-time updates
   */
  _dispatchLocalEndingEvent(auctionId, data) {
    try {
      window.dispatchEvent(new CustomEvent('auction.ended', {
        detail: {
          auction_id: auctionId,
          ...data
        }
      }));
    } catch (error) {
      logger.warn("AuctionEndingService: Failed to dispatch local ending event:", error);
    }
  }

  /**
   * Check if auction ending is in progress
   */
  isEndingInProgress(auctionId) {
    return this.pendingEnds.has(auctionId);
  }
}

// Export singleton instance
const auctionEndingService = new AuctionEndingService();
export default auctionEndingService;