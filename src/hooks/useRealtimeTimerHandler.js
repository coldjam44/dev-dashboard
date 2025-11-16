import logger from "@/utils/logger";
import { useCallback } from 'react';
import { createAuctionTimerFromPayload, isValidAuctionTimer } from '@/utils/auctionTimeUtils';

/**
 * Custom hook for handling realtime timer events
 * Separates timer event logic from the main component
 */
export const useRealtimeTimerHandler = (auctionId, setAuctionTimer, handleAuctionExtension) => {

  const handleTimerEvent = useCallback((payload) => {
    logger.log('🔄 [useRealtimeTimerHandler] Processing realtime event:', payload);
    logger.log('🔄 [useRealtimeTimerHandler] Event type detection:', {
      has_remaining_seconds: payload.remaining_seconds !== undefined,
      has_auction_id: payload.auction_id !== undefined,
      has_new_end_time: payload.new_end_time !== undefined,
      has_extended_minutes: payload.extended_minutes !== undefined,
      payload_keys: Object.keys(payload),
      timestamp: new Date().toISOString()
    });

    // Handle timer update events
    if (payload.remaining_seconds !== undefined && payload.auction_id) {
      logger.log('⏰ [useRealtimeTimerHandler] TIMER UPDATE EVENT detected:', {
        auction_id: payload.auction_id,
        remaining_seconds: payload.remaining_seconds,
        end_time: payload.end_time,
        target_auction_id: auctionId,
        timestamp: new Date().toISOString()
      });

      // Validate the timer is for the correct auction
      const timerAuctionId = Number(payload.auction_id);
      if (isNaN(timerAuctionId) || timerAuctionId !== Number(auctionId)) {
        logger.warn('⚠️ [useRealtimeTimerHandler] Timer update auction ID mismatch or invalid:', {
          payload_auction_id: payload.auction_id,
          payload_auction_id_type: typeof payload.auction_id,
          converted_auction_id: timerAuctionId,
          current_auction_id: auctionId,
          isNaN: isNaN(timerAuctionId),
          ids_match: timerAuctionId === Number(auctionId)
        });

        // If auction_id is invalid, assume this timer update is for the current auction
        // since we're subscribed to this specific auction channel
        if (isNaN(timerAuctionId)) {
          logger.log('🔄 [useRealtimeTimerHandler] Assuming timer update is for current auction due to invalid auction_id');
        } else {
          return { handled: false, type: 'timer_update_wrong_auction' };
        }
      }

      // Check if remaining seconds is 0 or negative (auction has ended)
      if (payload.remaining_seconds <= 0) {
        logger.log('🏁 [useRealtimeTimerHandler] Timer update shows auction has ended, clearing timer');
        setAuctionTimer(null);
        return { handled: true, type: 'timer_update_auction_ended' };
      }

      const timer = createAuctionTimerFromPayload(payload, auctionId);
      setAuctionTimer(timer);
      logger.log('✅ [useRealtimeTimerHandler] Timer updated successfully');

      return { handled: true, type: 'timer_update', timer };
    }

    // Handle auction extension events
    if (payload.new_end_time && payload.extended_minutes) {
      logger.log('🔄 [useRealtimeTimerHandler] AUCTION EXTENSION EVENT detected (lenient check):', {
        payload_auction_id: payload.auction_id,
        new_end_time: payload.new_end_time,
        extended_minutes: payload.extended_minutes,
        has_auction_id: !!payload.auction_id,
        timestamp: new Date().toISOString()
      });

      // Validate the extension is for the correct auction (if auction_id is provided)
      if (payload.auction_id) {
        const extensionAuctionId = Number(payload.auction_id);
        if (isNaN(extensionAuctionId) || extensionAuctionId !== Number(auctionId)) {
          logger.warn('⚠️ [useRealtimeTimerHandler] Extension event auction ID mismatch or invalid:', {
            payload_auction_id: payload.auction_id,
            payload_auction_id_type: typeof payload.auction_id,
            converted_auction_id: extensionAuctionId,
            current_auction_id: auctionId,
            isNaN: isNaN(extensionAuctionId),
            ids_match: extensionAuctionId === Number(auctionId)
          });

          // If auction_id is invalid, assume this extension is for the current auction
          // since we're subscribed to this specific auction channel
          if (isNaN(extensionAuctionId)) {
            logger.log('🔄 [useRealtimeTimerHandler] Assuming extension event is for current auction due to invalid auction_id');
          } else {
            return { handled: false, type: 'extension_wrong_auction' };
          }
        }
      } else {
        logger.log('🔄 [useRealtimeTimerHandler] Extension event without auction_id, assuming for current auction');
      }

      logger.log('🔄 [useRealtimeTimerHandler] AUCTION EXTENSION EVENT validated, delegating to extension handler');

      // Delegate to the extension handler
      return handleAuctionExtension(payload).then(result => ({
        handled: true,
        type: 'auction_extension',
        ...result
      }));
    }

    logger.log('🔄 [useRealtimeTimerHandler] Event not handled (no matching criteria)');
    return { handled: false, type: 'unhandled' };
  }, [auctionId, setAuctionTimer, handleAuctionExtension]);

  return { handleTimerEvent };
};