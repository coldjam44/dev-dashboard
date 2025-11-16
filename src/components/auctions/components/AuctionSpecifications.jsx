"use client";

import DetailRow from "../DetailRow";
import AuctionActions from "./AuctionActions";
import AuctionWinnerDisplay from "./AuctionWinnerDisplay";
import ToastNotification from "./ToastNotification";
import { formatPrice, getAuctionCurrency, extractHighBid, isAuctionEnded, getWinner } from "@/utils/auctionWinnerUtils";
import classes from "./AuctionSpecifications.module.css";

export default function AuctionSpecifications({ specifications, description, auction, auctionId, authData, onAuctionUpdate, setAuctionTimer, biddingHistory }) {
  // Extract winner information from auction data (explicit or inferred from bids)
  // `auction` here is auction_info only on the details page; the bidding history lives
  // on the parent `data` object. Merge biddingHistory into the auction object so
  // getWinner() and formatting helpers can infer correctly.
  const mergedAuctionForWinner = {
    ...auction,
    bidding_history: biddingHistory,
    page_data: {
      auction_info: auction,
      bidding_history: biddingHistory
    }
  };

  const winner = getWinner(mergedAuctionForWinner);
  const highBid = extractHighBid(mergedAuctionForWinner, biddingHistory);

  // Prefer currency from the logged-in user's country if available, otherwise fall back
  // to auction-derived currency. `authData` may include country and currency fields.
  const userCurrency = authData?.country?.currency || authData?.country?.currency_ar || null;
  const displayCurrency = userCurrency || getAuctionCurrency(mergedAuctionForWinner);
  const auctionEnded = isAuctionEnded(auction);
  const currency = getAuctionCurrency(auction);

  return (
    <ToastNotification>
      <div className={classes.specifications}>
        {/* Winner Display - Show when auction is ended */}
        {auctionEnded && winner && (
          <AuctionWinnerDisplay
            winner={winner}
            highBid={highBid}
            auction={auction}
            currency={displayCurrency}
          />
        )}

        {/* Auction Actions - Moved before description */}
        <AuctionActions
          auction={auction}
          auctionId={auctionId}
          authData={authData}
          onAuctionUpdate={onAuctionUpdate}
          setAuctionTimer={setAuctionTimer}
        />

        {/* Description */}
        {description && (
          <div className={classes.section}>
            <div className={classes.descriptionHeader}>
              <h3>Description</h3>
            </div>
            <div className={classes.description}>
              <p>{description}</p>
            </div>
          </div>
        )}

        {/* Specifications */}
        {specifications && specifications.length > 0 && (
          <div className={classes.section}>
            <h3>Specifications</h3>
            <div className={classes.specList}>
              {specifications.map((field, index) => (
                <DetailRow
                  key={index}
                  name={field.field_name?.en || field.field_name?.ar || 'Unknown'}
                  value={field.field_value?.en || field.field_value?.ar || field.field_value}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ToastNotification>
  );
}