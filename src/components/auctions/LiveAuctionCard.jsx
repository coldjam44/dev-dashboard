"use client";

import React, { useState, useMemo, useContext, useEffect } from "react";
import { formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import RealtimeContext from "@/context/RealtimeContext";
import logger from "@/utils/logger";

export default function LiveAuctionCard({ auction: initialAuction, base = "", nowTick = Date.now(), idx = 0 }) {
  // keep local reactive copies for price and bids
  const [localAuction, setLocalAuction] = useState(() => ({ ...initialAuction }));

  // helper to resolve image thumb (copied from register-test page logic)
  const resolveThumb = (item) => {
    const maybe =
      item?.main_image ||
      item?.image ||
      item?.thumbnail ||
      item?.cover_image ||
      item?.image_url ||
      item?.page_data?.auction_info?.main_image ||
      item?.page_data?.auction_info?.image ||
      item?.page_data?.auction_info?.thumbnail ||
      item?.page_data?.auction_info?.images?.[0] ||
      item?.images?.[0] ||
      null;
    if (!maybe) return null;

    const imageBase = (base || "").replace(/\/api\/?$/, "");

    if (typeof maybe === "string") {
      if (/^https?:\/\//i.test(maybe) || maybe.startsWith("data:")) return maybe;
      const pref = imageBase ? imageBase.replace(/\/$/, "") : "";
      return pref + (maybe.startsWith("/") ? maybe : "/" + maybe);
    }
    if (typeof maybe === "object") {
      const candidate =
        maybe.url || maybe.path || maybe.name || maybe?.data?.attributes?.url || maybe?.attributes?.url || maybe?.data?.url || maybe?.formats?.thumbnail?.url || maybe?.formats?.small?.url || maybe?.formats?.medium?.url || maybe?.formats?.large?.url || maybe?.attributes?.formats?.thumbnail?.url || null;
      if (!candidate) return null;
      if (/^https?:\/\//i.test(candidate) || candidate.startsWith("data:")) return candidate;
      const pref = imageBase ? imageBase.replace(/\/$/, "") : "";
      return pref + (candidate.startsWith("/") ? candidate : "/" + candidate);
    }
    return null;
  };

  const thumb = useMemo(() => resolveThumb(localAuction), [localAuction, base]);

  const formatRemaining = (item) => {
    try {
      if (item?.ends_at) {
        const ends = new Date(item.ends_at).getTime();
        let diffMs = Math.max(0, ends - nowTick);
        const tot = Math.floor(diffMs / 1000);
        const days = Math.floor(tot / 86400);
        const hours = Math.floor((tot % 86400) / 3600);
        const mins = Math.floor((tot % 3600) / 60);
        const secs = Math.floor(tot % 60);
        return `${days}d:${hours}h:${mins}m:${secs}s`;
      }

      if (typeof item?.__initial_total_seconds === 'number' && item.__initial_total_seconds > 0 && item.__fetched_at) {
        const elapsed = Math.floor((nowTick - item.__fetched_at) / 1000);
        const rem = Math.max(0, Math.floor(item.__initial_total_seconds) - elapsed);
        const days = Math.floor(rem / 86400);
        const hours = Math.floor((rem % 86400) / 3600);
        const mins = Math.floor((rem % 3600) / 60);
        const secs = Math.floor(rem % 60);
        return `${days}d:${hours}h:${mins}m:${secs}s`;
      }

      const maybe = item?.remaining_time || item?.time_left || item?.page_data?.auction_info?.remaining_time || item?.timing?.remaining_time;
      if (maybe) {
        if (typeof maybe === 'string') return maybe;
        if (typeof maybe === 'object') {
          if (typeof maybe.total_seconds !== 'undefined') {
            const tot = Math.floor(Number(maybe.total_seconds || 0));
            const days = Math.floor(tot / 86400);
            const hours = Math.floor((tot % 86400) / 3600);
            const mins = Math.floor((tot % 3600) / 60);
            const secs = Math.floor(tot % 60);
            return `${days}d:${hours}h:${mins}m:${secs}s`;
          }
          const d = Number(maybe.days || 0);
          const h = Number(maybe.hours || 0);
          const m = Number(maybe.minutes || 0);
          const s = Number(maybe.seconds || 0);
          const tot = d * 86400 + h * 3600 + m * 60 + s;
          const days = Math.floor(tot / 86400);
          const hours = Math.floor((tot % 86400) / 3600);
          const mins = Math.floor((tot % 3600) / 60);
          const secs = Math.floor(tot % 60);
          return `${days}d:${hours}h:${mins}m:${secs}s`;
        }
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  // initial values
  const initialBids = localAuction?.bids_count ?? localAuction?.bidding_history?.length ?? localAuction?.page_data?.auction_info?.bids ?? localAuction?.bids ?? 0;
  const initialPrice = localAuction?.current_price || localAuction?.current_bid || (localAuction?.current && (localAuction.current.amount || localAuction.current.price)) || localAuction?.highest_bid?.amount || localAuction?.max_bid || localAuction?.price || localAuction?.starting_price || localAuction?.page_data?.auction_info?.current_price || null;

  const [bidsCount, setBidsCount] = useState(initialBids);
  const [price, setPrice] = useState(initialPrice);

  const { subscribeAuction } = useContext(RealtimeContext);

  useEffect(() => {
    const auctionId = localAuction?.id ?? localAuction?.auction_id ?? localAuction?.key ?? String(idx);
    if (!auctionId) return undefined;
    const unsub = subscribeAuction(auctionId, (payload) => {
      try {
        logger.debug('LiveAuctionCard: new.bid payload', { auctionId, payload });
        const bidAmount = payload?.bid_amount ?? payload?.amount ?? payload?.current_price;
        if (typeof bidAmount !== 'undefined' && bidAmount !== null) {
          setPrice(bidAmount);
        }

        const serverBidsCount = payload?.bids_count ?? payload?.bids;
        if (typeof serverBidsCount !== 'undefined') {
          setBidsCount(serverBidsCount);
        } else {
          setBidsCount((p) => (Number(p) || 0) + 1);
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        logger.error('Realtime update error for live card', e, payload);
      }
    });

    // Also listen for local simulated events (useful for debugging when backend events
    // aren't available). Dispatch via: window.dispatchEvent(new CustomEvent('local.new.bid', { detail: { auction_id, bid_amount } }))
    const onLocal = (e) => {
      try {
        const payload = e?.detail || {};
        if (!payload) return;
        const id = payload.auction_id ?? payload.id ?? payload.auctionId;
        if (!id) return;
        if (String(id) !== String(auctionId)) return;
        // reuse same update logic
        const bidAmount = payload?.bid_amount ?? payload?.amount ?? payload?.current_price;
        if (typeof bidAmount !== 'undefined' && bidAmount !== null) setPrice(bidAmount);
        const serverBidsCount = payload?.bids_count ?? payload?.bids;
        if (typeof serverBidsCount !== 'undefined') setBidsCount(serverBidsCount);
        else setBidsCount((p) => (Number(p) || 0) + 1);
      } catch (err) {
        logger.error('local.new.bid handler error', err);
      }
    };

    window.addEventListener('local.new.bid', onLocal);

    return () => {
      try { if (typeof unsub === 'function') unsub(); } catch (e) { /* ignore */ }
      try { window.removeEventListener('local.new.bid', onLocal); } catch (e) { }
    };
  }, [localAuction, idx, subscribeAuction]);

  const formatMoney = (v) => {
    if (v == null) return null;
    const num = typeof v === 'number' ? v : Number(String(v).replace(/[^0-9.-]+/g, ''));
    if (Number.isFinite(num)) return num.toLocaleString();
    return String(v);
  };

  const findNumeric = (val) => {
    if (val == null) return null;
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) return String(val);
    if (typeof val === 'string') {
      const m = val.match(/\d+/);
      if (m) return m[0];
      return val;
    }
    return null;
  };

  const numericCandidate =
    findNumeric(localAuction?.id) ||
    findNumeric(localAuction?.auction_id) ||
    findNumeric(localAuction?.page_data?.auction_info?.id) ||
    findNumeric(localAuction?.key) ||
    findNumeric(localAuction?.slug) ||
    String(idx);

  const handleOpenDetails = () => {
    try {
      const parts = window.location.pathname.split('/');
      const locale = parts[1] || 'en';
      window.location.href = `/${locale}/auction-test/${numericCandidate}`;
    } catch (e) {
      window.location.href = `/auction-test/${numericCandidate}`;
    }
  };

  return (
    <div
      onClick={handleOpenDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleOpenDetails(); }}
      style={{ cursor: 'pointer', background: '#fff', borderRadius: 12, padding: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', height: 140, background: '#f6f6f6' }}>
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt={localAuction.title || `auction-${localAuction.id}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888' }}>No image</div>
        )}

        {localAuction?.seller?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={localAuction.seller.avatar} alt="seller" style={{ position: 'absolute', right: 10, bottom: -12, width: 36, height: 36, borderRadius: 18, border: '2px solid #fff', background: '#fff' }} />
        ) : null}
      </div>

      <div style={{ marginTop: 10, flex: '1 1 auto', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>{localAuction.title || localAuction.page_data?.auction_info?.title || `#${localAuction.id}`}</div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: '#c33' }}>
            <div style={{ fontSize: 13 }}>⏳ {formatRemaining(localAuction) || '—'}</div>
            <div style={{ fontSize: 13, color: '#444' }}>👥 Bids : {bidsCount}</div>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ color: '#0b74ff', fontWeight: 700 }}>{price ? formatPrice(price, localAuction) : '-'}</div>
        </div>
      </div>
    </div>
  );
}
