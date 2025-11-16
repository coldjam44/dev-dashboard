"use client";

import { formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import classes from "./AuctionWinnerDisplay.module.css";

export default function AuctionWinnerDisplay({ winner, highBid, auction, compact = false, currency: currencyProp = null }) {
  const currency = currencyProp || getAuctionCurrency(auction);
  if (!winner) return null;

  if (compact) {
    // Compact version for cards
    return (
      <div className={classes.winnerCompact}>
        <span className={classes.trophyIcon}>🏆</span>
        <div className={classes.winnerDetails}>
          <span className={classes.winnerName}>{winner.name || winner.username || 'Unknown'}</span>
          <span className={classes.winningBid}>{formatPrice(highBid, currency)}</span>
        </div>
      </div>
    );
  }

  // Full version for details page
  return (
    <div className={classes.winnerFull}>
      <div className={classes.winnerHeader}>
        <div className={classes.trophyIcon}>🏆</div>
        <h3 className={classes.winnerTitle}>Auction Winner</h3>
      </div>

      <div className={classes.winnerInfo}>
        <div className={classes.winnerDetails}>
          <div className={classes.winnerName}>
            <span className={classes.label}>Winner:</span>
            <span className={classes.value}>{winner.name || winner.username || 'Unknown'}</span>
          </div>

          <div className={classes.highBid}>
            <span className={classes.label}>Winning Bid:</span>
            <span className={classes.value}>{formatPrice(highBid, currency)}</span>
          </div>
        </div>

        {winner.profile_image && (
          <div className={classes.winnerAvatar}>
            <img
              src={winner.profile_image}
              alt={winner.name || 'Winner'}
              className={classes.avatar}
            />
          </div>
        )}
      </div>
    </div>
  );
}