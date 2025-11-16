import logger from "@/utils/logger";
import { useEffect, useContext } from "react";
import { subscribeToAuction as subscribeToAuctionUtil } from "@/utils/realtime";
import RealtimeContext from "@/context/RealtimeContext";

// Small hook that subscribes to auction.{id} and calls handler on "new.bid" events.
// Prefer the app-level RealtimeContext (provider) subscribeAuction when available
// so we reuse the same Pusher instance. Fallback to utility subscribe when
// context isn't provided (rare).
// Small hook that subscribes to auction.{id} and calls handler on "new.bid" events.
// Prefer the app-level RealtimeContext (provider) subscribeAuction when available
// so we reuse the same Pusher instance. Fallback to utility subscribe when
// context isn't provided (rare).
export default function useRealtimeAuction(auctionId, handler) {
  const ctx = useContext(RealtimeContext);

  useEffect(() => {
    logger.log('🔌 [useRealtimeAuction] Setting up realtime subscription:', {
      auctionId,
      hasHandler: !!handler,
      hasContext: !!ctx,
      hasSubscribeFunction: !!(ctx && typeof ctx.subscribeAuction === 'function'),
      timestamp: new Date().toISOString()
    });

    if (!auctionId) {
      logger.warn('⚠️ [useRealtimeAuction] No auctionId provided, skipping subscription');
      return undefined;
    }

    let unsub = null;
    try {
      const subscribe = (ctx && typeof ctx.subscribeAuction === 'function') ? ctx.subscribeAuction : subscribeToAuctionUtil;
      const subscribeMethod = (subscribe === subscribeToAuctionUtil) ? 'utility' : 'context';

      logger.log('🔌 [useRealtimeAuction] Subscribing to auction events:', {
        auctionId,
        method: subscribeMethod,
        channel: `auction.${auctionId}`
      });

      unsub = subscribe(auctionId, (payload) => {
        logger.log('📡 [useRealtimeAuction] Received realtime event:', {
          auctionId,
          payload,
          payloadKeys: Object.keys(payload || {}),
          timestamp: new Date().toISOString()
        });

        try {
          if (handler) {
            logger.log('🔄 [useRealtimeAuction] Calling handler for event');
            handler(payload);
            logger.log('✅ [useRealtimeAuction] Handler executed successfully');
          } else {
            logger.warn('⚠️ [useRealtimeAuction] No handler provided for event');
          }
        } catch (e) {
          logger.error('❌ [useRealtimeAuction] Handler error:', {
            error: e.message,
            stack: e.stack,
            payload,
            auctionId,
            timestamp: new Date().toISOString()
          });
        }
      });

      logger.log('✅ [useRealtimeAuction] Subscription established:', {
        auctionId,
        method: subscribeMethod,
        hasUnsubscribeFunction: typeof unsub === 'function'
      });

    } catch (e) {
      logger.error('❌ [useRealtimeAuction] Failed to subscribe:', {
        error: e.message,
        auctionId,
        timestamp: new Date().toISOString()
      });
    }

    return () => {
      logger.log('🔌 [useRealtimeAuction] Cleaning up subscription:', { auctionId });
      try {
        if (typeof unsub === "function") {
          unsub();
          logger.log('✅ [useRealtimeAuction] Unsubscribed successfully:', { auctionId });
        } else {
          logger.warn('⚠️ [useRealtimeAuction] No unsubscribe function available');
        }
      } catch (e) {
        logger.error('❌ [useRealtimeAuction] Error during unsubscribe:', {
          error: e.message,
          auctionId
        });
      }
    };
    // include ctx.subscribeAuction reference to resubscribe if provider changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auctionId, handler, ctx && ctx.subscribeAuction]);
}
