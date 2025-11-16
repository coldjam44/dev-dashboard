"use client";

import classes from "./AuctionHeader.module.css";
import { extractAuctionStatus } from "@/utils/auctionWinnerUtils";

export default function AuctionHeader({ auction }) {
  return (
    <div className={classes.header}>
      <h1 className={classes.title}>{auction.title}</h1>
      <div className={classes.status}>
        <span className={`${classes.statusBadge} ${extractAuctionStatus(auction) === 'active' ? classes.active : classes.ended}`}>
          {extractAuctionStatus(auction) || 'unknown'}
        </span>
      </div>
    </div>
  );
}