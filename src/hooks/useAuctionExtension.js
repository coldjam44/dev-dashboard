import logger from "@/utils/logger";
import { useCallback } from 'react';
import axios from 'axios';

/**
 * Custom hook for handling auction extension events
 * Separates the extension logic from the main component
 */
export const useAuctionExtension = (auctionId, authData, setData, setAuctionTimer) => {

  const handleAuctionExtension = useCallback(async (payload) => {
    logger.log('🔄 [useAuctionExtension] Starting auction extension handling:', {
      auctionId,
      payload,
      hasAuthToken: !!authData?.token,
      timestamp: new Date().toISOString()
    });

    try {
      logger.log('🔄 [useAuctionExtension] Refetching auction data after extension...');
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const apiUrl = `${apiBase}/api/auctions/${auctionId}/full-details`;

      logger.log('📡 [useAuctionExtension] Making refetch request:', {
        url: apiUrl,
        hasAuth: !!authData?.token
      });

      const startTime = Date.now();
      const res = await axios.get(apiUrl, {
        headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
      });
      const responseTime = Date.now() - startTime;

      logger.log('✅ [useAuctionExtension] Refetch response received:', {
        status: res.status,
        responseTime: `${responseTime}ms`,
        hasData: !!res.data
      });

      const updatedData = res.data.page_data || res.data;
      logger.log('� [useAuctionExtension] Processing updated auction data:', {
        auctionId: updatedData?.id,
        hasAuctionInfo: !!updatedData?.auction_info,
        remainingTime: updatedData?.auction_info?.remaining_time
      });

      // Update auction data
      setData(updatedData);
      logger.log('✅ [useAuctionExtension] Auction data updated in state');

      // Update auctionTimer with new remaining time
      if (updatedData.auction_info?.remaining_time?.total_seconds) {
        const remainingSeconds = updatedData.auction_info.remaining_time.total_seconds;
        const endTime = Date.now() + (remainingSeconds * 1000);

        const timerUpdate = {
          auction_id: Number(auctionId),
          remaining_seconds: remainingSeconds,
          end_time: endTime
        };

        setAuctionTimer(timerUpdate);
        logger.log('✅ [useAuctionExtension] Auction timer updated after extension:', {
          ...timerUpdate,
          end_time_readable: new Date(endTime).toISOString(),
          extension_minutes: payload.extended_minutes,
          timestamp: new Date().toISOString()
        });

        // Broadcast a local DOM event so other pages/components (listing) can react immediately
        try {
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            const evt = new CustomEvent('auction.extended.local', { detail: { auction_id: Number(auctionId), remaining_seconds: remainingSeconds, end_time: endTime, extended_minutes: payload.extended_minutes } });
            window.dispatchEvent(evt);
            logger.log('🔔 [useAuctionExtension] Dispatched local auction.extended.local event', { auctionId, endTime });
          }
        } catch (e) {
          // ignore
        }

        return {
          success: true,
          remainingSeconds,
          endTime,
          extensionMinutes: payload.extended_minutes
        };
      } else {
        logger.warn('⚠️ [useAuctionExtension] No remaining_time in refetched data after extension');
        return { success: false, error: 'No remaining_time in response' };
      }

    } catch (err) {
      logger.error('❌ [useAuctionExtension] Failed to refetch after extension:', {
        error: err.message,
        status: err.response?.status,
        responseData: err.response?.data,
        auctionId,
        payload,
        timestamp: new Date().toISOString()
      });
      return { success: false, error: err.message };
    }
  }, [auctionId, authData, setData, setAuctionTimer]);

  return { handleAuctionExtension };
};