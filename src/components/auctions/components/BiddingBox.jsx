"use client";

import { useState, useEffect, useContext, useRef } from "react";
import axios from "axios";
import AuthContext from "@/store/auth";
import RealtimeContext from "@/context/RealtimeContext";
import classes from "./BiddingBox.module.css";
import formatRemaining from '@/utils/formatRemaining'
import useAutoCloseAuction from '@/hooks/useAutoCloseAuction'
import { formatCountdownTime, isValidAuctionTimer } from '@/utils/auctionTimeUtils'
import { formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import logger from "@/utils/logger";

export default function BiddingBox({ auction, onBidPlaced, auctionTimer }) {
  const { authData } = useContext(AuthContext);
  const { subscribeAuction, sendAuctionBid } = useContext(RealtimeContext);

  const [bidAmount, setBidAmount] = useState(null);
  const [placingBid, setPlacingBid] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [userBidAmount, setUserBidAmount] = useState(null);
  const [endedLocal, setEndedLocal] = useState(false);
  const [toast, setToast] = useState(null);
  const userBidTimerRef = useRef(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [secondsRemaining, setSecondsRemaining] = useState(null);
  const [endTimeLocal, setEndTimeLocal] = useState(() => {
    // Try to get end_time from auction data, or calculate it from remaining_time
    const endTime = auction?.auction_info?.end_time ?? auction?.end_time ?? auction?.ends_at ?? auction?.end_timestamp ?? null;
    if (endTime) return endTime;
    
    // Fallback: calculate end time from remaining_time if available
    const remainingTime = auction?.remaining_time;
    if (remainingTime && !remainingTime.expired && remainingTime.total_seconds) {
      return new Date(Date.now() + (remainingTime.total_seconds * 1000)).toISOString();
    }
    
    return null;
  });
  // Prefer realtime timer (Pusher). If none available, show neutral placeholder.
  const [remainingState, setRemainingState] = useState('—');
  const [liveCountdown, setLiveCountdown] = useState('—');
  const [isUpdating, setIsUpdating] = useState(false);
  const timerRef = useRef(null);

  // Component lifecycle logging
  useEffect(() => {
    logger.log('🏗️ [BiddingBox] Component mounted:', {
      auctionId: auction?.id,
      auctionTitle: auction?.auction_info?.title,
      hasAuthData: !!authData,
      hasAuctionTimer: !!auctionTimer,
      timestamp: new Date().toISOString()
    });

    return () => {
      logger.log('🗑️ [BiddingBox] Component unmounting:', {
        auctionId: auction?.id
      });
    };
  }, []);

  // Log prop changes
  useEffect(() => {
    logger.log('🔄 [BiddingBox] Props changed:', {
      auctionId: auction?.id,
      auctionTitle: auction?.auction_info?.title,
      auctionStatus: auction?.status,
      auctionActive: auction?.is_active,
      hasOnBidPlaced: !!onBidPlaced,
      hasAuctionTimer: !!auctionTimer,
      timerRemainingSeconds: auctionTimer?.remaining_seconds,
      timestamp: new Date().toISOString()
    });
  }, [auction, onBidPlaced, auctionTimer]);

  // Log state changes
  useEffect(() => {
    logger.log('💰 [BiddingBox] Bid state changed:', {
      bidAmount,
      placingBid,
      agreeTerms,
      userBidAmount,
      endedLocal
    });
  }, [bidAmount, placingBid, agreeTerms, userBidAmount, endedLocal]);

  // Custom function to update countdown with animation
  const updateCountdownWithAnimation = (newValue) => {
    logger.log("⏰ [BiddingBox] updateCountdownWithAnimation called:", {
      newValue,
      previousValue: liveCountdown,
      timestamp: new Date().toISOString()
    });

    // Always trigger animation for any countdown change
    if (newValue !== liveCountdown) {
      logger.log("✅ [BiddingBox] Countdown changed, triggering animation");
      setIsUpdating(true);
      setLiveCountdown(newValue);

      // Remove the updating class after animation completes
      setTimeout(() => {
        logger.log("⏰ [BiddingBox] Animation completed, removing updating class");
        setIsUpdating(false);
      }, 800); // Slightly longer for better visibility
    } else {
      logger.log("⚪ [BiddingBox] Countdown unchanged, no animation needed");
      setLiveCountdown(newValue);
    }
  };

  // Client-side countdown timer - integrated with real-time updates
  useEffect(() => {
    logger.log('🔄 [BiddingBox] auctionTimer changed, updating countdown:', {
      auctionTimer,
      hasAuctionTimer: !!auctionTimer,
      remainingSeconds: auctionTimer?.remaining_seconds,
      endTime: auctionTimer?.end_time,
      auctionId: auction?.id,
      timestamp: new Date().toISOString()
    });

    if (!timerRef.current || !auctionTimer || auctionTimer.remaining_seconds === undefined) {
      logger.warn('⚠️ [BiddingBox] Cannot start countdown - missing requirements:', {
        hasTimerRef: !!timerRef.current,
        hasAuctionTimer: !!auctionTimer,
        hasRemainingSeconds: auctionTimer?.remaining_seconds !== undefined,
        timestamp: new Date().toISOString()
      });
      return;
    }

    logger.log("⏰ [BiddingBox] Starting countdown with auctionTimer:", {
      auction_id: auctionTimer.auction_id,
      remaining_seconds: auctionTimer.remaining_seconds,
      end_time: auctionTimer.end_time,
      current_auction_id: auction?.id
    });

    const remainingSeconds = auctionTimer.remaining_seconds;
    if (remainingSeconds === undefined || remainingSeconds < 0) {
      return;
    }

    // Format milliseconds back into "Xd:XXh:XXm:XXs"
    function formatTime(ms) {
      return formatCountdownTime(ms);
    }

    // Start countdown from the server-provided remaining seconds
    let remaining = remainingSeconds * 1000; // Convert to milliseconds

    // Update immediately with current time
    timerRef.current.textContent = formatTime(remaining);

    const countdown = setInterval(() => {
      remaining -= 1000;
      const formattedTime = formatTime(remaining);
      timerRef.current.textContent = formattedTime;
      logger.log("⏰ [BiddingBox] Countdown tick:", {
        remaining_ms: remaining,
        formatted: formattedTime,
        timestamp: new Date().toISOString()
      });
      if (remaining <= 0) {
        logger.log("⏰ [BiddingBox] Countdown finished!");
        clearInterval(countdown);
        timerRef.current.textContent = "ENDED";

        // Trigger auction ending when time is up - update database
        logger.log("🏁 [BiddingBox] Time is up - triggering auction end and database update");
        setEndedLocal(true);

        // Notify parent component that auction has ended
        if (onBidPlaced) {
          onBidPlaced({
            ended: true,
            auction_id: auction?.id,
            reason: 'timer_expired'
          });
        }
      }
    }, 1000);

    return () => clearInterval(countdown);
  }, [auctionTimer, auction?.id]);

  // Calculate bidding parameters
  const currentPrice = parseFloat(auction?.current_price) || parseFloat(auction?.starting_price) || 0;
  const minIncrement = parseFloat(auction?.min_increment) || parseFloat(auction?.minimum_bid_increment) || 25000; // Default to 25,000 if not specified
  const minRequired = currentPrice + minIncrement;
  const stepSize = minIncrement;

  // Format money helper
  const formatMoney = (amount) => {
    return new Intl.NumberFormat('en-US').format(amount);
  };

  // Use shared formatter to calculate remaining time (returns human string, 'EXPIRED', or null)
  const localFormatRemaining = () => {
    // create a shallow copy and prefer endTimeLocal when present
    const copy = { ...auction };
    copy.auction_info = { ...(auction?.auction_info || {}), end_time: endTimeLocal };
    copy.end_time = endTimeLocal ?? auction?.end_time;
    copy.ends_at = endTimeLocal ?? auction?.ends_at;
    return formatRemaining(copy, nowTick)
  }

  // Sanitize input
  const sanitizeInput = (raw) => {
    const n = Math.round(Number(String(raw).replace(/[^0-9.-]+/g, '')) || 0);
    if (!stepSize) return Math.max(n, minRequired);
    const diff = n - minRequired;
    const snapped = minRequired + Math.round(diff / stepSize) * stepSize;
    return Math.max(minRequired, snapped);
  };

  // Show toast notification
  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000); // Auto hide after 4 seconds
  };

  // Show user bid notification
  const showUserBid = (amount) => {
    try {
      setUserBidAmount(amount);
      if (userBidTimerRef.current) clearTimeout(userBidTimerRef.current);
      userBidTimerRef.current = setTimeout(() => {
        setUserBidAmount(null);
        userBidTimerRef.current = null;
      }, 5000);
    } catch (e) { /* ignore */ }
  };

  // Place bid function
  const placeBid = async () => {
    logger.log('💰 [BiddingBox] Starting bid placement process:', {
      auctionId: auction?.id,
      bidAmount,
      minRequired,
      agreeTerms,
      isAuctionActive: auction?.is_active && auction?.status === 'active',
      hasAuth: !!authData?.token,
      timestamp: new Date().toISOString()
    });

    if (!agreeTerms) {
      logger.warn('⚠️ [BiddingBox] Bid blocked: Terms not agreed');
      showToast('Please agree to the terms and confirm you have inspected the item before bidding.');
      return;
    }

    const isAuctionActive = auction?.is_active && auction?.status === 'active';
    if (!isAuctionActive) {
      logger.warn('⚠️ [BiddingBox] Bid blocked: Auction not active', {
        is_active: auction?.is_active,
        status: auction?.status
      });
      showToast('This auction is not active. Bidding is not allowed.');
      return;
    }

    if (!auction?.id) {
      logger.error('❌ [BiddingBox] Bid blocked: Missing auction ID');
      showToast('Missing auction id');
      return;
    }

    if (!authData || !authData.token) {
      logger.warn('⚠️ [BiddingBox] Bid blocked: User not authenticated');
      showToast('Please login first');
      return;
    }

    // Check if user is trying to bid on their own auction
    const sellerId = auction?.ad?.user_id;
    if (authData.id && sellerId && authData.id === sellerId) {
      logger.warn('⚠️ [BiddingBox] Bid blocked: User trying to bid on own auction', {
        userId: authData.id,
        sellerId: sellerId
      });
      showToast('You cannot bid on your own auction.');
      return;
    }

    const amount = sanitizeInput(bidAmount || 0);
    logger.log('💰 [BiddingBox] Bid amount sanitized:', {
      originalAmount: bidAmount,
      sanitizedAmount: amount,
      minRequired
    });

    if (amount < minRequired) {
      logger.warn('⚠️ [BiddingBox] Bid blocked: Amount too low', {
        amount,
        minRequired
      });
      showToast(`Bid must be at least ${minRequired}`);
      return;
    }

    logger.log('🚀 [BiddingBox] Proceeding with bid placement');
    setPlacingBid(true);

    try {
      // Try realtime submission first
      if (typeof sendAuctionBid === 'function') {
        logger.log('📡 [BiddingBox] Attempting realtime bid submission');
        try {
          const realtimePayload = {
            bid_amount: amount.toString(),
            auction_id: auction.id
          };
          if (authData && authData.token) realtimePayload.token = authData.token;

          logger.log('📡 [BiddingBox] Realtime payload:', realtimePayload);

          const startTime = Date.now();
          const res = await sendAuctionBid(auction.id, realtimePayload);
          const responseTime = Date.now() - startTime;

          logger.log('✅ [BiddingBox] Realtime bid response:', {
            responseTime: `${responseTime}ms`,
            ok: res?.ok,
            hasAck: !!res?.ack,
            ackData: res?.ack
          });

          if (res && res.ok) {
            const ack = res.ack || {};
            const newCurrent = Number(ack?.data?.auction?.current_price ?? ack?.data?.current_price ?? ack?.current_price ?? amount) || amount;

            logger.log('💰 [BiddingBox] Bid successful via realtime:', {
              newCurrentPrice: newCurrent,
              bidAmount: amount
            });

            // Update auction data
            if (onBidPlaced) {
              const bidData = { new_price: newCurrent, amount, user_name: authData.first_name || authData.name };
              logger.log('🔄 [BiddingBox] Calling onBidPlaced callback:', bidData);
              onBidPlaced(bidData);
            }

            showUserBid(amount);
            const nextMin = Number(newCurrent) + (stepSize || 0);
            setBidAmount(nextMin);
            return;
          }
        } catch (err) {
          logger.debug('📡 [BiddingBox] Realtime bid failed, falling back to HTTP:', {
            error: err.message,
            auctionId: auction.id,
            bidAmount: amount
          });
        }
      }

      // Fallback to HTTP
      logger.log('🌐 [BiddingBox] Attempting HTTP bid submission');
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const base = apiBase.replace(/\/$/, '');
      const url = base ? `${base}/api/auctions/${auction.id}/bid` : `/api/auctions/${auction.id}/bid`;

      logger.log('📡 [BiddingBox] HTTP bid URL:', url);

      // Try primary payload first
      let res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authData.token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({ bid_amount: amount.toString() }),
      });

      let body = null;
      let succeeded = false;

      if (res.ok) {
        body = await res.json().catch(() => null);
        succeeded = true;
        logger.log('✅ [BiddingBox] HTTP bid successful (primary payload):', {
          status: res.status,
          responseData: body
        });
      } else {
        logger.warn('⚠️ [BiddingBox] Primary HTTP bid failed, trying fallbacks:', {
          status: res.status,
          responseText: await res.text().catch(() => 'Unable to read response')
        });

        // If primary attempt fails, try fallback payload keys
        const alternatives = [
          { price: amount },
          { value: amount },
          { bid: amount },
        ];

        for (const alt of alternatives) {
          try {
            logger.log('🔄 [BiddingBox] Trying fallback payload:', alt);
            const r2 = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authData.token}`,
                'Accept': 'application/json'
              },
              body: JSON.stringify(alt),
            });

            if (r2.ok) {
              res = r2;
              body = await r2.json().catch(() => null);
              succeeded = true;
              logger.log('✅ [BiddingBox] HTTP bid successful (fallback payload):', {
                payload: alt,
                responseData: body
              });
              break;
            }
            logger.warn('⚠️ [BiddingBox] Fallback attempt failed:', {
              payload: alt,
              status: r2.status
            });
          } catch (inner) {
            logger.warn('❌ [BiddingBox] Fallback error:', {
              payload: alt,
              error: inner?.message || inner
            });
          }
        }
      }

      if (!succeeded) {
        const errorText = body && typeof body === 'object' ? (body.message || body.error || JSON.stringify(body)) : String(body || `HTTP ${res.status}`);
        logger.error('❌ [BiddingBox] Bid API error:', {
          status: res.status,
          body,
          url,
          payload: { bid_amount: amount },
          timestamp: new Date().toISOString()
        });
        throw new Error(`Bid failed: ${res.status} - ${errorText}`);
      }

      const newCurrent = body?.data?.auction?.current_price ?? body?.data?.current_price ?? body?.current_price ?? amount;
      logger.log('💰 [BiddingBox] HTTP bid completed successfully:', {
        newCurrentPrice: newCurrent,
        bidAmount: amount
      });

      if (onBidPlaced) {
        const bidData = { new_price: newCurrent, amount, user_name: authData.first_name || authData.name };
        logger.log('🔄 [BiddingBox] Calling onBidPlaced callback:', bidData);
        onBidPlaced(bidData);
      }

      showUserBid(amount);
      const nextMin = Number(newCurrent) + (stepSize || 0);
      setBidAmount(nextMin);
      logger.log('✅ [BiddingBox] Bid placement completed successfully');

    } catch (err) {
      logger.error('❌ [BiddingBox] Bid placement failed:', {
        error: err.message,
        auctionId: auction?.id,
        bidAmount: amount,
        timestamp: new Date().toISOString()
      });
      showToast(err.response?.data?.message || err.message || 'Failed to place bid');
    } finally {
      logger.log('🏁 [BiddingBox] Bid placement process finished');
      setPlacingBid(false);
    }
  };

  // Initialize bid amount
  useEffect(() => {
    if (minRequired && !bidAmount) {
      setBidAmount(minRequired);
    }
  }, [minRequired, bidAmount]);

  // Handle timer updates from parent component (higher priority than Pusher events)
  useEffect(() => {
    if (auctionTimer && auctionTimer.remaining_seconds !== undefined) {
      logger.log("⏰ [BiddingBox] Received auctionTimer update:", {
        auction_id: auctionTimer.auction_id,
        remaining_seconds: auctionTimer.remaining_seconds,
        end_time: auctionTimer.end_time,
        current_auction_id: auction?.id,
        timestamp: new Date().toISOString()
      });
      const remaining = auctionTimer.remaining_seconds;
      setSecondsRemaining(Math.max(0, remaining));
      
      // Update end time if provided
      if (auctionTimer.end_time) {
        setEndTimeLocal(auctionTimer.end_time);
      }
      
      // Update remaining state display
      if (remaining > 0) {
        const days = Math.floor(remaining / (24 * 60 * 60));
        const hours = Math.floor((remaining % (24 * 60 * 60)) / (60 * 60));
        const minutes = Math.floor((remaining % (60 * 60)) / 60);
        const seconds = remaining % 60;
        
        const timeString = days > 0 
          ? `${days}d ${hours}h ${minutes}m ${seconds}s`
          : hours > 0 
            ? `${hours}h ${minutes}m ${seconds}s`
            : minutes > 0 
              ? `${minutes}m ${seconds}s`
              : `${seconds}s`;
        
        setRemainingState(timeString);
      } else {
        setRemainingState('ENDED');
        setEndedLocal(true);
      }
    }
  }, [auctionTimer, auction?.id]);

  // Log auctionTimer changes for debugging
  useEffect(() => {
    if (auctionTimer) {
      logger.log('🔄 [BiddingBox] auctionTimer prop changed:', {
        auction_id: auctionTimer.auction_id,
        remaining_seconds: auctionTimer.remaining_seconds,
        end_time: auctionTimer.end_time,
        current_auction_id: auction?.id,
        timestamp: new Date().toISOString()
      });
    } else {
      logger.log('🔄 [BiddingBox] auctionTimer prop is null/undefined');
    }
  }, [auctionTimer]);

  // Realtime subscription
  useEffect(() => {
    if (!auction?.id) return;

    const unsubscribe = subscribeAuction(auction.id, async (payload) => {
      try {
        logger.log('🔄 [BiddingBox] Realtime event received:', payload);
        logger.log('🔄 [BiddingBox] Event type detection:', {
          has_remaining_seconds: payload.remaining_seconds !== undefined,
          has_auction_id: payload.auction_id !== undefined,
          has_new_end_time: payload.new_end_time !== undefined,
          has_extended_minutes: payload.extended_minutes !== undefined,
          payload_keys: Object.keys(payload)
        });

        // Handle timer update events
        if (payload.remaining_seconds !== undefined && payload.auction_id) {
          logger.log("⏰ [BiddingBox] Received timer.update event:", {
            auction_id: payload.auction_id,
            remaining_seconds: payload.remaining_seconds,
            end_time: payload.end_time,
            is_valid_for_current_auction: isValidAuctionTimer({ auction_id: payload.auction_id }, auction?.id),
            timestamp: new Date().toISOString()
          });
          const remaining = payload.remaining_seconds;
          setSecondsRemaining(Math.max(0, remaining));
          
          // Update end time if provided
          if (payload.end_time) {
            setEndTimeLocal(payload.end_time);
          }
          
          // Update countdown display immediately
          if (remaining > 0) {
            const days = Math.floor(remaining / (24 * 60 * 60));
            const hours = Math.floor((remaining % (24 * 60 * 60)) / (60 * 60));
            const minutes = Math.floor((remaining % (60 * 60)) / 60);
            const seconds = remaining % 60;
            
            const timeString = days > 0 
              ? `${days}d:${hours}h:${minutes}m:${seconds}s`
              : hours > 0 
                ? `${hours}h:${minutes}m:${seconds}s`
                : minutes > 0 
                  ? `${minutes}m:${seconds}s`
                  : `${seconds}s`;
            
            setRemainingState(timeString);
            updateCountdownWithAnimation(timeString);
          } else {
            setRemainingState('ENDED');
            updateCountdownWithAnimation('ENDED');
            setEndedLocal(true);
          }
          return;
        }

        // Handle auction extension events (identified by new_end_time and extended_minutes)
        if (payload.new_end_time && payload.extended_minutes && payload.auction_id) {
          logger.log("BiddingBox: Received auction.extended event:", payload);
          // The AuctionDetailsPage handles refetching and updating auctionTimer
          // The countdown timer will automatically update when auctionTimer prop changes
          return;
        }

        // If payload signals auction ended, mark ended locally so UI updates immediately
        const ev = payload?.event || payload?.type || payload?.action;
        const status = payload?.status || payload?.auction?.status || payload?.auction_status;
        if (ev === 'auction.ended' || ev === 'ended' || String(status) === 'ended' || status === 'closed') {
          setEndedLocal(true);
          if (onBidPlaced) onBidPlaced({ ended: true, auction_id: auction.id });
          return;
        }

        // Handle auction extension events (server may send new_end_time/newEndTime/end_time)
        const newEnd = payload?.new_end_time ?? payload?.newEndTime ?? payload?.end_time ?? payload?.ends_at ?? payload?.endsAt ?? null;
        if (newEnd) {
          // update local end time so countdown reacts immediately
          setEndTimeLocal(newEnd);
        }

        // Update auction price if new bid
        if (payload.bid_amount || payload.current_price) {
          const newPrice = payload.current_price || payload.bid_amount;
          if (onBidPlaced) {
            onBidPlaced({
              new_price: newPrice,
              amount: newPrice,
              user_name: payload.bidder?.name || payload.bidder_name || 'Anonymous'
            });
          }
        }
      } catch (e) {
        logger.error('Realtime handler error:', e);
      }
    });

    return unsubscribe;
  }, [auction?.id, subscribeAuction, onBidPlaced]);

  // Update live countdown every second
  useEffect(() => {
    logger.log('🔄 [BiddingBox] Starting live countdown updater:', {
      auctionTimer,
      secondsRemaining,
      endTimeLocal,
      auctionId: auction?.id,
      timestamp: new Date().toISOString()
    });

    const updateCountdown = () => {
      let remaining = null;
      
      // Priority 1: Use auctionTimer data if available
      if (isValidAuctionTimer(auctionTimer, auction?.id)) {
        remaining = auctionTimer.remaining_seconds;
        logger.log("BiddingBox: Using auctionTimer data:", remaining);
      }
      // Priority 2: Use secondsRemaining if available
      else if (secondsRemaining !== null) {
        remaining = secondsRemaining;
        logger.log("BiddingBox: Using secondsRemaining:", remaining);
      }
      // Priority 3: Calculate from endTimeLocal
      else if (endTimeLocal) {
        logger.log("BiddingBox: Calculating from endTimeLocal:", endTimeLocal);
        try {
          const endTimeMs = new Date(endTimeLocal).getTime();
          if (!isNaN(endTimeMs)) {
            remaining = Math.max(0, Math.floor((endTimeMs - Date.now()) / 1000));
            logger.log("BiddingBox: Calculated remaining from endTimeLocal:", remaining);
          } else {
            logger.warn("BiddingBox: Invalid endTimeLocal format:", endTimeLocal);
          }
        } catch (error) {
          logger.error("BiddingBox: Error calculating from endTimeLocal:", error);
        }
      }
      
      if (remaining !== null) {
        if (remaining <= 0) {
          updateCountdownWithAnimation('ENDED');
          setEndedLocal(true);
        } else {
          const days = Math.floor(remaining / (24 * 60 * 60));
          const hours = Math.floor((remaining % (24 * 60 * 60)) / (60 * 60));
          const minutes = Math.floor((remaining % (60 * 60)) / 60);
          const seconds = remaining % 60;
          
          let timeString;
          if (days > 0) {
            timeString = `${days}d:${hours}h:${minutes}m:${seconds}s`;
          } else if (hours > 0) {
            timeString = `${hours}h:${minutes}m:${seconds}s`;
          } else if (minutes > 0) {
            timeString = `${minutes}m:${seconds}s`;
          } else {
            timeString = `${seconds}s`;
          }
          
          updateCountdownWithAnimation(timeString);
        }
        logger.log("BiddingBox: Updated liveCountdown to:", remaining, "seconds");
      } else {
        logger.log("BiddingBox: No remaining time available, setting to —");
        updateCountdownWithAnimation('—');
      }
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [auctionTimer, secondsRemaining, endTimeLocal, auction?.id]);

  // When parent auction prop changes, refresh local end time
  useEffect(() => {
    const newEnd = auction?.auction_info?.end_time ?? auction?.end_time ?? auction?.ends_at ?? auction?.end_timestamp ?? null;
    setEndTimeLocal(newEnd);
  }, [auction?.auction_info?.end_time, auction?.end_time, auction?.ends_at, auction?.end_timestamp]);

  // Debug: log remaining/time info on each tick so we can verify countdown re-evaluates
  useEffect(() => {
    try {
      const r = localFormatRemaining();
      // eslint-disable-next-line no-console
      logger.debug('[BiddingBox] countdown', { nowTick, endTimeLocal, remaining: r });
    } catch (e) {
      // ignore
    }
  }, [nowTick, endTimeLocal]);

  // Update visible remaining string in state on every tick or when auctionTimer changes.
  // Only use realtime-provided timer (auctionTimer). Do NOT fall back to server snapshot.
  useEffect(() => {
    try {
      if (!auctionTimer || (auctionTimer.remaining_seconds === undefined && !auctionTimer.end_time)) {
        // No realtime timer -> neutral placeholder
        setRemainingState('—');
        return;
      }

      // Prefer remaining_seconds when present
      let ms = null;
      if (typeof auctionTimer.remaining_seconds === 'number') {
        ms = Number(auctionTimer.remaining_seconds) * 1000;
      } else if (auctionTimer.end_time) {
        // fall back to end_time inside the realtime payload (already normalized by utils)
        try { ms = Math.max(0, Number(auctionTimer.end_time) - Date.now()); } catch (e) { ms = null; }
      }

      if (ms !== null) {
        try {
          const formatted = formatCountdownTime(ms);
          // keep same style as bidding box (includes ⏳)
          setRemainingState(formatted);
        } catch (e) {
          setRemainingState('—');
        }
      } else {
        setRemainingState('—');
      }
    } catch (e) {
      setRemainingState('—');
    }
  }, [nowTick, auctionTimer]);

  // Check if auction is active and allows bidding
  const isAuctionActive = auction?.is_active && auction?.status === 'active' && !endedLocal;

// Toast notification component
  const Toast = () => {
    if (!toast) return null;

    return (
      <div className={`${classes.toast} ${classes[toast.type]}`}>
        <div className={classes.toastContent}>
          <span className={classes.toastMessage}>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className={classes.toastClose}
          >
            ×
          </button>
        </div>
      </div>
    );
  };

  // Install auto-close behavior (hook handles admin-only close calls internally)
  useAutoCloseAuction(auction, authData, {
    onClosed: () => setEndedLocal(true),
  })

  return (
    <>
      <div className={classes.biddingBox}>
        <div className={classes.header}>
          <div className={classes.title}>{auction?.title || `#${auction?.id}`}</div>
          <div ref={timerRef} className={`${classes.timer} ${isUpdating ? classes.updating : ''}`}>⏳ {liveCountdown}</div>
        </div>

        <div className={classes.priceSection}>
          <div className={classes.priceItem}>
            <div className={classes.label}>Current Price</div>
            <div className={classes.value}>{currentPrice ? formatPrice(currentPrice, auction) : '-'}</div>
          </div>
          <div className={classes.priceItem}>
            <div className={classes.label}>Min Increment</div>
            <div className={classes.value}>{minIncrement ? formatPrice(minIncrement, auction) : '-'}</div>
          </div>
        </div>

        <div className={classes.bidInput}>
          <label className={classes.inputLabel}>Bidding Amount</label>
          <div className={classes.inputGroup}>
            <button
              onClick={() => {
                const newAmount = sanitizeInput((bidAmount || minRequired) - (stepSize || 0));
                logger.log('🖱️ [BiddingBox] Decrement button clicked:', {
                  currentAmount: bidAmount,
                  stepSize,
                  newAmount,
                  minRequired,
                  timestamp: new Date().toISOString()
                });
                setBidAmount(newAmount);
              }}
              disabled={placingBid || !isAuctionActive}
              className={classes.adjustBtn}
            >
              —
            </button>
            <input
              type="text"
              value={bidAmount ? formatMoney(bidAmount) : ''}
              onChange={(e) => {
                const newAmount = sanitizeInput(e.target.value);
                logger.log('⌨️ [BiddingBox] Bid amount input changed:', {
                  inputValue: e.target.value,
                  sanitizedAmount: newAmount,
                  previousAmount: bidAmount,
                  minRequired,
                  timestamp: new Date().toISOString()
                });
                setBidAmount(newAmount);
              }}
              disabled={!isAuctionActive}
              className={classes.bidInputField}
            />
            <button
              onClick={() => {
                const newAmount = sanitizeInput((bidAmount || minRequired) + (stepSize || 0));
                logger.log('🖱️ [BiddingBox] Increment button clicked:', {
                  currentAmount: bidAmount,
                  stepSize,
                  newAmount,
                  minRequired,
                  timestamp: new Date().toISOString()
                });
                setBidAmount(newAmount);
              }}
              disabled={placingBid || !isAuctionActive}
              className={classes.adjustBtn}
            >
              +
            </button>
          </div>
          <div className={classes.bidHint}>
            Min required: {minRequired ? formatPrice(minRequired, auction) : '—'}
            {stepSize ? ` · Step: ${formatPrice(stepSize, auction)}` : ''}
          </div>
        </div>

        <div className={classes.terms}>
          <label className={classes.checkboxLabel}>
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => {
                const newValue = !!e.target.checked;
                logger.log('☑️ [BiddingBox] Terms agreement changed:', {
                  previousValue: agreeTerms,
                  newValue,
                  isAuctionActive,
                  timestamp: new Date().toISOString()
                });
                setAgreeTerms(newValue);
              }}
              disabled={!isAuctionActive}
              className={classes.checkbox}
            />
            <span className={classes.checkboxText}>
              I agree to terms and conditions & I have inspected the item
            </span>
          </label>
        </div>

        <button
          onClick={() => {
            if (placingBid || !isAuctionActive) return; // Prevent multiple clicks
            
            logger.log('🖱️ [BiddingBox] Bid button clicked:', {
              auctionId: auction?.id,
              bidAmount,
              minRequired,
              agreeTerms,
              isAuctionActive,
              placingBid,
              timestamp: new Date().toISOString()
            });
            placeBid();
          }}
          disabled={placingBid || !isAuctionActive}
          className={classes.bidButton}
        >
          <span>{placingBid ? 'Placing…' : isAuctionActive ? 'Bid Now' : 'Auction Ended'}</span>
          <span aria-hidden>🔨</span>
        </button>

        {userBidAmount && (
          <div className={classes.userBid}>
            You've bid {formatPrice(userBidAmount, auction)}. You can place a higher bid anytime.
          </div>
        )}

      </div>
      <Toast />
    </>
  );
}