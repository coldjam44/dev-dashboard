"use client";

import { useContext, useState, useEffect, useRef } from "react";
import { extractAuctionStatus, formatPrice, getAuctionCurrency } from '@/utils/auctionWinnerUtils'
import axios from "axios";
import AuthContext from "@/store/auth";
import { subscribeToAuction } from "@/utils/realtime";
import classes from "./BiddingSection.module.css";

export default function BiddingSection({ auction, onBidPlaced }) {
  const { authData } = useContext(AuthContext);
  const [bidAmount, setBidAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(null);
  const unsubscribeRef = useRef(null);

  // Listen for timer updates via Pusher
  useEffect(() => {
    if (!auction?.id) return;

    // Calculate initial time left
    const calculateTimeLeft = () => {
      const endTime = new Date(auction.end_date).getTime();
      const now = new Date().getTime();
      const difference = endTime - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft(null);
      }
    };

    calculateTimeLeft();

    // Subscribe to Pusher timer updates
    unsubscribeRef.current = subscribeToAuction(auction.id, (data) => {
      if (data.event === 'timer.update' && data.remaining_seconds !== undefined) {
        const remaining = data.remaining_seconds;
        if (remaining > 0) {
          const days = Math.floor(remaining / (24 * 60 * 60));
          const hours = Math.floor((remaining % (24 * 60 * 60)) / (60 * 60));
          const minutes = Math.floor((remaining % (60 * 60)) / 60);
          const seconds = remaining % 60;

          setTimeLeft({ days, hours, minutes, seconds });
        } else {
          setTimeLeft(null);
        }
      }
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [auction.id, auction.end_date]);

  const handleBidSubmit = async (e) => {
    e.preventDefault();

    if (!authData?.token) {
      setError('Please login to place a bid');
      return;
    }

    if (!bidAmount || parseFloat(bidAmount) <= 0) {
      setError('Please enter a valid bid amount');
      return;
    }

    const currentPrice = auction.current_price || auction.starting_price || 0;
    const minIncrement = auction.minimum_bid_increment || 1;

    if (parseFloat(bidAmount) < currentPrice + minIncrement) {
      setError(`Minimum bid must be at least ${formatPrice(currentPrice + minIncrement, auction)}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const response = await axios.post(`${apiBase}/api/auctions/${auction.id}/bid`, {
        amount: parseFloat(bidAmount)
      }, {
        headers: {
          Authorization: `Bearer ${authData.token}`,
          'Content-Type': 'application/json'
        }
      });

      setBidAmount('');
      if (onBidPlaced) {
        onBidPlaced(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to place bid');
    } finally {
      setLoading(false);
    }
  };

  const isAuctionActive = extractAuctionStatus(auction) === 'active' && timeLeft !== null;
  const currentPrice = auction.current_price || auction.starting_price || 0;
  const minBid = currentPrice + (auction.minimum_bid_increment || 1);

  return (
    <div className={classes.biddingSection}>
      {/* Countdown Timer */}
      {timeLeft && (
        <div className={classes.countdown}>
          <h4>Time Remaining</h4>
          <div className={classes.timer}>
            <div className={classes.timeUnit}>
              <span className={classes.timeValue}>{timeLeft.days}</span>
              <span className={classes.timeLabel}>Days</span>
            </div>
            <div className={classes.timeUnit}>
              <span className={classes.timeValue}>{timeLeft.hours}</span>
              <span className={classes.timeLabel}>Hours</span>
            </div>
            <div className={classes.timeUnit}>
              <span className={classes.timeValue}>{timeLeft.minutes}</span>
              <span className={classes.timeLabel}>Min</span>
            </div>
            <div className={classes.timeUnit}>
              <span className={classes.timeValue}>{timeLeft.seconds}</span>
              <span className={classes.timeLabel}>Sec</span>
            </div>
          </div>
        </div>
      )}

      {/* Bidding Form */}
      {isAuctionActive ? (
        <div className={classes.bidForm}>
          <h4>Place Your Bid</h4>
          <form onSubmit={handleBidSubmit}>
            <div className={classes.inputGroup}>
              <label htmlFor="bidAmount">Bid Amount ({getAuctionCurrency(auction)})</label>
              <input
                type="number"
                id="bidAmount"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                placeholder={`Minimum: ${minBid}`}
                min={minBid}
                step="0.01"
                required
              />
            </div>

            {error && <div className={classes.error}>{error}</div>}

            <button
              type="submit"
              className={classes.bidButton}
              disabled={loading || !bidAmount}
            >
              {loading ? 'Placing Bid...' : 'Place Bid'}
            </button>
          </form>
        </div>
      ) : (
        <div className={classes.auctionEnded}>
          <h4>Auction Ended</h4>
          <p>This auction has ended. No more bids can be placed.</p>
        </div>
      )}
    </div>
  );
}