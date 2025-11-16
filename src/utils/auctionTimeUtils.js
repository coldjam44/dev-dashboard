import logger from "./logger";
/**
 * Utility functions for auction time calculations and updates
 */

/**
 * Calculate remaining time from auction data
 * @param {Object} auctionData - The auction data object
 * @returns {Object|null} - Object with remaining_seconds and end_time, or null if not available
 */
export const calculateRemainingTime = (auctionData) => {
  logger.log('⏰ [auctionTimeUtils] Calculating remaining time:', {
    auctionId: auctionData?.id,
    hasAuctionInfo: !!auctionData?.auction_info,
    remainingTimeData: auctionData?.auction_info?.remaining_time,
    timestamp: new Date().toISOString()
  });

  if (!auctionData?.auction_info?.remaining_time?.total_seconds) {
    logger.warn('⚠️ [auctionTimeUtils] No remaining_time available in auction data:', {
      auctionDataKeys: Object.keys(auctionData || {}),
      auctionInfoKeys: auctionData?.auction_info ? Object.keys(auctionData.auction_info) : []
    });
    return null;
  }

  const remainingSeconds = auctionData.auction_info.remaining_time.total_seconds;
  const endTime = Date.now() + (remainingSeconds * 1000);

  logger.log('✅ [auctionTimeUtils] Calculated remaining time successfully:', {
    remaining_seconds: remainingSeconds,
    end_time: new Date(endTime).toISOString(),
    readableTime: formatCountdownTime(endTime - Date.now()),
    timestamp: new Date().toISOString()
  });

  return {
    auction_id: Number(auctionData.id),
    remaining_seconds: remainingSeconds,
    end_time: endTime
  };
};

/**
 * Create auction timer object from payload
 * @param {Object} payload - The realtime payload
 * @returns {Object} - Auction timer object
 */
export const createAuctionTimerFromPayload = (payload, fallbackAuctionId = null) => {
  logger.log('📦 [auctionTimeUtils] Creating timer from payload:', {
    payload,
    auction_id_raw: payload.auction_id,
    auction_id_type: typeof payload.auction_id,
    fallbackAuctionId,
    hasAuctionId: !!payload.auction_id,
    hasRemainingSeconds: payload.remaining_seconds !== undefined,
    hasEndTime: !!payload.end_time,
    timestamp: new Date().toISOString()
  });

  const auctionIdNum = Number(payload.auction_id);
  const finalAuctionId = isNaN(auctionIdNum) && fallbackAuctionId ? Number(fallbackAuctionId) : auctionIdNum;

  logger.log('🔢 [auctionTimeUtils] Converting auction_id to number:', {
    raw_value: payload.auction_id,
    converted_value: auctionIdNum,
    final_value: finalAuctionId,
    used_fallback: isNaN(auctionIdNum) && fallbackAuctionId,
    isNaN: isNaN(auctionIdNum),
    timestamp: new Date().toISOString()
  });

  const timer = {
    auction_id: finalAuctionId,
    remaining_seconds: payload.remaining_seconds,
    // Normalize end_time to a millisecond timestamp when possible to avoid timezone
    // and parsing differences on the client.
    end_time: (() => {
      try {
        const raw = payload.end_time;
        if (!raw && raw !== 0) return null;
        // If it's already a number, assume seconds or milliseconds
        if (typeof raw === 'number') {
          return raw > 1e12 ? raw : raw * 1000;
        }
        // If it's a string, try to parse. First try Date.parse(), then force UTC
        if (typeof raw === 'string') {
          let parsed = Date.parse(raw);
          if (Number.isNaN(parsed)) {
            // Replace space with T and append Z to force UTC interpretation
            try {
              const alt = raw.trim().replace(' ', 'T') + 'Z';
              parsed = Date.parse(alt);
            } catch (e) {
              parsed = NaN;
            }
          }
          return Number.isNaN(parsed) ? null : parsed;
        }
        return null;
      } catch (e) {
        return null;
      }
    })()
  };

  logger.log('✅ [auctionTimeUtils] Timer object created:', {
    ...timer,
    end_time_readable: timer.end_time ? new Date(timer.end_time).toISOString() : null,
    timestamp: new Date().toISOString()
  });

  return timer;
};

/**
 * Format time for countdown display
 * @param {number} ms - Milliseconds remaining
 * @returns {string} - Formatted time string
 */
export const formatCountdownTime = (ms) => {
  if (ms < 0) ms = 0;
  let totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / (3600 * 24));
  totalSec %= 3600 * 24;
  const h = Math.floor(totalSec / 3600);
  totalSec %= 3600;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `⏳ ${d}d:${String(h).padStart(2, '0')}h:${String(m).padStart(2, '0')}m:${String(s).padStart(2, '0')}s`;
};

/**
 * Check if auction timer is valid for a specific auction
 * @param {Object} auctionTimer - The auction timer object
 * @param {number|string} auctionId - The auction ID to check against
 * @returns {boolean} - Whether the timer is valid for this auction
 */
export const isValidAuctionTimer = (auctionTimer, auctionId) => {
  logger.log('🔍 [auctionTimeUtils] Validating auction timer:', {
    timer: auctionTimer,
    targetAuctionId: auctionId,
    hasTimer: !!auctionTimer,
    hasAuctionId: !!auctionId,
    timestamp: new Date().toISOString()
  });

  if (!auctionTimer || !auctionId) {
    logger.warn('⚠️ [auctionTimeUtils] Timer validation failed: missing required parameters');
    return false;
  }

  const isValid = Number(auctionTimer.auction_id) === Number(auctionId) &&
                  auctionTimer.remaining_seconds !== undefined;

  logger.log('✅ [auctionTimeUtils] Timer validation result:', {
    isValid,
    timer_auction_id: auctionTimer.auction_id,
    target_auction_id: auctionId,
    has_remaining_seconds: auctionTimer.remaining_seconds !== undefined,
    ids_match: Number(auctionTimer.auction_id) === Number(auctionId)
  });

  return isValid;
};

/**
 * Calculate time until auction ends
 * @param {Object} auctionTimer - The auction timer object
 * @returns {number} - Milliseconds until end, or 0 if expired
 */
export const getTimeUntilEnd = (auctionTimer) => {
  if (!auctionTimer?.end_time) return 0;

  const timeUntilEnd = Math.max(0, auctionTimer.end_time - Date.now());

  logger.log('⏰ [auctionTimeUtils] Time until end:', {
    end_time: auctionTimer.end_time,
    current_time: Date.now(),
    time_until_end: timeUntilEnd,
    timestamp: new Date().toISOString()
  });

  return timeUntilEnd;
};