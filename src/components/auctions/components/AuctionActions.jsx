"use client";

import { useState } from "react";
import axios from "axios";
import { useToast } from "./ToastNotification";
import logger from "@/utils/logger";
import auctionEndingService from '@/services/auctionEndingService';
import classes from "./AuctionSpecifications.module.css";

export default function AuctionActions({ auction, auctionId, authData, onAuctionUpdate, setAuctionTimer }) {
  const [isExtending, setIsExtending] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [extendMinutes, setExtendMinutes] = useState(5); // Default 5 minutes
  const { showToast } = useToast();
  // Handle extend minutes change
  const handleExtendMinutesChange = (value) => {
    const numValue = parseInt(value) || 1;
    // Limit between 1 and 60 minutes
    const clampedValue = Math.max(1, Math.min(60, numValue));
    setExtendMinutes(clampedValue);
  };

  // Increment extend minutes
  const incrementExtendMinutes = () => {
    handleExtendMinutesChange(extendMinutes + 1);
  };

  // Decrement extend minutes
  const decrementExtendMinutes = () => {
    handleExtendMinutesChange(extendMinutes - 1);
  };

  // Handle set auction to 1 minute
  const handleSetToOneMinute = async () => {
    if (!authData?.token) {
      showToast('Please login first', 'error');
      return;
    }

    // Check if user is admin
    if (!authData.is_admin && authData.role !== 'admin') {
      showToast('Admin access required to set auction time', 'error');
      return;
    }

    // Confirm action
    if (!confirm('Are you sure you want to set this auction to end in 1 minute?')) {
      return;
    }

    setIsExtending(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const apiUrl = `${apiBase}/api/auctions/${auctionId}/set-time`;

      const startTime = Date.now();
      const response = await axios.patch(
        apiUrl,
        { minutes: 1 },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      const responseTime = Date.now() - startTime;

      logger.log('✅ [AuctionActions] Set to 1 min API response received:', {
        status: response.status,
        statusText: response.statusText,
        responseTime: `${responseTime}ms`,
        hasData: !!response.data,
        data: response.data,
        timestamp: new Date().toISOString()
      });

      if (response.data.status) {
        showToast('Auction set to end in 1 minute successfully!', 'success');

        // Update auction data to reflect new end time
        if (onAuctionUpdate && response.data.data) {
          onAuctionUpdate(prevData => ({
            ...prevData,
            auction_info: {
              ...prevData.auction_info,
              end_time: response.data.data.new_end_time
            }
          }));
        }

        // Update auctionTimer to reflect the new time (1 minute from now)
        if (setAuctionTimer && response.data.data?.new_end_time) {
          const newEndTime = new Date(response.data.data.new_end_time);
          const now = Date.now();
          const remainingSeconds = Math.max(0, Math.floor((newEndTime - now) / 1000));

          setAuctionTimer({
            auction_id: Number(auctionId),
            remaining_seconds: remainingSeconds,
            end_time: newEndTime.getTime()
          });
        }
      } else {
        showToast(response.data.message || 'Failed to set auction time', 'error');
      }
    } catch (error) {
      logger.error('❌ [AuctionActions] Set to 1 min error:', error);
      showToast(error.response?.data?.message || error.message || 'Failed to set auction time', 'error');
    } finally {
      setIsExtending(false);
    }
  };

  // Handle extend auction
  const handleExtendAuction = async () => {
    if (!authData?.token) {
      showToast('Please login first', 'error');
      return;
    }

    if (!authData.is_admin && authData.role !== 'admin') {
      showToast('Admin access required to extend auctions', 'error');
      return;
    }

    setIsExtending(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const apiUrl = `${apiBase}/api/auctions/${auctionId}/extend`;

      const startTime = Date.now();
      const response = await axios.patch(
        apiUrl,
        { minutes: extendMinutes },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      const responseTime = Date.now() - startTime;

      logger.log('✅ [AuctionActions] Extend API response received:', {
        status: response.status,
        statusText: response.statusText,
        responseTime: `${responseTime}ms`,
        hasData: !!response.data,
        data: response.data,
        timestamp: new Date().toISOString()
      });

      if (response.data.status) {
        showToast(`Auction extended by ${extendMinutes} minutes successfully!`, 'success');

        // Update auction data to reflect new end time
        if (onAuctionUpdate && response.data.data) {
          onAuctionUpdate(prevData => ({
            ...prevData,
            auction_info: {
              ...prevData.auction_info,
              end_time: response.data.data.new_end_time
            }
          }));
        }

        // Update auctionTimer to reflect the extension
        if (setAuctionTimer && response.data.data?.new_end_time) {
          const newEndTime = new Date(response.data.data.new_end_time);
          const now = Date.now();
          const remainingSeconds = Math.max(0, Math.floor((newEndTime - now) / 1000));

          setAuctionTimer({
            auction_id: Number(auctionId),
            remaining_seconds: remainingSeconds,
            end_time: newEndTime.getTime()
          });
        }
      } else {
        showToast(response.data.message || 'Failed to extend auction', 'error');
      }
    } catch (error) {
      logger.error('❌ [AuctionActions] Extend auction error:', error);
      showToast(error.response?.data?.message || error.message || 'Failed to extend auction', 'error');
    } finally {
      setIsExtending(false);
    }
  };

  // Handle end auction
  const handleEndAuction = async () => {
    if (!authData?.token) {
      showToast('Please login first', 'error');
      return;
    }

    // Check if user is admin
    if (!authData.is_admin && authData.role !== 'admin') {
      showToast('Admin access required to end auctions', 'error');
      return;
    }

    // Confirm action
    if (!confirm('Are you sure you want to end this auction? This action cannot be undone.')) {
      return;
    }

    setIsEnding(true);
    try {
      await auctionEndingService.endAuction(
        { id: Number(auctionId), auction_id: Number(auctionId), ...auction },
        authData,
        {
          isManual: true,
          onSuccess: (result) => {
            logger.log('[AuctionActions] Auction ended via service:', { auctionId, result });

            const auctionPayload = result?.auction || result?.data || result || {};
            const winner = auctionPayload?.winner || result?.winner || null;
            const bids = auctionPayload?.bidding_history || auctionPayload?.bids || result?.bidding_history || null;
            let highestBid = auctionPayload?.highest_bid ?? auctionPayload?.highestBid ?? result?.highest_bid ?? null;
            if (!highestBid && Array.isArray(bids) && bids.length > 0) {
              highestBid = bids.find(b => b.is_highest)?.amount || bids[0]?.amount || bids[0]?.value || bids[0]?.bid_amount || null;
            }

            let successMessage = 'Auction ended successfully!';
            if (winner) {
              successMessage += `\nWinner: ${winner.name || winner.user_name || winner.username || winner.id}`;
              if (highestBid) successMessage += `\nHighest Bid: ${highestBid}`;
            } else if (Array.isArray(bids) && bids.length > 0) {
              const top = bids.find(b => b.is_highest) || bids[0];
              successMessage += `\nWinner (inferred): ${top?.user_name || top?.user || top?.bidder || 'Unknown'}\nHighest Bid: ${top?.amount || top?.value || top?.bid_amount}`;
            } else {
              successMessage += '\nNo winner (no bids placed)';
            }

            showToast(successMessage, 'success');

            if (onAuctionUpdate) {
              onAuctionUpdate(prevData => ({
                ...prevData,
                auction_info: {
                  ...prevData.auction_info,
                  ...auctionPayload,
                  status: 'ended'
                }
              }));
            }

            if (setAuctionTimer) setAuctionTimer(null);
          },
          onError: (error) => {
            logger.error('[AuctionActions] Auction ending failed via service:', error);
            showToast(error?.message || 'Failed to end auction', 'error');
          },
          onUpdate: async () => {
            try {
              const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
              const res = await axios.get(`${apiBase}/api/auctions/${auctionId}/full-details`, {
                headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
              });
              if (res.data) {
                if (onAuctionUpdate) onAuctionUpdate(res.data.page_data || res.data);
              }
            } catch (err) {
              logger.warn('[AuctionActions] Failed to refresh auction data after ending:', err);
            }
          }
        }
      );
    } catch (error) {
      logger.error('End auction error (service):', error);
      showToast(error?.message || 'Failed to end auction', 'error');
    } finally {
      setIsEnding(false);
    }
  };
  if (!authData || (!authData.is_admin && authData.role !== 'admin')) {
    return null;
  }

  const isActive = auction?.status === 'active';

  return (
    <div className={classes.actionButtons}>
      {/* Extend Auction Section */}
      <div className={classes.extendSection}>
        <label className={classes.extendLabel}>Extend by:</label>
        <div className={classes.extendControls}>
          <div className={classes.extendInputGroup}>
            <button
              onClick={decrementExtendMinutes}
              disabled={isExtending || extendMinutes <= 1}
              className={classes.adjustBtn}
              type="button"
              aria-label="Decrease minutes"
            >
              −
            </button>
            <input
              type="number"
              min="1"
              max="60"
              value={extendMinutes}
              onChange={(e) => handleExtendMinutesChange(e.target.value)}
              disabled={isExtending}
              className={classes.extendInput}
              aria-label="Extension minutes"
            />
            <button
              onClick={incrementExtendMinutes}
              disabled={isExtending || extendMinutes >= 60}
              className={classes.adjustBtn}
              type="button"
              aria-label="Increase minutes"
            >
              +
            </button>
            <span className={classes.minutesLabel}>min</span>
          </div>
          <button
            onClick={handleExtendAuction}
            disabled={isExtending || !isActive}
            className={`${classes.actionButton} ${classes.extendButton}`}
          >
            {isExtending ? 'Extending...' : `Extend ${extendMinutes} min`}
          </button>
        </div>
      </div>

      {/* Separator */}
      <div className={classes.separator}>
      </div>

      {/* Set to 1 Minute Button */}
      <button
        onClick={handleSetToOneMinute}
        disabled={isExtending || !isActive}
        className={`${classes.actionButton} ${classes.setTimeButton}`}
      >
        {isExtending ? 'Setting...' : 'Set to 1 min'}
      </button>

      {/* Separator */}
      <div className={classes.separator}>
      </div>

      {/* End Auction Button */}
      <button
        onClick={handleEndAuction}
        disabled={isEnding || !isActive}
        className={`${classes.actionButton} ${classes.endButton}`}
      >
        {isEnding ? 'Ending...' : 'End Auction'}
      </button>
    </div>
  );
}