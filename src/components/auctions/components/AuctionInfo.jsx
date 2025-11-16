"use client";

import { formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import classes from "./AuctionInfo.module.css";

export default function AuctionInfo({ auction }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className={classes.auctionCard}>
      <div className={classes.priceSection}>
        <div className={classes.currentPrice}>
          <span className={classes.label}>Current Price:</span>
          <span className={classes.amount}>
            {formatPrice(auction.current_price, auction)}
          </span>
        </div>
        {auction.starting_price && (
          <div className={classes.startingPrice}>
            <span className={classes.label}>Starting Price:</span>
            <span className={classes.amount}>
              {formatPrice(auction.starting_price, auction)}
            </span>
          </div>
        )}
      </div>

      <div className={classes.details}>
        <div className={classes.detailRow}>
          <span className={classes.label}>Auction Type:</span>
          <span>{auction.auction_type || 'Standard'}</span>
        </div>

        <div className={classes.detailRow}>
          <span className={classes.label}>Start Date:</span>
          <span>{formatDate(auction.start_date)}</span>
        </div>

        <div className={classes.detailRow}>
          <span className={classes.label}>End Date:</span>
          <span>{formatDate(auction.end_date)}</span>
        </div>

        <div className={classes.detailRow}>
          <span className={classes.label}>Total Bids:</span>
          <span>{auction.total_bids || 0}</span>
        </div>

        <div className={classes.detailRow}>
          <span className={classes.label}>Minimum Bid Increment:</span>
          <span>{formatPrice(auction.minimum_bid_increment || 25000, auction)}</span>
        </div>
      </div>
    </div>
  );
}