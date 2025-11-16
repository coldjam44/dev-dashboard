"use client";

import classes from "./WinnerBox.module.css";
import { extractAuctionStatus, formatPrice } from "@/utils/auctionWinnerUtils";

export default function WinnerBox({ auction, winner, highBid }) {
  // Only show if auction is ended and we have winner info
  if (!auction || extractAuctionStatus(auction) !== 'ended' || !winner) {
    return null;
  }

  return (
    <div className={classes.winnerBox}>
      <div className={classes.winnerHeader}>
        <div className={classes.trophyIcon}>🏆</div>
        <h3 className={classes.winnerTitle}>Auction Ended</h3>
      </div>

      <div className={classes.winnerInfo}>
        <div className={classes.winnerDetails}>
          <div className={classes.winnerName}>
            <span className={classes.label}>Winner:</span>
            <span className={classes.value}>{winner.name || winner.username || 'Unknown'}</span>
          </div>

          <div className={classes.highBid}>
            <span className={classes.label}>Winning Bid:</span>
            <span className={classes.value}>{formatPrice(highBid, auction)}</span>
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