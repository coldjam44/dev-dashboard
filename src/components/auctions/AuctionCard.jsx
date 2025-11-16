"use client";

import Image from "next/image";
import { useContext, useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";
import classes from "./AuctionCard.module.css";
import { useRouter } from "next/navigation";
import AuctionWinnerCard from "./components/AuctionWinnerCard";
import AuctionDetailsModal from "./AuctionDetailsModal";
import AuthContext from "@/store/auth";
import logger from "@/utils/logger";
import { formatCountdownTime } from '@/utils/auctionTimeUtils';
import useRealtimeAuction from "@/hooks/useRealtime";
import { extractAuctionStatus, extractHighBid, getWinner } from "@/utils/auctionWinnerUtils";
import useAutoCloseAuction from "@/hooks/useAutoCloseAuction";
import auctionEndingManager from "@/services/auctionEndingManager";

function AuctionCard({ auction, onUpdated, onNotice, nowTick, auctionTimers }) {
  const t = useTranslations("Auctions");
  const { authData } = useContext(AuthContext);
  const locale = useLocale();
  const [status, setStatus] = useState(extractAuctionStatus(auction) || "pending");
  const [activating, setActivating] = useState(false);
  const [closing, setClosing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  // Local, reactive fields that can be updated by realtime events
  const [currentPrice, setCurrentPrice] = useState(
    auction.auction_info?.current_price ?? auction.current_price ?? auction.starting_price ?? 0
  );
  const [totalBids, setTotalBids] = useState(
    auction.auction_info?.bids_count ?? auction.total_bids ?? auction.bids_count ?? 0
  );
  const [winner, setWinner] = useState(getWinner(auction));
  const [remaining, setRemaining] = useState("—");
  const router = useRouter();

  // Log when auction prop changes
  useEffect(() => {
    console.log('🔄 [AuctionCard] Auction prop changed for auction', auction.auction_id, ':', {
      end_time: auction.end_time,
      auction_info_end_time: auction.auction_info?.end_time,
      ends_at: auction.ends_at,
      end_timestamp: auction.end_timestamp
    });
  }, [auction.end_time, auction.auction_info?.end_time, auction.ends_at, auction.end_timestamp]);

  // Update status when auction prop changes
  useEffect(() => {
    const newStatus = extractAuctionStatus(auction) || "pending";
    if (newStatus !== status) {
      console.log('🔄 [AuctionCard] Status changed:', status, '->', newStatus, 'for auction', auction.auction_id);
      setStatus(newStatus);
    }
  }, [auction.status, auction.auction_status]);

  // Update winner when auction prop changes
  useEffect(() => {
    const newWinner = getWinner(auction);
    if (JSON.stringify(newWinner) !== JSON.stringify(winner)) {
      console.log('🔄 [AuctionCard] Winner changed for auction', auction.auction_id, ':', winner, '->', newWinner);
      setWinner(newWinner);
    }
  }, [auction]);

  // Update currentPrice when auction prop changes
  useEffect(() => {
    const newCurrentPrice = auction.auction_info?.current_price ?? auction.current_price ?? auction.starting_price ?? 0;
    if (newCurrentPrice !== currentPrice) {
      console.log('🔄 [AuctionCard] Updating currentPrice:', currentPrice, '->', newCurrentPrice, 'for auction', auction.auction_id);
      setCurrentPrice(newCurrentPrice);
    }
  }, [auction.auction_info?.current_price, auction.current_price, auction.starting_price]);

  // Update totalBids when auction prop changes
  useEffect(() => {
    const newTotalBids = auction.auction_info?.bids_count ?? auction.total_bids ?? auction.bids_count ?? 0;
    if (newTotalBids !== totalBids) {
      console.log('🔄 [AuctionCard] Updating totalBids:', totalBids, '->', newTotalBids, 'for auction', auction.auction_id);
      setTotalBids(newTotalBids);
    }
  }, [auction.auction_info?.bids_count, auction.total_bids, auction.bids_count]);

  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-US").format(price);
  };

  const formatRemaining = (item, now = Date.now()) => {
    try {
      const nowTickLocal = Number(now || Date.now());
      // Accept many possible names the backend might send. Prefer showing the server snapshot
      // first (so the raw response is visible) and then decrement it using elapsed time.
      const maybe = item?.auction_info?.remaining_time ?? item?.remaining_time ?? item?.time_left ?? item?.time_remaining ?? item?.page_data?.auction_info?.remaining_time ?? item?.page_data?.remaining_time ?? item?.page_data?.time_left ?? item?.timing?.remaining_time;
      
      // Prioritize calculating from end_time for consistency with details page
      const endsAtStr = item?.auction_info?.ends_at || item?.ends_at || item?.auction_info?.end_time || item?.end_time || item?.page_data?.auction_info?.ends_at || item?.page_data?.end_time || item?.timing?.end_time || item?.end_timestamp || item?.end_ts;
      if (endsAtStr) {
        const parsed = Number(endsAtStr);
        if (!Number.isNaN(parsed)) {
          // numeric timestamp: seconds or ms
          const ms = parsed > 1e12 ? parsed : parsed * 1000;
          const diff = Math.max(0, Math.floor((ms - Number(nowTickLocal || Date.now())) / 1000));
          if (diff <= 0) return 'EXPIRED';
          const days = Math.floor(diff / 86400);
          const hours = Math.floor((diff % 86400) / 3600);
          const mins = Math.floor((diff % 3600) / 60);
          const secs = Math.floor(diff % 60);
          return days > 0 ? `${days}d:${hours}h:${mins}m:${secs}s` : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        }
        const endsAt = Date.parse(endsAtStr);
        if (!Number.isNaN(endsAt)) {
          const diff = Math.max(0, Math.floor((endsAt - Number(nowTickLocal || Date.now())) / 1000));
          if (diff <= 0) return 'EXPIRED';
          const days = Math.floor(diff / 86400);
          const hours = Math.floor((diff % 86400) / 3600);
          const mins = Math.floor((diff % 3600) / 60);
          const secs = Math.floor(diff % 60);
          return days > 0 ? `${days}d:${hours}h:${mins}m:${secs}s` : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        }
      }

      if (maybe) {
        // If server sent a string, show it directly
        if (typeof maybe === 'string') return maybe;

        // Convert object / numeric forms to a total seconds snapshot coming from server
        let totFromServer = null;
        if (typeof maybe === 'object') {
          if (typeof maybe.total_seconds !== 'undefined') totFromServer = Number(maybe.total_seconds || 0);
          else {
            const d = Number(maybe.days || 0);
            const h = Number(maybe.hours || 0);
            const m = Number(maybe.minutes || 0);
            const s = Number(maybe.seconds || 0);
            totFromServer = d * 86400 + h * 3600 + m * 60 + s;
          }
        } else if (typeof maybe === 'number') {
          totFromServer = Math.floor(maybe || 0);
        }

        if (totFromServer === null) {
          // fallback to other heuristics later
        } else {
          // If we have a fetched timestamp, compute elapsed and decrement; otherwise show server snapshot.
          const fetched = Number(item?.__fetched_at || 0);
          const elapsed = fetched ? Math.floor((nowTickLocal - fetched) / 1000) : 0;

          // Show server snapshot for a short grace period (1s) to make the raw response visible
          if (!fetched || elapsed <= 1) {
            const days = Math.floor(totFromServer / 86400);
            const hours = Math.floor((totFromServer % 86400) / 3600);
            const mins = Math.floor((totFromServer % 3600) / 60);
            const secs = Math.floor(totFromServer % 60);
            return days > 0 ? `${days}d:${hours}h:${mins}m:${secs}s` : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
          }

          // Otherwise decrement normally
          const rem = Math.max(0, totFromServer - elapsed);
          if (rem <= 0) return 'EXPIRED';
          const days = Math.floor(rem / 86400);
          const hours = Math.floor((rem % 86400) / 3600);
          const mins = Math.floor((rem % 3600) / 60);
          const secs = Math.floor(rem % 60);
          return days > 0 ? `${days}d:${hours}h:${mins}m:${secs}s` : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        }
      }

      // If no server snapshot, fall back to list-enriched snapshot (__initial_total_seconds)
      if (typeof item?.__initial_total_seconds === 'number' && typeof item?.__fetched_at === 'number') {
        try {
          const elapsed = Math.floor((nowTickLocal - Number(item.__fetched_at || nowTickLocal)) / 1000);
          const rem = Math.max(0, Math.floor(Number(item.__initial_total_seconds || 0) - elapsed));
          if (rem <= 0) return 'EXPIRED';
          const days = Math.floor(rem / 86400);
          const hours = Math.floor((rem % 86400) / 3600);
          const mins = Math.floor((rem % 3600) / 60);
          const secs = Math.floor(rem % 60);
          return days > 0 ? `${days}d:${hours}h:${mins}m:${secs}s` : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        } catch (e) {
          // fall through to other heuristics
        }
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  // Recompute remaining using Pusher-only timers (auctionTimers Map). If no timer is present
  // show a neutral placeholder. This makes the card depend solely on realtime updates.
  useEffect(() => {
    try {
      const auctionId = auction.auction_id || auction.id;
      const auctionKey = String(auctionId);

      // Always calculate from the auction's current end_time (updated by parent on extensions)
      const currentEndTime = auction.auction_info?.end_time ?? auction.end_time ?? auction.ends_at ?? auction.end_timestamp ?? null;
      let calculatedRemaining = null;

      if (currentEndTime) {
        try {
          const endMs = typeof currentEndTime === 'string' ? Date.parse(currentEndTime) : Number(currentEndTime);
          if (!Number.isNaN(endMs)) {
            const now = Number(nowTick ?? Date.now());
            calculatedRemaining = Math.max(0, Math.floor((endMs - now) / 1000));
            console.log('🔄 [AuctionCard] Calculated remaining from auction endTime:', {
              auctionId,
              currentEndTime,
              endMs,
              now,
              calculatedRemaining
            });
          }
        } catch (e) {
          console.warn('⚠️ [AuctionCard] Error calculating from auction endTime:', e);
        }
      }

      // Check if we have a realtime timer entry
      const hasTimerEntry = auctionTimers && auctionId && auctionTimers.has && auctionTimers.has(auctionKey);
      const timerEntry = hasTimerEntry ? auctionTimers.get(auctionKey) : null;

      // Compute remaining seconds dynamically based on end_time when available
      let remSeconds = null;
      try {
        if (timerEntry == null) {
          remSeconds = null;
        } else if (typeof timerEntry === 'number') {
          remSeconds = Number(timerEntry);
        } else if (typeof timerEntry === 'object' && timerEntry.end_time) {
          const endMs = Number(timerEntry.end_time);
          const now = Number(nowTick ?? Date.now());
          remSeconds = Math.max(0, Math.floor((endMs - now) / 1000));
        }
      } catch (e) {
        remSeconds = null;
      }

      // Prioritize calculated remaining from auction data (updated by extensions), otherwise use timer-based
      if (calculatedRemaining !== null && calculatedRemaining >= 0) {
        remSeconds = calculatedRemaining;
        console.log('✅ [AuctionCard] Using calculated remaining from auction endTime:', {
          auctionId,
          calculatedRemaining,
          hasTimerEntry,
          timerEntry
        });
      }

      if (remSeconds === null) {
        // cannot compute -> show placeholder
        setRemaining('—');

        // Only log the detailed timer check if we don't have calculated remaining
        if (calculatedRemaining === null) {
          try {
            logger.ends({
              auctionId,
              auctionKey,
              note: 'no timer data available, showing placeholder',
              hasTimer: !!(auctionTimers && auctionTimers.has && auctionTimers.has(auctionKey)),
              timerValue: auctionTimers && auctionTimers.get ? auctionTimers.get(auctionKey) : undefined,
              currentEndTime,
              initial_total_seconds: auction?.__initial_total_seconds,
              fetched_at: auction?.__fetched_at
            });
          } catch (e) {
            // ignore
          }
        }
        return;
      }

      if (remSeconds <= 0) {
        setRemaining(t("card.expired") || "Expired");
        return;
      }

      // Use the same formatting as the detailed bidding box so the UI matches
      try {
        const ms = Number(remSeconds) * 1000;
        const formatted = formatCountdownTime(ms); // includes the ⏳ prefix
        setRemaining(formatted); // keep same full format as bidding box
        console.log('✅ [AuctionCard] Updated countdown for auction', auctionId, ':', formatted);
      } catch (e) {
        // fallback to simple formatting
        const days = Math.floor(remSeconds / 86400);
        const hours = Math.floor((remSeconds % 86400) / 3600);
        const mins = Math.floor((remSeconds % 3600) / 60);
        const secs = Math.floor(remSeconds % 60);
        const formattedTime = days > 0
          ? `${days}d:${hours}h:${mins}m:${secs}s`
          : `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        setRemaining(formattedTime);
      }
    } catch (e) {
      setRemaining("—");
    }
  }, [auction, auctionTimers, nowTick]);

  const getStatusClass = (s) => {
    switch (s) {
      case "active":
        return classes.active;
      case "pending":
        return classes.pending;
      case "ended":
        return classes.ended;
      default:
        return classes.pending;
    }
  };

  const handleActivate = async () => {
    logger.log("USER INTERACTION: Activate button clicked for auction", auction.auction_id);
    setActivating(true);
    try {
      const res = await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/api/auctions/${auction.auction_id}/activate`, {}, {
        headers: {
          Authorization: `Bearer ${authData.token}`,
        },
      });
      // Log activation response for debugging
      // eslint-disable-next-line no-console
      logger.debug("activate response:", res.status, res.data);

      // Treat any 2xx response as success (some backends don't set `success: true`)
      if (res.status >= 200 && res.status < 300) {
        // Use parent's onNotice if provided, otherwise no UI blocking
        if (typeof onUpdated === "function") {
          // optimistic local update
          setStatus("active");
          try {
            await onUpdated();
          } catch (e) {
            // eslint-disable-next-line no-console
            logger.warn("Parent refresh after activation failed:", e);
          }
        }

        if (typeof onNotice === "function") {
          onNotice(res.data?.message || "تم تفعيل المزاد بنجاح");
        }
      } else {
        if (typeof onNotice === "function") {
          onNotice(res.data?.message || "Failed to activate auction");
        }
      }
    } catch (err) {
      logger.error(err);
      if (typeof onNotice === "function") {
        onNotice(err.response?.data?.message || "Error activating auction");
      }
    } finally {
      setActivating(false);
    }
  };

  const handleClose = async () => {
    logger.log("USER INTERACTION: Close button clicked for auction", auction.auction_id);
    setClosing(true);

    try {
      await auctionEndingManager.handleManualEnding(auction, authData, {
        onStatusChange: (newStatus) => setStatus(newStatus),
        onWinnerChange: (winner) => setWinner(winner),
        onUpdate: onUpdated,
        onNotice: onNotice,
        onError: (error) => {
          logger.error("Manual close error:", error);
        }
      });
    } catch (error) {
      logger.error("Manual close failed:", error);
      onNotice?.("Failed to close auction: " + (error.message || "Unknown error"));
    } finally {
      setClosing(false);
    }
  };

  const openDetails = (e) => {
    // ignore clicks from action buttons
    if (e.target.closest("button")) return;
    const auctionId = auction.auction_id || auction.id;
    logger.log("USER INTERACTION: Auction card clicked for auction", auctionId);
    try {
      // Open auction details in a new tab
      const auctionUrl = `${window.location.origin}/${locale}/dashboard/auction/${auctionId}`;
      window.open(auctionUrl, '_blank');
    } catch (e) {
      logger.error("Navigation failed, falling back to modal:", e);
      // fallback to showing modal
      setShowDetails(true);
    }
  };

  // Subscribe to realtime updates for this auction (mainly for extensions and endings)
  // Price/bid updates are now handled by the parent Auctions component
  useRealtimeAuction(auction.auction_id, (payload) => {
    try {
      // eslint-disable-next-line no-console
      logger.debug("Realtime payload (auction card):", auction?.auction_id ?? auction, payload);

      // Handle auction extension events - the parent Auctions component handles these
      // and updates the auction prop, so we don't need to do anything here

      // Handle auction ended events
      if (payload?.event === 'auction.ended' || payload?.type === 'auction.ended' || payload?.action === 'ended') {
        const auctionWinner = getWinner(payload?.auction || payload);
        if (auctionWinner) {
          logger.log("Auction ended, updating winner:", auctionWinner);
          setWinner(auctionWinner);
          setStatus("ended");
        }
      }

      // Note: Price and bid count updates are now handled by the parent Auctions component
      // to ensure consistency across all cards in the listing
    } catch (e) {
      // eslint-disable-next-line no-console
      logger.error("Error applying realtime update in AuctionCard:", e, payload);
    }
  });

  // Auto-close behavior: if end_time passes, attempt to close (admins) and notify UI.
  useAutoCloseAuction(auction, authData, {
    onClosed: (err, data) => {
      // The auction ending service handles all the logic now
      // This callback is kept for backward compatibility
      if (err) {
        logger.warn("Automatic auction ending failed:", err);
      } else {
        logger.log("Automatic auction ending completed for auction", auction.auction_id);
      }
    }
  });

  // Listen for local auction.ended events (from service or other components) and update UI
  useEffect(() => {
    const handler = (e) => {
      try {
        const d = e?.detail || {};
        if (!d || String(d.auction_id) !== String(auction.auction_id)) return;
        setStatus('ended');
        // Update winner if data is available from the event
        if (d?.winner) {
          setWinner(d.winner);
          if (typeof onNotice === 'function') {
            const winnerName = d.winner?.name ?? d.winner?.username ?? 'Winner';
            onNotice(`Auction ended. Winner: ${winnerName}`);
          }
        } else if (d?.auction?.winner) {
          // Fallback for old event structure
          setWinner(d.auction.winner);
          if (typeof onNotice === 'function') {
            const winnerName = d.auction?.winner?.name ?? d.auction?.winner?.username ?? 'Winner';
            onNotice(`Auction ended. Winner: ${winnerName}`);
          }
        }
      } catch (err) {
        logger.error("Error handling local auction ended event:", err);
      }
    };
    window.addEventListener('auction.ended', handler);
    return () => window.removeEventListener('auction.ended', handler);
  }, [auction.auction_id, onNotice]);

  // Listen for local optimistic bid events so the card updates immediately when user places a bid
  useEffect(() => {
    const handler = (e) => {
      try {
        const d = e?.detail || {};
        if (!d || String(d.auction_id) !== String(auction.auction_id)) return;
        // apply optimistic update
        if (typeof d.bid_amount !== 'undefined' && d.bid_amount !== null) {
          setCurrentPrice(d.bid_amount);
        }
        if (typeof d.bids_count !== 'number') {
          setTotalBids((prev) => (Number(prev) || 0) + 1);
        } else {
          setTotalBids(d.bids_count);
        }
      } catch (err) {
        // ignore
      }
    };

    window.addEventListener('auction.bid', handler);
    return () => window.removeEventListener('auction.bid', handler);
  }, [auction.auction_id]);

  return (
  <div className={classes.card} onClick={openDetails} role="button" tabIndex={0}>
      <div className={classes.imageContainer}>
        <Image
          src={auction.main_image_url || "/images/no-image.png"}
          alt={auction.title}
          width={300}
          height={200}
          className={classes.image}
        />
        <div className={`${classes.status} ${getStatusClass(status)}`}>
          {status}
        </div>
      </div>

      <div className={classes.content}>
        <div className={classes.header}>
          <h3 className={classes.title}>{auction.title}</h3>
          <p className={classes.lotNumber}>{auction.lot_number}</p>
        </div>

        <div className={classes.priceInfo}>
          <div className={classes.priceRow}>
            <span className={classes.priceLabel}>{t("card.currentPrice")}</span>
            <span className={classes.currentPrice}>${formatPrice(currentPrice)}</span>
          </div>
          <div className={classes.priceRow}>
            <span className={classes.priceLabel}>{t("card.startingPrice")}</span>
            <span className={classes.startingPrice}>${formatPrice(auction.starting_price)}</span>
          </div>
        </div>

        {/* Winner Information - Show when auction is ended */}
        {status === "ended" && winner && (
          <AuctionWinnerCard auction={auction} winner={winner} highBid={extractHighBid(auction)} compact={true} />
        )}

        <div className={classes.details}>
          <div className={classes.detailItem}>
            <span className={classes.detailLabel}>{t("card.bids")}</span>
            <span className={classes.detailValue}>{totalBids}</span>
          </div>
          <div className={classes.detailItem}>
            <span className={classes.detailLabel}>{t("card.endsIn") || "Ends in"}</span>
            {/* If auction is pending but the server marks remaining_time.expired === true,
                show a waiting animation/label instead of showing 00:00:00 or Expired. */}
            {(() => {
              const isPending = auction?.status?.auction_status === "pending";
              const remainingObj = auction?.timing?.remaining_time || auction?.remaining_time || auction?.auction_info?.remaining_time;
              const isExpiredFlag = remainingObj && typeof remainingObj === 'object' && remainingObj.expired === true;
              if (isPending && isExpiredFlag) {
                return (
                  <span className={`${classes.detailValue} ${classes.waitingWrapper}`}>
                    <span className={classes.spinner} aria-hidden="true" />
                    <span>WAITING FOR ACTIVATION</span>
                  </span>
                );
              }

              return <span className={classes.detailValue}>{remaining}</span>;
            })()}
          </div>
          <div className={classes.detailItem}>
            <span className={classes.detailLabel}>{t("card.location")}</span>
              <span className={classes.detailValue}>{/* localized country */
                (() => {
                  try {
                    // try several possible localized fields
                    const loc = auction.location || {};
                    // fields like country_en / country_ar or country_en_US etc.
                    const localized = loc[`country_${locale}`] || loc[`country_${locale.substring(0,2)}`] || loc.country_en || loc.country_ar || loc.country;
                    if (localized) return localized;

                    // fallback to nested country object
                    const c = loc.country || auction.country || {};
                    return c[`name_${locale}`] || c[`name_${locale.substring(0,2)}`] || c.name || c.country || "";
                  } catch (e) {
                    return auction.location?.country || auction.country?.name || "";
                  }
                })()}</span>
          </div>
        </div>

        <div className={classes.seller}>
          <span className={classes.sellerLabel}>{t("card.seller")}</span>
          <span className={classes.sellerName}>
            {auction.seller?.name ?? auction.seller_name ?? auction.user?.name ?? 'Unknown Seller'}
          </span>
        </div>

        <div className={classes.actionArea}>
          {status === "pending" && (
            <button
              className={classes.activateBtn}
              onClick={handleActivate}
              disabled={activating}
            >
              {activating ? "Activating..." : "Activate"}
            </button>
          )}

          {status === "active" && (
            <button
              className={classes.activateBtn}
              onClick={handleClose}
              disabled={closing}
              style={{ marginLeft: 8, background: 'var(--c-error, #ef4444)' }}
            >
              {closing ? "Closing..." : "End"}
            </button>
          )}
        </div>
      </div>
      {showDetails && (
        <AuctionDetailsModal auctionId={auctionId} onClose={() => setShowDetails(false)} />
      )}
    </div>
  );
}

export default AuctionCard;