"use client";

import { useState } from "react";
import { formatPrice } from "@/utils/auctionWinnerUtils";
import classes from "./BiddingHistory.module.css";
import EmailPopup from "../../general/EmailPopup";

export default function BiddingHistory({ biddingHistory, auction }) {
  const [emailPopupOpen, setEmailPopupOpen] = useState(false);
  const [selectedBidder, setSelectedBidder] = useState(null);

  const handleEmailClick = (bid) => {
    setSelectedBidder(bid);
    setEmailPopupOpen(true);
  };

  const handlePhoneClick = (bid) => {
    if (bid.user_phone) {
      window.open(`tel:${bid.user_phone}`, '_self');
    }
  };

  const handleWhatsAppClick = (bid) => {
    if (bid.user_phone) {
      const message = encodeURIComponent(`Hello ${bid.user_name || bid.bidder_name || 'there'}, I saw your bid on the auction.`);
      window.open(`https://wa.me/${bid.user_phone.replace(/\D/g, '')}?text=${message}`, '_blank');
    }
  };

  const handleClosePopup = () => {
    setEmailPopupOpen(false);
    setSelectedBidder(null);
  };

  const handleCloseEmailPopup = () => {
    setEmailPopupOpen(false);
    setSelectedBidder(null);
  };

  if (!biddingHistory || biddingHistory.length === 0) {
    return (
      <div className={classes.biddingHistory}>
        <h4>Recent Bids</h4>
        <div className={classes.emptyState}>
          <p>No bids have been placed yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={classes.biddingHistory}>
      <h4>Recent Bids ({biddingHistory.length})</h4>
      <div className={classes.bidList}>
        {biddingHistory.map((bid, index) => (
          <div key={bid.id || index} className={classes.bidItem}>
            <div className={classes.bidderInfo}>
              <span className={classes.bidder}>
                {bid.user_name || bid.bidder_name || 'Anonymous'}
              </span>
              {bid.user_id && (
                <span className={classes.userId}>ID: {bid.user_id}</span>
              )}
              {/* Contact Icons */}
              <div className={classes.contactIcons}>
                {bid.user_email && (
                  <button
                    className={classes.contactIcon}
                    onClick={() => handleEmailClick(bid)}
                    title={`Email: ${bid.user_email}`}
                    type="button"
                  >
                    ✉️
                  </button>
                )}
                {bid.user_phone && (
                  <button
                    className={classes.contactIcon}
                    onClick={() => handlePhoneClick(bid)}
                    title={`Call: ${bid.user_phone}`}
                    type="button"
                  >
                    📞
                  </button>
                )}
                {bid.user_phone && (
                  <button
                    className={classes.contactIcon}
                    onClick={() => handleWhatsAppClick(bid)}
                    title={`WhatsApp: ${bid.user_phone}`}
                    type="button"
                  >
                    💬
                  </button>
                )}
              </div>
            </div>
            <div className={classes.bidDetails}>
              <span className={classes.bidAmount}>
                {formatPrice(parseFloat(bid.amount), auction)}
              </span>
              <span className={classes.bidTime}>
                {bid.created_at ? new Date(bid.created_at).toLocaleString() : 'Invalid Date'}
              </span>
            </div>
          </div>
        ))}
      </div>

      <EmailPopup
        isOpen={emailPopupOpen}
        onClose={handleCloseEmailPopup}
        recipientEmail={selectedBidder?.user_email}
        recipientName={selectedBidder?.user_name || selectedBidder?.bidder_name}
      />
    </div>
  );
}