"use client";

import { useState, useEffect } from "react";
import { getWinner, extractHighBid, isAuctionEnded, formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import WinnerDataProvider from "./WinnerDataProvider";
import logger from "@/utils/logger";
import classes from "./AuctionWinnerCard.module.css";

export default function AuctionWinnerCard({
  auction,
  auctionId,
  compact = false,
  showAlways = false,
  isEnding = false, // New prop to indicate if auction is currently ending
  currency: currencyProp = null
}) {
  const currency = currencyProp || getAuctionCurrency(auction);
  const [winnerData, setWinnerData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Extract winner data from auction object (explicit or inferred)
  const extractedWinner = getWinner(auction);
  const highBid = extractHighBid(auction);
  const auctionEnded = isAuctionEnded(auction);

  // Determine which winner data to use
  const displayWinner = winnerData || extractedWinner;

  // Only show if auction has ended, has winner data, is ending, or showAlways is true
  const shouldShow = showAlways || auctionEnded || auction?.winner_user_id || auction?.auction_info?.winner_user_id || isEnding;
  logger.log('🏆 [AuctionWinnerCard] Render check:', {
    auctionId,
    showAlways,
    auctionEnded,
    hasWinnerId: !!(auction?.winner_user_id || auction?.auction_info?.winner_user_id),
    isEnding,
    shouldShow,
    displayWinner: !!displayWinner,
    loading
  });

  if (!shouldShow) {
    return null;
  }

  // Don't show if no winner data and not loading
  if (!displayWinner && !loading) {
    return null;
  }

  if (compact) {
    // Compact version for auction cards
    return (
      <div className={classes.winnerCardCompact}>
        <div className={classes.winnerHeaderCompact}>
          <span className={classes.trophyIcon}>🏆</span>
          <div className={classes.winnerInfoCompact}>
            <span className={classes.winnerName}>
              {loading ? 'Loading...' : (displayWinner?.name || 'Unknown Winner')}
            </span>
            <span className={classes.winningBid}>
              {formatPrice(highBid, currency)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Full version for details/modals
  return (
    <div className={classes.winnerCard}>
      <div className={classes.winnerHeader}>
        <div className={classes.trophyIcon}>🏆</div>
        <h3 className={classes.winnerTitle}>Auction Winner</h3>
      </div>

      <div className={classes.winnerContent}>
        {loading ? (
          <div className={classes.loading}>
            <span>Loading winner information...</span>
          </div>
        ) : displayWinner ? (
          <div className={classes.winnerDetails}>
            <div className={classes.winnerInfo}>
              <div className={classes.winnerName}>
                <span className={classes.label}>Winner:</span>
                <span className={classes.value}>{displayWinner.name}</span>
              </div>

              <div className={classes.winningBid}>
                <span className={classes.label}>Winning Bid:</span>
                <span className={classes.value}>{formatPrice(highBid, currency)}</span>
              </div>

              {displayWinner.username && (
                <div className={classes.winnerUsername}>
                  <span className={classes.label}>Username:</span>
                  <span className={classes.value}>@{displayWinner.username}</span>
                </div>
              )}
            </div>

            {displayWinner.profile_image && (
              <div className={classes.winnerAvatar}>
                <img
                  src={displayWinner.profile_image}
                  alt={displayWinner.name}
                  className={classes.avatar}
                />
              </div>
            )}
          </div>
        ) : (
          <div className={classes.noWinner}>
            <span>No winner information available</span>
          </div>
        )}
      </div>

      {/* WinnerDataProvider component for fetching additional data */}
      {(auctionEnded || auction?.winner_user_id || auction?.auction_info?.winner_user_id || isEnding) && !extractedWinner && (
        <WinnerDataProvider
          auctionId={auctionId || auction?.auction_id || auction?.id}
          auction={auction}
          onWinnerData={(data) => {
            setWinnerData(data);
            setLoading(false);
          }}
          autoFetch={true}
          isEnding={isEnding}
        />
      )}
    </div>
  );
}