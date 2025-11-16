import { useEffect, useRef } from 'react';
import auctionEndingManager from '@/services/auctionEndingManager';

/**
 * Hook: Automatically close auction when end_time arrives.
 * Now uses the centralized AuctionEndingManager for all ending scenarios.
 *
 * - auction: auction object (should contain auction_id or id and end_time / auction_info.end_time)
 * - authData: auth context (if authenticated user with token exists, the hook will call close endpoint)
 * - options.onClosed: optional callback invoked after close (or when expired for non-authenticated)
 */
export default function useAutoCloseAuction(auction, authData = null, options = {}) {
  const auctionRef = useRef(null);
  const optionsRef = useRef(null);

  // Update refs when props change
  useEffect(() => {
    auctionRef.current = auction;
    optionsRef.current = options;
  }, [auction, options]);

  useEffect(() => {
    if (!auction?.id) return;

    // Start monitoring with the centralized manager
    auctionEndingManager.startMonitoring(auction, authData, {
      onStatusChange: (status) => {
        if (optionsRef.current?.onStatusChange) {
          optionsRef.current.onStatusChange(status);
        }
      },
      onWinnerChange: (winner) => {
        if (optionsRef.current?.onWinnerChange) {
          optionsRef.current.onWinnerChange(winner);
        }
      },
      onUpdate: () => {
        if (optionsRef.current?.onUpdate) {
          optionsRef.current.onUpdate();
        }
      },
      onNotice: (message) => {
        if (optionsRef.current?.onNotice) {
          optionsRef.current.onNotice(message);
        }
      },
      onSuccess: (result) => {
        if (optionsRef.current?.onClosed) {
          optionsRef.current.onClosed(null, result);
        }
      },
      onError: (error) => {
        if (optionsRef.current?.onClosed) {
          optionsRef.current.onClosed(error);
        }
      }
    });

    // Cleanup function to stop monitoring when component unmounts or auction changes
    return () => {
      if (auctionRef.current?.id) {
        auctionEndingManager.stopMonitoring(auctionRef.current.id);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auction?.id, authData?.token]); // Only depend on auction ID and auth token
}
