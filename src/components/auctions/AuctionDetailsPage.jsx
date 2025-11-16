"use client";

import { useEffect, useState, useContext } from "react";
import axios from "axios";
import classes from "./AuctionDetailsModal.module.css";
import AuthContext from "@/store/auth";
import useRealtimeAuction from "@/hooks/useRealtime";
import { useAuctionExtension } from "@/hooks/useAuctionExtension";
import { useRealtimeTimerHandler } from "@/hooks/useRealtimeTimerHandler";
import { calculateRemainingTime } from "@/utils/auctionTimeUtils";
import logger from "@/utils/logger";
import auctionEndingManager from "@/services/auctionEndingManager";
import auctionEndingService from "@/services/auctionEndingService";

// Import new components
import AuctionHeader from "./components/AuctionHeader";
import AuctionImages from "./components/AuctionImages";
import BiddingBox from "./components/BiddingBox";
import BiddingHistory from "./components/BiddingHistory";
import AuctionSpecifications from "./components/AuctionSpecifications";
import AuctionWinnerCard from "./components/AuctionWinnerCard";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function AuctionDetailsPage({ auctionId }) {
  const { authData } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [auctionTimer, setAuctionTimer] = useState(null);
  const [endingAuction, setEndingAuction] = useState(false);

  // Function to check and end expired auctions automatically
  const checkAndEndExpiredAuction = async (auctionData, auth) => {
    if (!auctionData?.auction_info) return;

    const auction = {
      id: auctionData.id,
      auction_id: auctionData.id,
      ...auctionData.auction_info
    };

    // Skip if auction is already ended
    if (auction.status === 'ended' || auction.status === 'closed') {
      logger.log('✅ [AuctionDetailsPage] Auction already ended, skipping auto-end check:', {
        auctionId: auction.id,
        status: auction.status,
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Skip automatic ending check for auctions that were recently modified (within last 30 seconds)
    // This prevents the loop issue when "Set to 1 min" button is clicked
    const now = Date.now();
    const endTime = new Date(auction.end_time).getTime();
    const timeUntilEnd = endTime - now;

    // If auction ends within 30 seconds, it might have been recently set to 1 minute
    // Skip automatic ending to prevent the loop
    if (timeUntilEnd > 0 && timeUntilEnd <= 30000) { // 30 seconds
      logger.log('⏰ [AuctionDetailsPage] Skipping auto-end check for recently modified auction:', {
        auctionId: auction.id,
        timeUntilEnd: `${Math.round(timeUntilEnd / 1000)}s`,
        endTime: new Date(endTime).toISOString(),
        reason: 'recently_modified_prevent_loop',
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Check if auction should be ended
    const shouldEnd = auctionEndingManager.shouldEndAuction(auction);

    if (shouldEnd) {
      logger.log('🔥 [AuctionDetailsPage] Auction needs to be ended automatically:', {
        auctionId: auction.id,
        title: auction.title,
        status: auction.status,
        timestamp: new Date().toISOString()
      });

      setEndingAuction(true);

      try {
        // End the auction automatically using the service (no auth required)
        const result = await auctionEndingService.endAuction(auction, null, {
          isManual: false,
          reason: 'page_load_auto_end',
          onSuccess: (result) => {
            logger.log('✅ [AuctionDetailsPage] Auction ended successfully:', {
              auctionId: auction.id,
              result,
              timestamp: new Date().toISOString()
            });
            // Force page refresh to show winner box
            window.location.reload();
          },
          onError: (error) => {
            logger.error('❌ [AuctionDetailsPage] Failed to end auction automatically:', {
              auctionId: auction.id,
              error: error.message,
              status: error.response?.status,
              timestamp: new Date().toISOString()
            });
          },
          onUpdate: () => {
            logger.log('🔄 [AuctionDetailsPage] Auction data updated after ending');
          }
        });

        // Update the auction data to reflect the ended status
        if (result) {
          setData(prevData => {
            if (!prevData) return prevData;
            return {
              ...prevData,
              auction_info: {
                ...prevData.auction_info,
                status: 'ended',
                ...result.auction
              }
            };
          });
        }

        // Refresh auction data after ending to get updated winner info
        logger.log('🔄 [AuctionDetailsPage] Refreshing auction data after automatic ending');
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
        const refreshRes = await axios.get(`${apiBase}/api/auctions/${auctionId}/full-details`, {
          headers: auth?.token ? { Authorization: `Bearer ${auth.token}` } : {},
        });
        setData(refreshRes.data.page_data || refreshRes.data);

      } catch (error) {
        logger.error('❌ [AuctionDetailsPage] Error during automatic auction ending:', {
          auctionId: auction.id,
          error: error.message,
          timestamp: new Date().toISOString()
        });
        // Don't throw error, just log it - the page should still load
      } finally {
        setEndingAuction(false);
      }
    } else {
      logger.log('✅ [AuctionDetailsPage] Auction does not need automatic ending:', {
        auctionId: auction.id,
        status: auction.status,
        timestamp: new Date().toISOString()
      });
    }
  };

  // Component lifecycle logging
  useEffect(() => {
    logger.log('🏗️ [AuctionDetailsPage] Component mounted:', {
      auctionId,
      hasAuthData: !!authData,
      timestamp: new Date().toISOString()
    });

    return () => {
      logger.log('🗑️ [AuctionDetailsPage] Component unmounting:', { auctionId });
    };
  }, []);

  // Periodic status check for automatic auction ending
  useEffect(() => {
    if (!data?.auction_info || data.auction_info.status === 'ended' || data.auction_info.status === 'closed') {
      return;
    }

    const checkAuctionStatus = async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
        const res = await axios.get(`${apiBase}/api/auctions/${auctionId}/full-details`, {
          headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
        });

        const newData = res.data.page_data || res.data;
        const newStatus = newData?.auction_info?.status;

        // If auction has ended since last check, refresh the page to show winner box
        if ((newStatus === 'ended' || newStatus === 'closed') && data.auction_info.status !== 'ended' && data.auction_info.status !== 'closed') {
          logger.log('🏁 [AuctionDetailsPage] Auction ended automatically, refreshing page to show winner box');
          window.location.reload();
          return;
        }

        // Update data if there are changes
        if (JSON.stringify(newData) !== JSON.stringify(data)) {
          setData(newData);
        }
      } catch (error) {
        logger.error('❌ [AuctionDetailsPage] Error checking auction status:', error);
      }
    };

    // Check more frequently when auction is close to ending
    const endTime = data?.auction_info?.end_time ? new Date(data.auction_info.end_time).getTime() : null;
    const now = Date.now();
    const timeUntilEnd = endTime ? endTime - now : null;
    const isCloseToEnding = timeUntilEnd && timeUntilEnd > 0 && timeUntilEnd <= 300000; // Within 5 minutes

    // Check every 10 seconds if close to ending, otherwise every 30 seconds
    const intervalMs = isCloseToEnding ? 10000 : 30000;
    const interval = setInterval(checkAuctionStatus, intervalMs);

    logger.log('⏰ [AuctionDetailsPage] Started periodic status check:', {
      intervalMs,
      isCloseToEnding,
      timeUntilEnd: timeUntilEnd ? `${Math.round(timeUntilEnd / 1000)}s` : 'unknown'
    });

    return () => clearInterval(interval);
  }, [auctionId, authData, data]);

  // Log prop changes
  useEffect(() => {
    logger.log('🔄 [AuctionDetailsPage] Props changed:', {
      auctionId,
      hasAuthData: !!authData,
      authUserId: authData?.id,
      timestamp: new Date().toISOString()
    });
  }, [auctionId, authData]);

  // Log state changes
  useEffect(() => {
    logger.log('📊 [AuctionDetailsPage] Data state changed:', {
      hasData: !!data,
      auctionId: data?.id,
      auctionTitle: data?.auction_info?.title,
      hasBiddingHistory: !!data?.bidding_history,
      biddingHistoryCount: data?.bidding_history?.length || 0
    });
  }, [data]);

  useEffect(() => {
    logger.log('⏰ [AuctionDetailsPage] AuctionTimer state changed:', {
      timer: auctionTimer,
      hasTimer: !!auctionTimer,
      remainingSeconds: auctionTimer?.remaining_seconds,
      endTime: auctionTimer?.end_time ? new Date(auctionTimer.end_time).toISOString() : null
    });
  }, [auctionTimer]);

  useEffect(() => {
    logger.log('🔄 [AuctionDetailsPage] Loading state changed:', {
      loading,
      hasError: !!error,
      errorMessage: error
    });
  }, [loading, error]);

  useEffect(() => {
    const fetchDetails = async () => {
      logger.log('🔄 [AuctionDetailsPage] Starting auction details fetch:', {
        auctionId,
        hasAuthToken: !!authData?.token,
        timestamp: new Date().toISOString()
      });

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
        const apiUrl = `${apiBase}/api/auctions/${auctionId}/full-details`;
        logger.log('📡 [AuctionDetailsPage] Making API request:', {
          url: apiUrl,
          method: 'GET',
          hasAuth: !!authData?.token
        });

        const startTime = Date.now();
        const res = await axios.get(apiUrl, {
          headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
        });
        const responseTime = Date.now() - startTime;

        logger.log('✅ [AuctionDetailsPage] API response received:', {
          status: res.status,
          responseTime: `${responseTime}ms`,
          hasData: !!res.data,
          dataKeys: res.data ? Object.keys(res.data) : []
        });

        const auctionData = res.data.page_data || res.data;
        logger.log('📊 [AuctionDetailsPage] Processing auction data:', {
          auctionId: auctionData?.id,
          auctionTitle: auctionData?.auction_info?.title,
          hasAuctionInfo: !!auctionData?.auction_info,
          hasBiddingHistory: !!auctionData?.bidding_history,
          biddingHistoryCount: auctionData?.bidding_history?.length || 0
        });

        setData(auctionData);

        // Check if auction needs to be ended automatically
        await checkAndEndExpiredAuction(auctionData, authData);

        // NOTE: prefer realtime Pusher updates as authoritative. Do NOT set an initial
        // timer from the API snapshot here so the detail page relies only on realtime
        // `timer.update` events to populate `auctionTimer`.
        logger.log('ℹ️ [AuctionDetailsPage] Skipping initial timer set; using realtime updates only');

        logger.log('✅ [AuctionDetailsPage] Auction details loaded successfully');
      } catch (err) {
        logger.error('❌ [AuctionDetailsPage] Failed to load auction details:', {
          error: err.message,
          status: err.response?.status,
          statusText: err.response?.statusText,
          responseData: err.response?.data,
          auctionId,
          timestamp: new Date().toISOString()
        });
        setError(err.response?.data?.message || err.message || "Failed to load auction details");
      } finally {
        logger.log('🏁 [AuctionDetailsPage] Fetch details completed, setting loading to false');
        setLoading(false);
      }
    };

    fetchDetails();
  }, [auctionId, authData]);

  // Initialize separated hooks for realtime handling
  const { handleAuctionExtension } = useAuctionExtension(auctionId, authData, setData, setAuctionTimer);
  const { handleTimerEvent } = useRealtimeTimerHandler(auctionId, setAuctionTimer, handleAuctionExtension);

  // Handle realtime bid updates and auction extensions
  const handleRealtimeBid = async (payload) => {
    logger.log('🔄 [AuctionDetailsPage] Realtime event received:', payload);
    logger.log('🔄 [AuctionDetailsPage] Event type detection:', {
      has_remaining_seconds: payload.remaining_seconds !== undefined,
      has_auction_id: payload.auction_id !== undefined,
      has_new_end_time: payload.new_end_time !== undefined,
      has_extended_minutes: payload.extended_minutes !== undefined,
      payload_keys: Object.keys(payload)
    });

    // Delegate to the separated timer handler
    const result = await handleTimerEvent(payload);

    // Handle auction ending events
    const ev = payload?.event || payload?.type || payload?.action;
    const status = payload?.status || payload?.auction?.status || payload?.auction_status;
    if (ev === 'auction.ended' || ev === 'ended' || String(status) === 'ended' || status === 'closed') {
      logger.log('🏁 [AuctionDetailsPage] Auction ended event received, refreshing page to show winner box');
      // Refresh the page to ensure winner box is displayed
      window.location.reload();
      return;
    }

    // Handle bid updates (keeping this in the component for now)
    if (!result.handled) {
      // Handle bid updates
      // Refetch auction data to get updated bidding history from database
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
        const res = await axios.get(`${apiBase}/api/auctions/${auctionId}/full-details`, {
          headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
        });
        setData(res.data.page_data || res.data);
      } catch (err) {
        // If refetch fails, update locally as fallback
        setData(prevData => {
          if (!prevData) return prevData;

          const updatedData = { ...prevData };

          // Update auction info
          if (payload.auction) {
            updatedData.auction_info = {
              ...updatedData.auction_info,
              ...payload.auction
            };
          }

          // Add new bid to history if provided
          if (payload.bid) {
            updatedData.bidding_history = [
              payload.bid,
              ...(updatedData.bidding_history || [])
            ].slice(0, 20); // Keep only latest 20 bids
          }

          return updatedData;
        });
      }
    }
  };

  // Subscribe to realtime updates for this auction
  useRealtimeAuction(auctionId, handleRealtimeBid);

  const handleBidPlaced = async (bidData) => {
    logger.log('💰 [AuctionDetailsPage] Bid placed or auction ended, refreshing auction data:', {
      bidData,
      auctionId,
      timestamp: new Date().toISOString()
    });

    // Handle auction ending due to timer expiration
    if (bidData.ended) {
      logger.log('🏁 [AuctionDetailsPage] Auction ended due to timer expiration');

      // Show loading state while ending auction
      setEndingAuction(true);

      try {
        // Trigger automatic ending process
        await auctionEndingService.endAuction(
          { id: auctionId, auction_id: auctionId, ...data?.auction_info },
          null, // No auth required for automatic ending
          {
            isManual: false,
            reason: 'timer_expired',
            onSuccess: async (result) => {
              logger.log('✅ [AuctionDetailsPage] Auction ended successfully due to timer:', result);

              // Clear the timer immediately when auction ends
              setAuctionTimer(null);
              logger.log('⏰ [AuctionDetailsPage] Timer cleared after timer-based auction ending');

              // Refresh the page to show winner box immediately
              logger.log('🏁 [AuctionDetailsPage] Refreshing page to show winner box after timer-based ending');
              window.location.reload();
            },
            onError: (error) => {
              logger.error('❌ [AuctionDetailsPage] Failed to end auction due to timer:', error);
            }
          }
        );
      } catch (error) {
        logger.error('❌ [AuctionDetailsPage] Error in timer-based auction ending:', error);
      } finally {
        setEndingAuction(false);
      }

      return;
    }

    // Handle regular bid placement
    // Refresh auction data after bid is placed to get updated bidding history from database
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const apiUrl = `${apiBase}/api/auctions/${auctionId}/full-details`;
      logger.log('📡 [AuctionDetailsPage] Refreshing auction data after bid:', {
        url: apiUrl,
        bidAmount: bidData?.amount || bidData?.new_price
      });

      const startTime = Date.now();
      const res = await axios.get(apiUrl, {
        headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
      });
      const responseTime = Date.now() - startTime;

      logger.log('✅ [AuctionDetailsPage] Auction data refreshed after bid:', {
        responseTime: `${responseTime}ms`,
        newCurrentPrice: res.data?.page_data?.auction_info?.current_price,
        newTotalBids: res.data?.page_data?.auction_info?.total_bids
      });

      setData(res.data.page_data || res.data);
      logger.log('✅ [AuctionDetailsPage] Auction data updated successfully after bid');
    } catch (err) {
      logger.error('❌ [AuctionDetailsPage] Failed to refresh auction data after bid:', {
        error: err.message,
        bidData,
        auctionId,
        timestamp: new Date().toISOString()
      });

      // If refetch fails, update locally as fallback
      logger.log('🔄 [AuctionDetailsPage] Using local update as fallback for bid:', bidData);
      setData(prevData => {
        const updatedData = {
          ...prevData,
          auction_info: {
            ...prevData.auction_info,
            current_price: bidData.new_price || bidData.amount,
            total_bids: (prevData.auction_info.total_bids || 0) + 1
          },
          bidding_history: [bidData, ...(prevData.bidding_history || [])]
        };

        logger.log('✅ [AuctionDetailsPage] Local data updated:', {
          newCurrentPrice: updatedData.auction_info.current_price,
          newTotalBids: updatedData.auction_info.total_bids,
          biddingHistoryLength: updatedData.bidding_history.length
        });

        return updatedData;
      });
    }
  };

  if (loading) return <div className={classes.loading}>Loading auction details...</div>;
  if (endingAuction) return <div className={classes.loading}>Ending auction and determining winner...</div>;
  if (error) return <div className={classes.error}>Error: {error}</div>;
  if (!data) return <div className={classes.error}>No auction data available</div>;

  const auction = data.auction_info;
  const images = data.images?.sub_images || [];
  const mainImage = data.images?.main_image;

  return (
    <ErrorBoundary>
      <div className={classes.container}>
        {/* Auction Header */}
        <AuctionHeader auction={auction} />

        <div className={classes.content}>
          <div className={classes.leftColumn}>
            {/* Auction Images */}
            <AuctionImages mainImage={mainImage} images={images} />

            {/* Auction Specifications */}
            <AuctionSpecifications
              specifications={data.specifications}
              description={data.additional_info?.description}
              auction={auction}
              auctionId={auctionId}
              authData={authData}
              onAuctionUpdate={setData}
              setAuctionTimer={setAuctionTimer}
              biddingHistory={data.bidding_history}
            />
          </div>

          <div className={classes.rightColumn}>
            {/* Bidding Box */}
            <BiddingBox
              auction={auction}
              onBidPlaced={handleBidPlaced}
              auctionTimer={auctionTimer}
            />

            {/* Winner Display - Show when auction has ended or is ending */}
            {((auction?.status === 'ended' || auction?.status === 'closed') || endingAuction) && (
                <AuctionWinnerCard
                  // pass full page `data` so the winner card can access bidding_history and auction_info
                  auction={data}
                  auctionId={auctionId}
                  isEnding={endingAuction}
                  // Prefer user's country currency if available
                  currency={authData?.country?.currency || authData?.country?.currency_ar || undefined}
                />
            )}

            {/* Bidding History */}
            <BiddingHistory biddingHistory={data.bidding_history} auction={auction} />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
