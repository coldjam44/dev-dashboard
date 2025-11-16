"use client";

import React, { useEffect, useState, useRef, useContext } from "react";
import { formatPrice, getAuctionCurrency } from "@/utils/auctionWinnerUtils";
import RealtimeContext from "@/context/RealtimeContext";

const base = process.env.NEXT_PUBLIC_BASE_URL || "";

export default function AuctionDetailsClient({ id }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  // Don't read localStorage during render to avoid SSR/CSR hydration mismatches.
  // Load authData on mount instead.
  const [authData, setAuthData] = useState(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('authData') || 'null');
      if (stored) setAuthData(stored);
    } catch (e) {
      // ignore
    }
  }, []);

  const [bidAmount, setBidAmount] = useState(null);
  const [placingBid, setPlacingBid] = useState(false);
  const [stepSize, setStepSize] = useState(0);
  const [minRequired, setMinRequired] = useState(0);
  

  
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [lastRawResponse, setLastRawResponse] = useState(null);
  const idRef = useRef(null);

  const { subscribeAuction, sendAuctionBid } = useContext(RealtimeContext);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [recentBids, setRecentBids] = useState([]);
  const [userBidAmount, setUserBidAmount] = useState(null);
  const userBidTimerRef = useRef(null);
  const recentRealtimeRef = useRef(0);
  const [selectedImage, setSelectedImage] = useState(null);

  const showUserBid = (amount) => {
    try {
      setUserBidAmount(amount);
      if (userBidTimerRef.current) clearTimeout(userBidTimerRef.current);
      userBidTimerRef.current = setTimeout(() => { setUserBidAmount(null); userBidTimerRef.current = null; }, 5000);
    } catch (e) { /* ignore */ }
  };

  // Maintain a small recent bids list (basic history). Dedup by id, newest-first, limit to 5.
  const addRecentBid = (raw) => {
    try {
      if (!raw) return;
      const normalizeWho = (who) => {
        if (!who) return null;
        if (typeof who === 'string') return who;
        if (typeof who === 'object') {
          try {
            return who.name || who.display_name || who.first_name || who.email || String(who.id || '') || JSON.stringify(who);
          } catch (e) { return String(who); }
        }
        return String(who);
      };

      // try to extract a stable bidder id when present so we can reliably
      // dedupe optimistic entries vs server-sent events even if the display
      // name differs (first-name vs full-name etc.). Fall back to email
      // or stringified id when available.
      const bidderId = raw?.user?.id ?? raw?.user_id ?? raw?.bidder?.id ?? raw?.bidder_id ?? raw?.bidder_id ?? raw?.user?.uid ?? raw?.bidder_uid ?? raw?.email ?? raw?.user_email ?? null;

      const b = {
        id: raw?.id ?? raw?.bid_id ?? `r-${Date.now()}`,
        amount: Number(raw?.amount ?? raw?.bid_amount ?? raw?.price ?? raw?.current_price ?? raw?.value ?? null) || null,
        display_name: normalizeWho(raw?.display_name ?? raw?.bidder ?? raw?.bidder_name ?? raw?.user_name ?? raw?.user ?? (authData?.first_name || authData?.name)),
        bidder_id: bidderId ? String(bidderId) : null,
        created_at: raw?.created_at ?? raw?.timestamp ?? new Date().toISOString(),
        // mark locally-created/acknowledged entries as pending so realtime can replace them
        pending: !!raw?.pending || !!raw?.optimistic || false,
      };
      setRecentBids((prev) => {
        try {
          const existing = Array.isArray(prev) ? prev : [];
          // Filter out duplicates by id or by matching amount+display_name within a short time window
          const parsedNewTime = new Date(b.created_at).getTime() || Date.now();
          const filtered = existing.filter((x) => {
            try {
              if (!x) return false;
              const xid = String(x.id || '');
              if (xid && xid === String(b.id)) return false; // same id -> drop old
              // normalize comparison values
              const xAmount = Number(x.amount || 0) || 0;
              const bAmount = Number(b.amount || 0) || 0;
              const sameAmount = xAmount && bAmount && xAmount === bAmount;
              const xWho = String((x.display_name || '')).trim().toLowerCase();
              const bWho = String((b.display_name || '')).trim().toLowerCase();
              const sameWho = xWho && bWho && xWho === bWho;
              const xt = new Date(x.created_at).getTime() || 0;
              // increase the window slightly to account for network/processing delays
              const near = Math.abs(xt - parsedNewTime) < 15000; // 15s window

              // If we have stable bidder ids, prefer matching by that first (covers
              // cases where display name differs between optimistic and server event)
              const xBidder = x.bidder_id ? String(x.bidder_id) : null;
              const bBidder = b.bidder_id ? String(b.bidder_id) : null;
              if (xBidder && bBidder && xBidder === bBidder && sameAmount && near) return false;

              // if same amount and same who within short time, consider duplicate -> drop old
              if (sameAmount && sameWho && near) return false;
              // if existing entry is pending (optimistic/ack) and the new one is close in time and amount,
              // drop the pending entry so the server-sent bid replaces the pending one.
              if (x.pending && sameAmount && near) return false;
              return true;
            } catch (e) { return true; }
          });
          const next = [b].concat(filtered).slice(0, 5);
          return next;
        } catch (e) { return prev; }
      });
    } catch (e) {}
  };

  // Fetch the last N bids once from the server to seed the recentBids list.
  const fetchRecentBids = async (numeric, limit = 5) => {
    if (!numeric) return;
    try {
      const stored = (() => {
        try { return JSON.parse(localStorage.getItem('authData') || 'null'); } catch (e) { return null; }
      })();
      const headers = { Accept: 'application/json' };
      if (stored && stored.token) headers.Authorization = `Bearer ${stored.token}`;
      // Try to request a limited list; many backends accept `?limit=` or `?per_page=` — fallback to full list and slice.
      const url = (base || '') + `/auctions/${numeric}/bids?limit=${limit}`;
      const res = await fetch(url, { headers });
      const ct = res.headers.get('content-type') || '';
      const body = ct.includes('application/json') ? await res.json().catch(() => null) : await res.text().catch(() => null);
      if (!res.ok) {
        // fallback: if server returns non-ok, try without limit
        const r2 = await fetch((base || '') + `/auctions/${numeric}/bids`, { headers });
        const ct2 = r2.headers.get('content-type') || '';
        const body2 = ct2.includes('application/json') ? await r2.json().catch(() => null) : await r2.text().catch(() => null);
        if (!r2.ok) return;
        const list2 = body2?.bids || body2?.data || [];
        const normalized = Array.isArray(list2) ? list2.map((b) => ({ id: b?.id ?? b?.bid_id ?? `r-${Date.now()}`, amount: b?.amount ?? b?.bid_amount ?? b?.price ?? b?.value ?? null, display_name: b?.user_name || b?.user?.name || b?.bidder_name || b?.user_email || null, created_at: b?.created_at ?? b?.timestamp })) : [];
        normalized.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setRecentBids(normalized.slice(0, limit));
        return;
      }
      const list = body?.bids || body?.data || body;
      if (!Array.isArray(list)) return;
      const normalized = list.map((b) => ({ id: b?.id ?? b?.bid_id ?? `r-${Date.now()}`, amount: b?.amount ?? b?.bid_amount ?? b?.price ?? b?.value ?? null, display_name: b?.user_name || b?.user?.name || b?.bidder_name || b?.user_email || null, created_at: b?.created_at ?? b?.timestamp }));
      normalized.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setRecentBids(normalized.slice(0, limit));
    } catch (e) {
      console.debug('fetchRecentBids error', e?.message || e);
    }
  };

  const fetchById = async (numeric, opts = {}) => {
    if (!numeric) return;
    const { background = false } = opts || {};
    idRef.current = numeric;
    // only show global loading UI when this is not a background poll
    if (!background) setLoading(true);
    setError(null);
    try {
      // include auth token on GET if available so bidding history (often protected) is returned
      const stored = (() => {
        try { return JSON.parse(localStorage.getItem('authData') || 'null'); } catch (e) { return null; }
      })();
      const headers = { Accept: 'application/json' };
      if (stored && stored.token) headers.Authorization = `Bearer ${stored.token}`;
  const res = await fetch((base || "") + `/auctions/${numeric}/full-details`, { headers });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json().catch(() => null) : await res.text().catch(() => null);
  // store raw response for debugging
  setLastRawResponse(body);
  console.debug('fetchById response:', { status: res.status, body });
  setData(body?.data || body);
  // bids/log removed: we keep auction data only
    } catch (e) {
      setError(e);
    } finally {
      if (!background) setLoading(false);
    }
  };

  useEffect(() => {
    const onConnect = () => setRealtimeConnected(true);
    const onDisconnect = () => setRealtimeConnected(false);
    const onError = () => setRealtimeConnected(false);
    try {
      window.addEventListener('realtime:connect', onConnect);
      window.addEventListener('realtime:disconnect', onDisconnect);
      window.addEventListener('realtime:connect_error', onError);
      window.addEventListener('realtime:error', onError);
      // seed initial state from window if available (debug helper)
      try { if (window.__SOCKET && window.__SOCKET.connected) setRealtimeConnected(true); } catch (e) {}
    } catch (e) {}
    return () => {
      try {
        window.removeEventListener('realtime:connect', onConnect);
        window.removeEventListener('realtime:disconnect', onDisconnect);
        window.removeEventListener('realtime:connect_error', onError);
        window.removeEventListener('realtime:error', onError);
      } catch (e) {}
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    const raw = String(id || "");
    const numeric = raw.match(/\d+/)?.[0] || raw;
    fetchById(numeric);
    // seed recent bids once from server (do not poll) and then rely on realtime updates
    try { fetchRecentBids(numeric, 5); } catch (e) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const resolveThumb = (item) => {
    let maybe =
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
    // If the candidate is an array, pick the first element
    if (Array.isArray(maybe) && maybe.length) maybe = maybe[0];
    if (!maybe) return null;

    const imageBase = (base || "").replace(/\/api\/?$/, "");

    if (typeof maybe === "string") {
      // if absolute URL or data URI, return as-is; otherwise prefix with backend host
      if (/^https?:\/\//i.test(maybe) || maybe.startsWith("data:") || maybe.startsWith('//')) return maybe;
      const pref = imageBase ? imageBase.replace(/\/$/, "") : "";
      return pref + (maybe.startsWith("/") ? maybe : "/" + maybe);
    }
    if (typeof maybe === "object") {
      // Try several nested shapes returned by various backends (Strapi-like, file objects, etc.)
      const candidate =
        maybe.url ||
        maybe.path ||
        maybe.name ||
        maybe.src ||
        maybe.location ||
        maybe.preview ||
        maybe?.data?.attributes?.url ||
        maybe?.attributes?.url ||
        maybe?.data?.url ||
        maybe?.formats?.thumbnail?.url ||
        maybe?.formats?.small?.url ||
        maybe?.formats?.medium?.url ||
        maybe?.formats?.large?.url ||
        maybe?.attributes?.formats?.thumbnail?.url ||
        null;
      if (!candidate) return null;
      if (/^https?:\/\//i.test(candidate) || candidate.startsWith("data:") || candidate.startsWith('//')) return candidate;
      const pref = imageBase ? imageBase.replace(/\/$/, "") : "";
      // Some backends return paths without a leading slash like 'uploads/..'
      return pref + (candidate.startsWith("/") ? candidate : "/" + candidate);
    }
    return null;
  };

  // base url for images (strip any trailing /api)
  const imageBase = (base || "").replace(/\/api\/?$/, "");

  const normalizeImage = (maybe) => {
    if (!maybe) return null;
    // If array, pick first
    if (Array.isArray(maybe) && maybe.length) maybe = maybe[0];
    if (typeof maybe === 'string') {
      if (/^https?:\/\//i.test(maybe) || maybe.startsWith('data:') || maybe.startsWith('//')) return maybe;
      const pref = imageBase ? imageBase.replace(/\/$/, '') : '';
      return pref + (maybe.startsWith('/') ? maybe : '/' + maybe);
    }
    if (typeof maybe === 'object') {
      const candidate =
        maybe.url ||
        maybe.path ||
        maybe.name ||
        maybe.src ||
        maybe.location ||
        maybe.preview ||
        maybe?.data?.attributes?.url ||
        maybe?.attributes?.url ||
        maybe?.data?.url ||
        maybe?.formats?.thumbnail?.url ||
        maybe?.formats?.small?.url ||
        maybe?.formats?.medium?.url ||
        maybe?.formats?.large?.url ||
        maybe?.attributes?.formats?.thumbnail?.url ||
        null;
      if (!candidate) return null;
      if (/^https?:\/\//i.test(candidate) || candidate.startsWith('data:') || candidate.startsWith('//')) return candidate;
      const pref = imageBase ? imageBase.replace(/\/$/, '') : '';
      return pref + (candidate.startsWith('/') ? candidate : '/' + candidate);
    }
    return null;
  };

  const formatMoney = (v) => {
    if (v == null) return null;
    const num = typeof v === "number" ? v : Number(String(v).replace(/[^0-9.-]+/g, ""));
    if (Number.isFinite(num)) return num.toLocaleString();
    return String(v);
  };

  const formatRemaining = (item) => {
    const maybe = item?.remaining_time || item?.time_left;
    if (maybe) {
      if (typeof maybe === 'string') return maybe;
      if (typeof maybe === 'object') {
        if (typeof maybe.days !== 'undefined' || typeof maybe.hours !== 'undefined' || typeof maybe.minutes !== 'undefined') {
          const d = Number(maybe.days || 0);
          const h = Number(maybe.hours || 0);
          const m = Number(maybe.minutes || 0);
          return `${d}d:${h}h:${m}m`;
        }
        if (typeof maybe.total_seconds !== 'undefined') {
          const tot = Number(maybe.total_seconds || 0);
          const days = Math.floor(tot / 86400);
          const hours = Math.floor((tot % 86400) / 3600);
          const mins = Math.floor((tot % 3600) / 60);
          return `${days}d:${hours}h:${mins}m`;
        }
        try { return String(maybe); } catch (e) { return null; }
      }
    }
    if (item?.ends_at) {
      try {
        const ends = new Date(item.ends_at).getTime();
        const diff = Math.max(0, ends - Date.now());
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const mins = Math.floor((diff / (1000 * 60)) % 60);
        return `${days}d:${hours}h:${mins}m`;
      } catch (e) { return null; }
    }
    return null;
  };

  // When data changes, compute bid step, min required and bids list
  useEffect(() => {
    const auction = data?.auction || data?.page_data?.auction_info || data;
    if (!auction) return;
    const step = Number(
      auction?.bid_increment ?? auction?.min_increment ?? auction?.bid_increment_value ?? auction?.min_bid_increment ?? 0
    ) || 0;
    const current = Number(
      auction?.current_price ?? auction?.current_bid ?? auction?.price ?? auction?.starting_price ?? 0
    ) || 0;
    const minReq = current + (step || 0);
    setStepSize(step || 0);
    setMinRequired(minReq);
    setBidAmount((prev) => (prev == null || prev < minReq ? minReq : prev));
    // collect bids array from many possible shapes
    const collect = () => {
      const candidates = [
        auction?.bidding_history,
        auction?.bids,
        auction?.bids_history,
        auction?.bidding,
        auction?.bidding_history?.data,
        auction?.bids?.data,
        data?.bidding_history,
        data?.bids,
        data?.data?.bidding_history,
        data?.data?.bids,
        data?.auction?.bidding_history,
        data?.auction?.bids,
        data?.page_data?.auction_info?.bidding_history,
        data?.page_data?.auction_info?.bids,
      ];
      for (const c of candidates) {
        if (!c) continue;
        if (Array.isArray(c) && c.length) return c;
        // sometimes it's an object with `data` array
        if (typeof c === 'object' && Array.isArray(c.data) && c.data.length) return c.data;
      }
      return [];
    };
    const bids = collect();
  // Bid history removed: do not set bids list from fetched data
  // If you later want to show a compact recent-bid summary, populate it here.
  }, [data]);

  // Subscribe to realtime per-auction updates (new.bid) and apply them to UI
  useEffect(() => {
    try {
      const numeric = idRef.current;
      if (!numeric || !subscribeAuction) return undefined;
      const unsub = subscribeAuction(numeric, (payload) => {
        try {
          // mark that we received a realtime update just now
          try { recentRealtimeRef.current = Date.now(); } catch (e) {}

          // update current price if provided by the realtime payload
          const amount = payload?.bid_amount ?? payload?.amount ?? payload?.current_price ?? null;
          if (amount != null) {
            try {
              setData((prev) => {
                try {
                  if (!prev) return prev;
                  const copy = JSON.parse(JSON.stringify(prev));
                  const target = copy?.auction || copy?.data?.auction || copy?.page_data?.auction_info || copy;
                  if (target) target.current_price = amount;
                  return copy;
                } catch (e) { return prev; }
              });
            } catch (e) {}

            // update minRequired and suggested next bid amount
            const asNum = Number(amount) || 0;
            const nextMin = asNum + (stepSize || 0);
            setMinRequired(nextMin);
            setBidAmount((prev) => (prev == null || prev < nextMin ? nextMin : prev));
            // Add this realtime bid to the small recent history
            try { addRecentBid(payload); } catch (e) {}
          }
        } catch (err) {
          console.debug('realtime handler error', err);
        }
      });

      return () => { try { if (typeof unsub === 'function') unsub(); } catch (e) {} };
    } catch (e) {
      // ignore
    }
  }, [subscribeAuction, stepSize]);

  

  // Polling fallback: fetch auction details every few seconds when realtime is not delivering
  useEffect(() => {
    let stopped = false;
    const intervalMs = 3000;
    const tick = async () => {
      try {
        if (stopped) return;
        const lastRealtime = recentRealtimeRef.current || 0;
        // If we received a realtime update recently, skip this poll to avoid duplication
        if (Date.now() - lastRealtime < 5000) return;
        if (!idRef.current) return;
        // run polling as background refresh so UI doesn't show full-page loading
        await fetchById(idRef.current, { background: true });
      } catch (e) {
        // ignore polling errors
      }
    };
    const t = setInterval(tick, intervalMs);
    // initial delayed tick to avoid hammering immediately after mount
    const init = setTimeout(tick, 1200);
    return () => { stopped = true; clearInterval(t); clearTimeout(init); };
  }, []);

  // listen for authData changes in localStorage (login from another tab/page) and refetch
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== 'authData') return;
      try {
        const newAuth = JSON.parse(e.newValue || 'null');
        setAuthData(newAuth);
            if (newAuth && newAuth.token) {
              // refetch to get protected fields like bids (background to avoid UI jank)
              refetchAuction({ background: true });
            }
      } catch (err) {
        // ignore parse errors
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // refetchAuction by default runs as a background refresh to avoid showing the global loading UI
  const refetchAuction = async (opts = {}) => {
    if (!idRef.current) return;
    const { background = true } = opts || {};
    await fetchById(idRef.current, { background });
  };

  const logoutLocal = () => {
    try {
      localStorage.removeItem('authData');
    } catch (e) {
      // ignore
    }
    setAuthData(null);
  // refetch without auth to reflect public view (background)
  refetchAuction({ background: true });
  };

  const [showFullRaw, setShowFullRaw] = useState(false);

  const sanitizeInput = (raw) => {
    const n = Math.round(Number(String(raw).replace(/[^0-9.-]+/g, '')) || 0);
    if (!stepSize) return Math.max(n, minRequired);
    const diff = n - minRequired;
    const snapped = minRequired + Math.round(diff / stepSize) * stepSize;
    return Math.max(minRequired, snapped);
  };

  const placeBid = async () => {
    const numeric = idRef.current;
    // Ensure user accepted terms before attempting to place a bid
    if (!agreeTerms) return alert('Please agree to the terms and confirm you have inspected the item before bidding.');
    if (!numeric) return alert('Missing auction id');
    if (!authData || !authData.token) return alert('Please login first');
    const amount = sanitizeInput(bidAmount || 0);
    if (amount < minRequired) return alert(`Bid must be at least ${minRequired}`);
    setPlacingBid(true);
    try {
      // Try realtime submission first (socket.io/Echo) if available. If it succeeds we'll
      // treat it as success and avoid the HTTP POST fallback. If realtime isn't available
      // or fails, fall back to the HTTP endpoint below.
      if (typeof sendAuctionBid === 'function') {
        try {
          const realtimePayload = { bid_amount: amount };
          // include token for auth if present; server may validate it
          if (authData && authData.token) realtimePayload.token = authData.token;
          const res = await sendAuctionBid(numeric, realtimePayload);
          if (res && res.ok) {
            // Optimistically update UI without page refresh or alert.
            const ack = res.ack || {};
            const newCurrent = Number(ack?.data?.auction?.current_price ?? ack?.data?.current_price ?? ack?.current_price ?? amount) || amount;
            // Update visible current price inside the fetched data container
            try {
              setData((prev) => {
                try {
                  if (!prev) return prev;
                  const copy = JSON.parse(JSON.stringify(prev));
                  const target = copy?.auction || copy?.data?.auction || copy?.page_data?.auction_info || copy;
                  if (target) target.current_price = newCurrent;
                  return copy;
                } catch (e) { return prev; }
              });
            } catch (e) {}
            // Show temporary banner for the user's bid and add to recent small history
            try { showUserBid(amount); } catch (e) {}
            // NOTE: do NOT add an optimistic recent-bid here when realtime transport succeeded.
            // The server will deliver the bid via realtime event and that will populate the recent bids list.
            const nextMin = Number(newCurrent) + (stepSize || 0);
            setMinRequired(nextMin);
            setBidAmount(nextMin);
            try {
              const notifyKey = `auction_${numeric}_updated`;
              localStorage.setItem(notifyKey, String(Date.now()));
              localStorage.setItem('lastBidAt', String(Date.now()));
            } catch (e) {}
            // done — no alert, no full refetch
            return;
          }
        } catch (err) {
          console.debug('sendAuctionBid failed, falling back to HTTP:', err);
        }
      }
      // primary attempt using { bid_amount } to match backend contract
      let res = await fetch((base || '') + `/auctions/${numeric}/bid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authData.token}`,
        },
        body: JSON.stringify({ bid_amount: amount }),
      });

      let ct = res.headers.get('content-type') || '';
      let body = ct.includes('application/json') ? await res.json().catch(() => null) : await res.text().catch(() => null);

      // If response is not OK, try fallback payload keys
      if (!res.ok) {
        const rawText = (!body || (typeof body === 'object' && Object.keys(body).length === 0)) ? (await res.clone().text().catch(()=>'')).trim() : '';
        console.warn('Primary bid attempt status:', res.status, 'body:', body, 'rawText:', rawText);
        // If server returned 4xx/5xx, try a few common alternative payload keys
        const alternatives = [
          { bid_amount: amount },
          { price: amount },
          { value: amount },
          { bid: amount },
        ];
        let succeeded = false;
        for (const alt of alternatives) {
          try {
            const r2 = await fetch((base || '') + `/auctions/${numeric}/bid`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authData.token}`,
              },
              body: JSON.stringify(alt),
            });
            const ct2 = r2.headers.get('content-type') || '';
            const body2 = ct2.includes('application/json') ? await r2.json().catch(()=>null) : await r2.text().catch(()=>null);
            if (r2.ok) {
              res = r2; body = body2; succeeded = true; break;
            }
            console.warn('Fallback attempt', alt, 'status', r2.status, 'body', body2);
          } catch (inner) {
            console.warn('Fallback error for', alt, inner?.message || inner);
          }
        }
        if (!succeeded && !res.ok) {
          await refetchAuction({ background: true });
          const serverMessage = body && typeof body === 'object' ? (body.message || body.error || body.errors || JSON.stringify(body)) : String(body || rawText || `HTTP ${res.status}`);
          console.error('Bid error response:', { status: res.status, body, rawText });
          alert(`Bid failed: ${res.status}\n${serverMessage}`);
          return;
        }
      }

    // success: refetch auction details to update current price (background)
  await refetchAuction({ background: true });
      // notify other tabs/pages that this auction was updated (fallback for realtime-less clients)
      try {
        const notifyKey = `auction_${numeric}_updated`;
        localStorage.setItem(notifyKey, String(Date.now()));
        // also set a general lastBid key
        localStorage.setItem('lastBidAt', String(Date.now()));
      } catch (e) {
        // ignore storage errors
      }
      // attempt to compute new current price from response
      const newCurrent = Number(
        body?.data?.auction?.current_price ?? body?.data?.current_price ?? body?.current_price ?? amount
      ) || amount;
      const nextMin = Number(newCurrent) + (stepSize || 0);
      setMinRequired(nextMin);
      setBidAmount(nextMin);
      // Add the user's bid to the small recent history (best-effort)
      try {
        const bidIdFromBody = body?.data?.bid?.id ?? body?.data?.bid_id ?? body?.bid_id ?? body?.id ?? null;
  addRecentBid({ id: bidIdFromBody ?? `r-${Date.now()}`, amount, display_name: authData?.first_name || authData?.name || authData?.email || 'You', created_at: new Date().toISOString(), pending: true });
      } catch (e) {}
  try { showUserBid(amount); } catch (e) {}
  // no alert; handled via realtime UI update
    } catch (e) {
      console.error('Place bid exception', e);
      alert(e.message || 'Bid failed');
    } finally {
      setPlacingBid(false);
    }
  };

  

  // Don't unmount the whole UI when loading or when data is temporarily missing.
  // Keep the bid history and controls visible for a stable experience.
  if (error) return <div style={{ padding: 24, color: 'red' }}>Error: {String(error)}</div>;

  // Normalize auction object from many possible backend shapes so image and details rendering is robust
  const normalizeAuction = (raw) => {
    if (!raw) return null;
    // Base candidates
    const byAuction = raw?.auction || null;
    const byPage = raw?.page_data?.auction_info || null;
    const baseObj = byAuction || byPage || raw;

    // Merge page-level info into base (page_data.auction_info often holds preview fields)
    // If page_data is a JSON string, try to parse it so nested fields are accessible
    let parsedPage = byPage;
    try {
      if (!parsedPage && raw?.page_data && typeof raw.page_data === 'string') {
        parsedPage = JSON.parse(raw.page_data);
      }
    } catch (e) {
      // ignore parse errors
    }
    const merged = { ...(baseObj || {}), ...(parsedPage || {}) };

    // Collect images explicitly from `/auctions/{id}/full-details` structure when present.
    const imgs = [];
    // page_data.images.main_image and sub_images are common in full-details responses
    const pageImages = raw?.page_data?.images;
    if (pageImages) {
      if (pageImages.main_image) imgs.push(pageImages.main_image);
      if (Array.isArray(pageImages.sub_images)) {
        pageImages.sub_images.forEach((s) => {
          if (!s) return;
          // sub_images may be objects with `url` or `image` keys
          if (typeof s === 'string') imgs.push(s);
          else if (s.url) imgs.push(s.url);
          else if (s.image) imgs.push(s.image);
        });
      }
    }

    // Fallback to common fields in auction_info / merged object
    const cand = merged;
    if (cand) {
      if (cand.main_image) imgs.unshift(cand.main_image);
      if (cand.image) imgs.unshift(cand.image);
      if (cand.image_url) imgs.unshift(cand.image_url);
      if (Array.isArray(cand.images)) cand.images.forEach((x) => imgs.push(x));
      if (Array.isArray(cand.gallery)) cand.gallery.forEach((x) => imgs.push(x));
    }

    // Also accept arrays or attachments under page_data
    const attachments = raw?.page_data?.attachments || raw?.attachments || raw?.page_data?.media || raw?.media || null;
    if (Array.isArray(attachments)) attachments.forEach((a) => {
      if (!a) return;
      if (typeof a === 'string') imgs.push(a);
      else if (a.url) imgs.push(a.url);
      else if (a.path) imgs.push(a.path);
      else if (a.image) imgs.push(a.image);
    });

    // Normalize and dedupe image URLs
    const gallery = imgs.map((m) => normalizeImage(m)).filter(Boolean);
    const uniq = Array.from(new Set(gallery));

    // Determine a thumb candidate
    const thumb = normalizeImage((raw?.page_data?.images && raw.page_data.images.main_image) || merged.main_image || merged.image || merged.image_url || (uniq.length ? uniq[0] : null));

    // Build overview from page_data.additional_info.description when available
    const overview = raw?.page_data?.additional_info?.description || merged.overview || merged.short_description || merged.summary || merged.description || merged.caption || null;

    const title = (raw?.page_data?.auction_info && (raw.page_data.auction_info.title || raw.page_data.auction_info.lot_number)) || merged.title || merged.name || merged.label || merged.lot_number || merged.slug || merged.id;

    return { raw: raw, merged, images: uniq, thumb, title, overview };
  };

  const auction = normalizeAuction(data);
  const thumb = auction?.thumb || null;
  const gallery = auction?.images || [];
  const currentPrice = auction?.merged?.current_price || auction?.merged?.current_bid || auction?.merged?.price || auction?.merged?.starting_price || null;
  const minIncrement = auction?.merged?.min_increment ?? auction?.merged?.bid_increment ?? auction?.merged?.min_increment_value ?? auction?.merged?.min_bid_increment ?? null;

  return (
    <>
      <style>{`
        .bid-row { transition: transform 240ms ease, background-color 900ms ease, opacity 240ms ease; }
        .bid-row.new { transform: translateY(-8px); background: linear-gradient(90deg, rgba(232,247,255,0.9), rgba(255,255,255,0.6)); box-shadow: 0 8px 18px rgba(0,0,0,0.06); }
        .bid-row .who { transition: color 240ms ease; }
      `}</style>
    <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', padding: 12 }}>
      {/* Login banner */}
      <div style={{ position: 'fixed', right: 18, top: 12, zIndex: 60 }}>
        {authData ? (
          <div style={{ background: '#eef9ff', padding: 8, borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', minWidth: 220 }}>
            <div style={{ fontSize: 12, color: '#333', fontWeight: 700 }}>Logged in as</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 13, color: '#111' }}>{authData?.first_name || authData?.name || authData?.email}</div>
              <div title={realtimeConnected ? 'Realtime connected' : 'Realtime disconnected'} style={{ width: 10, height: 10, borderRadius: 10, background: realtimeConnected ? '#2ecc71' : '#e74c3c' }} />
            </div>
            <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
              <button onClick={logoutLocal} style={{ padding: '6px 8px', fontSize: 12 }}>Logout</button>
              <a href="/en/register-test" style={{ padding: '6px 8px', fontSize: 12, background: '#fff', borderRadius: 6, textDecoration: 'none', color: '#0b74ff' }}>Manage</a>
            </div>
          </div>
        ) : (
          <div style={{ background: '#fff8e6', padding: 8, borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', minWidth: 220 }}>
            <div style={{ fontSize: 12, color: '#333', fontWeight: 700 }}>Not logged in</div>
            <div style={{ marginTop: 6 }}>
              <a href="/en/register-test" style={{ padding: '6px 8px', fontSize: 12, background: '#0b74ff', color: '#fff', borderRadius: 6, textDecoration: 'none' }}>Login / Register</a>
            </div>
          </div>
        )}
      </div>
      <div style={{ flex: '1 1 0' }}>
        {userBidAmount ? (
          <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#ffe6e6', color: '#b30000', border: '1px solid #ffb2b2', textAlign: 'center', fontWeight: 600 }}>
            You've bid {userBidAmount ? formatPrice(userBidAmount, data) : ''}. You can place a higher bid anytime.
          </div>
        ) : null}
        <div style={{ borderRadius: 12, overflow: 'hidden', background: '#f6f6f6' }}>
          {thumb || (gallery && gallery.length) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <div style={{ width: '100%', height: 420, position: 'relative', background: '#f2f2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* determine current selected image (thumb priority, then selectedImage, then gallery[0]) */}
                {(() => {
                  const galleryImgs = (gallery || []).map(normalizeImage).filter(Boolean);
                  const current = normalizeImage(selectedImage) || normalizeImage(thumb) || galleryImgs[0] || null;
                  return current ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={current} alt={auction?.title || `auction-${auction?.id}`} style={{ width: '100%', height: 420, objectFit: 'cover' }} />
                  ) : null;
                })()}
              </div>
            ) : (
            <div style={{ width: '100%', minHeight: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#888', padding: 16 }}>
              <div>No image</div>
              <div style={{ marginTop: 12, width: '100%', maxWidth: 560 }}>
                      <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>Debug: candidate image fields</div>
                      <pre style={{ background: '#fafafa', padding: 8, borderRadius: 6, maxHeight: 160, overflow: 'auto', fontSize: 12 }}>
                        {JSON.stringify({
                          dataSnippet: data ? (Array.isArray(data) ? data.slice(0,3) : (typeof data === 'object' ? { id: data.id || data.auction?.id, keys: Object.keys(data).slice(0,8) } : String(data))) : null,
                          page_data_snippet: auction?.raw?.page_data ? (typeof auction.raw.page_data === 'object' ? Object.keys(auction.raw.page_data).slice(0,12) : String(auction.raw.page_data).slice(0,200)) : null,
                          lastRawResponseKeys: lastRawResponse ? (typeof lastRawResponse === 'object' ? Object.keys(lastRawResponse).slice(0,12) : String(lastRawResponse).slice(0,200)) : null,
                          resolvedMergedKeys: auction?.merged ? Object.keys(auction.merged).slice(0,12) : null,
                          candidate_images: gallery.slice(0,6),
                          thumb: thumb,
                        }, null, 2)}
                      </pre>

                      <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                        <button onClick={() => setShowFullRaw((s) => !s)} style={{ padding: '6px 10px', fontSize: 13, borderRadius: 6 }}>
                          {showFullRaw ? 'Hide full /auctions/{id}/full-details JSON' : 'Show full /auctions/{id}/full-details JSON'}
                        </button>
                        <button onClick={() => fetchById(idRef.current)} style={{ padding: '6px 10px', fontSize: 13, borderRadius: 6 }}>Refetch full-details</button>
                      </div>
                      {showFullRaw ? (
                        <div style={{ marginTop: 8 }}>
                          <pre style={{ background: '#fff', padding: 12, borderRadius: 6, maxHeight: 520, overflow: 'auto', fontSize: 12 }}>
                            {(() => {
                              try {
                                if (!lastRawResponse) return 'No full-details response available yet.';
                                if (typeof lastRawResponse === 'string') {
                                  try { return JSON.stringify(JSON.parse(lastRawResponse), null, 2); } catch (e) { return String(lastRawResponse); }
                                }
                                return JSON.stringify(lastRawResponse, null, 2);
                              } catch (e) { return String(e); }
                            })()}
                          </pre>
                        </div>
                      ) : null}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {gallery && gallery.length ? (
            gallery.map((g, i) => {
              const src = normalizeImage(g);
              if (!src) return null;
              // eslint-disable-next-line @next/next/no-img-element
              return (
                <button key={i} onClick={() => setSelectedImage(src)} style={{ border: 'none', padding: 0, background: 'transparent' }}>
                  <img src={src} alt={String(i)} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />
                </button>
              );
            })
          ) : null}
        </div>
        {/* Optional compact details panel: render several common fields from auction */}
        <div style={{ marginTop: 18, padding: 12, borderTop: '1px solid #eee' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Overview</div>
          <div style={{ color: '#666', fontSize: 13 }}>
            {auction?.overview || auction?.merged?.short_description || auction?.merged?.summary || auction?.merged?.description || '—'}
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>All Details</div>
            <div style={{ background: '#fff', borderRadius: 8, padding: 12, color: '#444' }}>
              {(() => {
                // Prefer structured specifications provided under page_data.specifications
                const specs = auction?.raw?.page_data?.specifications;
                if (Array.isArray(specs) && specs.length) {
                  return specs.map((s, i) => {
                    const label = (s?.field_name?.en || s?.field_name || s?.name || `Field ${i}`);
                    const value = (s?.field_value?.en ?? s?.field_value ?? s?.value ?? '') || '';
                    return (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: i === specs.length - 1 ? 'none' : '1px solid #f3f3f3' }}>
                        <div style={{ color: '#666' }}>{label}</div>
                        <div style={{ color: '#222', fontWeight: 600 }}>{value}</div>
                      </div>
                    );
                  });
                }

                // Fallback: try common flattened fields on merged object
                const rows = [];
                const tryField = (label, keys) => {
                  for (const key of keys) {
                    const v = auction?.merged?.[key] ?? auction?.merged?.page_data?.[key] ?? auction?.merged?.[key];
                    if (v != null && String(v).trim() !== '') {
                      rows.push([label, String(v)]);
                      return;
                    }
                  }
                };
                tryField('Make', ['make', 'car_make', 'manufacturer']);
                tryField('Model', ['model', 'car_model', 'trim']);
                tryField('Model Year', ['model_year', 'year', 'manufacture_year']);
                tryField('Kilometers', ['kilometers', 'km', 'mileage', 'meter_reading']);
                tryField('Regional Specs', ['regional_specs', 'specs_region']);
                tryField('Horse Power', ['horse_power', 'hp', 'horsepower']);
                tryField('No. Of Cylinder', ['cylinder', 'cylinders', 'no_of_cylinders']);
                tryField('Mechanical Condition', ['mechanical_condition', 'mechanics_condition']);
                tryField('Body Condition', ['body_condition', 'body_status']);
                if (!rows.length) return <div style={{ fontStyle: 'italic' }}>No additional details</div>;
                return rows.map((r, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: i === rows.length - 1 ? 'none' : '1px solid #f3f3f3' }}>
                    <div style={{ color: '#666' }}>{r[0]}</div>
                    <div style={{ color: '#222', fontWeight: 600 }}>{r[1]}</div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      </div>

      <aside style={{ width: 360, background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>{auction?.title || `#${auction?.id}`}</div>
        <div style={{ marginTop: 10, color: '#c33' }}>⏳ {formatRemaining(auction) || '—'}</div>

          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 13, color: '#666' }}>Current Price</div>
            <div style={{ color: '#0b74ff', fontWeight: 700, fontSize: 18 }}>{currentPrice ? formatPrice(currentPrice, auction?.merged) : '-'}</div>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#666' }}>Min Increment</div>
            <div style={{ fontWeight: 700 }}>{minIncrement ? formatPrice(minIncrement, auction?.merged) : '-'}</div>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={{ display: 'block', fontSize: 13, color: '#666' }}>Bidding Amount</label>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              onClick={() => setBidAmount((v) => sanitizeInput((v || minRequired) - (stepSize || 0)))}
              disabled={placingBid}
              style={{ width: 36, height: 36 }}
            >
              —
            </button>
            <input
              type="text"
              value={bidAmount ? formatMoney(bidAmount) : ''}
              onChange={(e) => setBidAmount(sanitizeInput(e.target.value))}
              style={{ flex: 1, padding: 8 }}
            />
            <button
              onClick={() => setBidAmount((v) => sanitizeInput((v || minRequired) + (stepSize || 0)))}
              disabled={placingBid}
              style={{ width: 36, height: 36 }}
            >
              +
            </button>
          </div>
          <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
            Min required: {minRequired ? formatPrice(minRequired, auction?.merged) : '—'}
            {stepSize ? ` · Step: ${formatPrice(stepSize, auction?.merged)}` : ''}
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(!!e.target.checked)} />
            <span style={{ color: '#666' }}>I agree to terms and conditions &amp; I have inspected the item</span>
          </label>
          <div style={{ marginTop: 12 }}>
            <button onClick={() => { if (!placingBid) placeBid(); }} disabled={placingBid} style={{ width: '100%', background: placingBid ? '#6ea4ff' : '#0b74ff', color: '#fff', padding: '10px 12px', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>{placingBid ? 'Placing…' : 'Bid Now'}</span>
              <span aria-hidden style={{ fontSize: 16 }}>🔨</span>
            </button>
          </div>
        </div>

        <div style={{ marginTop: 18, fontSize: 13, color: '#666' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Recent bids</div>
          {recentBids && recentBids.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentBids.map((b) => (
                <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 13, color: '#333' }}>{b.display_name || '—'}</div>
                  <div style={{ fontWeight: 700, color: '#0b74ff' }}>{b.amount ? formatPrice(b.amount, auction?.merged) : '-'}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontStyle: 'italic' }}>No recent bids</div>
          )}
          <div style={{ marginTop: 8 }}>
            <button onClick={refetchAuction} style={{ padding: '6px 10px', fontSize: 13, borderRadius: 6, cursor: 'pointer' }}>Refresh</button>
          </div>
        </div>
      </aside>
    </div>
    </>
  );
}
