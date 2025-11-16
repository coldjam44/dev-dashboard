"use client";

import { useState, useEffect, useContext } from "react";
import axios from "axios";
import AuthContext from "@/store/auth";
import logger from "@/utils/logger";
import { extractAuctionStatus } from "@/utils/auctionWinnerUtils";

/**
 * Component that fetches and provides winner data for auctions
 * @param {Object} props
 * @param {string|number} props.auctionId - Auction ID
 * @param {Object} props.auction - Auction object
 * @param {Function} props.onWinnerData - Callback when winner data is available
 * @param {boolean} props.autoFetch - Whether to automatically fetch winner data when auction ends
 * @param {boolean} props.isEnding - Whether the auction is currently ending
 */
export default function WinnerDataProvider({ auctionId, auction, onWinnerData, autoFetch = true, isEnding = false }) {
  const { authData } = useContext(AuthContext);
  const [winnerData, setWinnerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if auction has ended and fetch winner data
  useEffect(() => {
    if (!auction || !auctionId || !autoFetch) return;

    const status = extractAuctionStatus(auction);
    const isEnded = status === 'ended' || status === 'closed' || status === 'finished' || status === 'completed';

    // Also fetch if we detect winner_user_id is set (indicates auction was closed)
    const hasWinnerId = auction?.winner_user_id || auction?.auction_info?.winner_user_id;

    logger.log('🏆 [WinnerDataProvider] Checking fetch conditions:', {
      auctionId,
      status,
      isEnded,
      hasWinnerId,
      isEnding,
      winnerData: !!winnerData,
      loading,
      shouldFetch: (isEnded || hasWinnerId || isEnding) && !winnerData && !loading
    });

    if ((isEnded || hasWinnerId || isEnding) && !winnerData && !loading) {
      logger.log('🚀 [WinnerDataProvider] Triggering winner data fetch for auction:', auctionId);
      fetchWinnerData();
    }
  }, [auction, auctionId, autoFetch, winnerData, loading, isEnding]);

  const fetchWinnerData = async () => {
    if (!auctionId || !authData?.token) return;

    setLoading(true);
    setError(null);

    try {
      logger.log('🏆 [WinnerDataProvider] Fetching winner data for auction:', auctionId);

      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const response = await axios.get(`${apiBase}/api/auctions/${auctionId}/full-details`, {
        headers: authData.token ? { Authorization: `Bearer ${authData.token}` } : {},
      });

      const auctionData = response.data.page_data || response.data;

      // Extract winner information
      let winner = null;
      if (auctionData?.winner) {
        winner = auctionData.winner;
      } else if (auctionData?.auction_info?.winner) {
        winner = auctionData.auction_info.winner;
      }

      // If no winner object but we have winner_user_id, try to find user in bids
      if (!winner && auctionData?.winner_user_id && auctionData?.bidding_history) {
        const winnerBid = auctionData.bidding_history.find(bid =>
          bid.user_id === auctionData.winner_user_id ||
          bid.user?.id === auctionData.winner_user_id
        );

        if (winnerBid) {
          winner = winnerBid.user || {
            id: winnerBid.user_id,
            name: winnerBid.user_name,
            profile_image: winnerBid.user_avatar
          };
        }
      }

      if (winner) {
        const winnerInfo = {
          id: winner.id || winner.user_id,
          name: winner.name || winner.username ||
                (winner.first_name ? `${winner.first_name} ${winner.last_name || ''}`.trim() : null) ||
                winner.username || 'Unknown Winner',
          username: winner.username,
          email: winner.email,
          profile_image: winner.profile_image || winner.avatar || winner.profile_picture
        };

        setWinnerData(winnerInfo);

        if (onWinnerData) {
          onWinnerData(winnerInfo);
        }

        logger.log('✅ [WinnerDataProvider] Winner data fetched successfully:', winnerInfo);
      } else {
        logger.warn('⚠️ [WinnerDataProvider] No winner data found for ended auction:', auctionId);
      }
    } catch (err) {
      logger.error('❌ [WinnerDataProvider] Failed to fetch winner data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Manual fetch function
  const refetchWinnerData = () => {
    setWinnerData(null);
    setError(null);
    fetchWinnerData();
  };

  return {
    winnerData,
    loading,
    error,
    refetchWinnerData
  };
}

/**
 * Hook version of WinnerDataProvider for use in components
 */
export function useWinnerData(auctionId, auction, autoFetch = true) {
  const [winnerData, setWinnerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const provider = WinnerDataProvider({
    auctionId,
    auction,
    onWinnerData: setWinnerData,
    autoFetch
  });

  return {
    winnerData: provider.winnerData || winnerData,
    loading: provider.loading || loading,
    error: provider.error || error,
    refetchWinnerData: provider.refetchWinnerData
  };
}