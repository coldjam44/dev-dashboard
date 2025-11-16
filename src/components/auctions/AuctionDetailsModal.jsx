"use client";

import { useEffect, useState, useContext } from "react";
import axios from "axios";
import Modal from "@/components/general/Modal";
import classes from "./AuctionDetailsModal.module.css";
import AuthContext from "@/store/auth";
import Image from "next/image";
import logger from "@/utils/logger";

export default function AuctionDetailsModal({ auctionId, onClose }) {
  const { authData } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`/api/auctions/${auctionId}/full-details`, {
          headers: authData?.token ? { Authorization: `Bearer ${authData.token}` } : {},
        });
        if (!mounted) return;
        setData(res.data.page_data || res.data);
      } catch (err) {
        logger.error(err);
        setError(err.response?.data?.message || err.message || "Failed to load auction details");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchDetails();
    return () => { mounted = false; };
  }, [auctionId, authData]);

  return (
    <Modal onClose={onClose}>
      <div className={classes.container}>
        {loading && <div className={classes.loading}>Loading...</div>}
        {error && <div className={classes.error}>{error}</div>}

        {!loading && !error && data && (
          <div className={classes.content}>
            <header className={classes.header}>
              <h2>{data.auction_info?.title || data.title || data.lot_number}</h2>
              <div className={classes.prices}>
                <div>Current: {data.auction_info?.current_price || data.current_price}</div>
                <div>Next Min: {data.auction_info?.next_minimum_bid || data.next_minimum_bid}</div>
              </div>
            </header>

            <section className={classes.gallery}>
              {data.images?.main_image && (
                <div className={classes.mainImage}>
                  <Image src={data.images.main_image} alt="main" width={640} height={360} />
                </div>
              )}
              {data.images?.sub_images && data.images.sub_images.length > 0 && (
                <div className={classes.subImages}>
                  {data.images.sub_images.map((src, idx) => (
                    <div key={idx} className={classes.thumb}>
                      <Image src={src} alt={`img-${idx}`} width={140} height={80} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className={classes.infoRow}>
              <div className={classes.col}>
                <h4>Seller</h4>
                <p>{data.seller?.name}</p>
                <p>{data.seller?.phone}</p>
              </div>

              <div className={classes.col}>
                <h4>Timing</h4>
                <p>Start: {data.auction_info?.start_time || data.start_time || 'N/A'}</p>
                <p>End: {data.auction_info?.end_time || data.end_time || 'N/A'}</p>
                <p>Remaining: {data.auction_info?.remaining_time ? `${data.auction_info.remaining_time.days}d ${data.auction_info.remaining_time.hours}h` : 'N/A'}</p>
              </div>
            </section>

            <section className={classes.bids}>
              <h4>Bidding History</h4>
              {data.bidding_history && data.bidding_history.length > 0 ? (
                <ul>
                  {data.bidding_history.map((b) => (
                    <li key={b.id || `${b.user_id}-${b.amount}-${b.created_at}`}>
                      <strong>{b.user_name || b.bidder_name || b.user?.name}</strong>
                      <span> — {b.amount || b.bid_amount}</span>
                      <small> ({b.created_at || b.time})</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <div>No bids yet</div>
              )}
            </section>

            <div className={classes.actions}>
              <button onClick={onClose} className={classes.closeBtn}>Close</button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
