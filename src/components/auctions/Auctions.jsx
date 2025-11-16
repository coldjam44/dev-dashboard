"use client";

import { useContext, useEffect, useState, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";
import classes from "./Auctions.module.css";

import AuctionCard from "./AuctionCard";
import LoadingSpinner from "../general/LoadingSpinner";
import Pagination from "./components/Pagination";
import AuthContext from "@/store/auth";
import RealtimeContext from "@/context/RealtimeContext";
import logger from "@/utils/logger";

function Auctions() {
  const locale = useLocale();
  const t = useTranslations("Auctions");
  const { authData, logout } = useContext(AuthContext);
  const [auctions, setAuctions] = useState([]);
  const [nowTick, setNowTick] = useState(Date.now());
  const [auctionTimers, setAuctionTimers] = useState(new Map()); // auctionId -> remaining seconds
  const auctionTimersRef = useRef(auctionTimers);
  const printedTimerChecksRef = useRef(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [countries, setCountries] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Flag to prevent double initial load
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);

  // fetchAuctions is exposed so child cards can trigger a refresh after updates
  const fetchAuctions = async (page = 1, limit = itemsPerPage) => {
    setLoading(true);
    setError(null);
    
    // Determine if we need to fetch all data for client-side filtering/pagination
    const hasFilters = selectedCountry !== null;
    const actualLimit = hasFilters ? 1000 : limit; // Fetch more data when filtering
    const actualPage = hasFilters ? 1 : page; // Always fetch page 1 when filtering
    
    try {
      const params = {
        page: actualPage,
        limit: actualLimit
      };
      if (selectedCountry) params.country_id = selectedCountry;
      if (selectedStatus !== 'all') params.status = selectedStatus;

      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/auctions`, {
        params,
        headers: {
          Authorization: `Bearer ${authData.token}`,
        },
      });

      // Log backend shape for debugging
      // eslint-disable-next-line no-console
      logger.debug("/api/auctions response:", response.status, response.data);
      // Also expose raw body for quick debugging in the browser console
      try {
        // pretty-print and attach to window for inspection
        // eslint-disable-next-line no-console
        logger.log("/api/auctions response (body):", JSON.stringify(response.data, null, 2));
        // Attach for quick interactive inspection
        if (typeof window !== 'undefined') window.__auctions_api_response = response.data;

        // Also log a compact type-summary so you can see which timing fields exist and their types
        if (Array.isArray(response.data.auctions)) {
          const typesSummary = response.data.auctions.map((a) => ({
            auction_id: a.auction_id ?? a.id ?? null,
            timing_type: typeof a.timing,
            remaining_time_type: typeof (a.timing?.remaining_time ?? a.remaining_time ?? null),
            remaining_time_value: a.timing?.remaining_time ?? a.remaining_time ?? null,
            total_seconds_type: typeof (a.timing?.remaining_time?.total_seconds ?? a.remaining_time?.total_seconds ?? null),
          }));
          // eslint-disable-next-line no-console
          logger.log('/api/auctions response (types):', typesSummary);
          if (typeof window !== 'undefined') window.__auctions_api_response_types = typesSummary;
        }
      } catch (e) {
        // ignore logging failures
      }

      // Support multiple possible response shapes from backend:
      // 1. { success: true, auctions: [...], total: number }
      // 2. { data: { auctions: [...], total: number } }
      // 3. [...array...] (direct array)
      const data = response.data;
      let allAuctions = [];
      let totalCount = 0;

      if (Array.isArray(data)) {
        allAuctions = enrichList(data);
        totalCount = data.length;
      } else if (data?.auctions && Array.isArray(data.auctions)) {
        allAuctions = enrichList(data.auctions);
        totalCount = data.total || data.total_count || allAuctions.length;
      } else if (data?.data?.auctions && Array.isArray(data.data.auctions)) {
        allAuctions = enrichList(data.data.auctions);
        totalCount = data.data.total || data.data.total_count || allAuctions.length;
      } else if (data?.data && Array.isArray(data.data)) {
        allAuctions = enrichList(data.data);
        totalCount = data.total || data.total_count || allAuctions.length;
      } else if (data?.items && Array.isArray(data.items)) {
        allAuctions = enrichList(data.items);
        totalCount = data.total || data.total_count || allAuctions.length;
      } else {
        // Fallback: if there's a success flag but no auctions array, log and return null
        if (data?.success === false) {
          setError(data.message || "Failed to fetch auctions");
          return null;
        }

        // Unknown shape: log and attempt to set nothing
        logger.warn("Unexpected /api/auctions response shape", data);
        setError("Failed to load auctions (unexpected response)");
        return null;
      }

      // Apply client-side filtering and pagination
      const filteredAuctions = allAuctions.filter((a) => {
        // country filter: support multiple auction shapes
        if (!selectedCountry) return true;

        const target = String(selectedCountry);

        // possible places for country id in auction object
        const auctionCountryId = a.country_id ?? a.location?.country_id ?? a.location?.country?.id ?? a.country?.id ?? a.country_id;
        if (auctionCountryId && String(auctionCountryId) === target) return true;

        // possible place for country name
        const auctionCountryName = a.location?.country ?? a.country?.name ?? a.country;
        const selectedCountryObj = countries.find((c) => String(c.id) === String(selectedCountry));
        // build possible country name variants from selected country (localized and generic)
        const countryVariants = [];
        if (selectedCountryObj) {
          if (selectedCountryObj.displayName) countryVariants.push(selectedCountryObj.displayName);
          if (selectedCountryObj.name) countryVariants.push(selectedCountryObj.name);
          if (selectedCountryObj.country) countryVariants.push(selectedCountryObj.country);
          if (selectedCountryObj.title) countryVariants.push(selectedCountryObj.title);
          if (selectedCountryObj["name_en"]) countryVariants.push(selectedCountryObj["name_en"]);
          if (selectedCountryObj["name_ar"]) countryVariants.push(selectedCountryObj["name_ar"]);
        }

        const auctionName = String(auctionCountryName || "").toLowerCase();
        for (const v of countryVariants) {
          if (!v) continue;
          const vn = String(v).toLowerCase();
          if (auctionName === vn || auctionName.includes(vn) || vn.includes(auctionName)) return true;
        }

        return false;
      });

      // Apply client-side pagination to filtered results
      const startIndex = hasFilters ? (page - 1) * itemsPerPage : 0;
      const endIndex = startIndex + itemsPerPage;
      const paginatedAuctions = hasFilters ? filteredAuctions.slice(startIndex, endIndex) : allAuctions;

      setAuctions(paginatedAuctions);
      setTotalItems(hasFilters ? filteredAuctions.length : totalCount);

      console.log('🔄 [Auctions] Updated auctions:', paginatedAuctions.length, 'auctions');
      console.log('🔄 [Auctions] Sample auction data:', paginatedAuctions.slice(0, 2).map(a => ({
        id: a.auction_id,
        title: a.title,
        current_price: a.current_price,
        bids_count: a.bids_count,
        total_bids: a.total_bids
      })));

      // Seed auctionTimers from server snapshot so listing shows timers immediately
      try {
        setAuctionTimers(prev => {
          const newMap = new Map(prev);
          const listToSeed = paginatedAuctions || allAuctions || [];
          listToSeed.forEach((it) => {
            try {
              const auctionId = it.auction_id ?? it.id ?? null;
              if (!auctionId) return;
              const key = String(auctionId);
              // Skip if already have realtime timer for this auction
              if (newMap.has(key)) return;

              // Prefer server-provided remaining snapshot
              let remainingSeconds = null;
              if (typeof it.__initial_total_seconds === 'number') {
                const elapsed = it.__fetched_at ? Math.floor((Date.now() - Number(it.__fetched_at)) / 1000) : 0;
                remainingSeconds = Math.max(0, Math.floor(Number(it.__initial_total_seconds) - elapsed));
              } else {
                // Try end_time / ends_at / end_timestamp
                const endsAt = it.auction_info?.end_time ?? it.end_time ?? it.ends_at ?? it.end_timestamp ?? null;
                const parsed = Number(endsAt);
                if (!Number.isNaN(parsed)) {
                  const ms = parsed > 1e12 ? parsed : parsed * 1000;
                  remainingSeconds = Math.max(0, Math.floor((ms - Date.now()) / 1000));
                } else if (typeof endsAt === 'string') {
                  const dt = Date.parse(String(endsAt));
                  if (!Number.isNaN(dt)) remainingSeconds = Math.max(0, Math.floor((dt - Date.now()) / 1000));
                }
              }

              if (remainingSeconds !== null && remainingSeconds > 0) {
                // store end_time so listing can compute live remaining using nowTick
                const endTimeMs = Date.now() + Number(remainingSeconds) * 1000;
                newMap.set(key, { end_time: endTimeMs });
              }
            } catch (e) {
              // ignore per-auction seed errors
            }
          });
          return newMap;
        });
        // trigger render tick
        setNowTick(Date.now());

        // schedule one-time timer-presence checks so we can detect missing Pusher timers
        try {
          const listToCheck = paginatedAuctions || allAuctions || [];
          listToCheck.forEach((it) => {
            try {
              const auctionId = it.auction_id ?? it.id ?? null;
              if (!auctionId) return;
              const key = String(auctionId);
              // only schedule once per auction
              if (printedTimerChecksRef.current.has(key)) return;
              printedTimerChecksRef.current.add(key);

              // check after short delay whether auctionTimers has entry
              setTimeout(() => {
                try {
                  const has = auctionTimersRef.current && typeof auctionTimersRef.current.has === 'function' && auctionTimersRef.current.has(key);
                  if (has) {
                    console.info('[TIMERCHECK] Pusher timer present for auction', key);
                  } else {
                    console.info('[TIMERCHECK] No Pusher timer for auction', key);
                  }
                } catch (e) {
                  // ignore
                }
              }, 3000);
            } catch (e) { }
          });
        } catch (e) { }
      } catch (e) {
        // ignore
      }

      // helper: enrich auction list with timing snapshot fields so cards can render countdowns
      function enrichList(list) {
        try {
          return (list || []).map((it) => {
            const maybe = it?.remaining_time || it?.time_left || it?.page_data?.auction_info?.remaining_time || it?.page_data?.remaining_time || it?.timing?.remaining_time || null;
            let total_seconds = null;
            if (maybe && typeof maybe === 'object') {
              if (typeof maybe.total_seconds !== 'undefined') total_seconds = Number(maybe.total_seconds || 0);
              else {
                const d = Number(maybe.days || 0);
                const h = Number(maybe.hours || 0);
                const m = Number(maybe.minutes || 0);
                const s = Number(maybe.seconds || 0);
                total_seconds = d * 86400 + h * 3600 + m * 60 + s;
              }
            } else if (typeof maybe === 'number') {
              total_seconds = Math.floor(maybe || 0);
            }

            if (total_seconds && total_seconds > 0) {
              return { ...it, __fetched_at: Date.now(), __initial_total_seconds: Number(total_seconds || 0) };
            }
            return { ...it };
          });
        } catch (e) {
          return list;
        }
      }

      // Success! Return to avoid fallback error
      return;
    } catch (error) {
      logger.error("Error fetching auctions:", error);
      if (error.response?.status === 401) {
        logout();
      } else {
        setError("Failed to load auctions");
      }
    } finally {
      setLoading(false);
      if (!initialDataLoaded) setInitialDataLoaded(true);
    }
  };

  // Try to obtain realtime snapshot like register-test page does (minimal HTTP fallback)
  const { subscribeChannel, pusher } = useContext(RealtimeContext);

  useEffect(() => {
    if (!authData.token) return undefined;
    let unsubFns = [];
    let didReceiveRealtimeSnapshot = false;

    // DISABLED: Realtime snapshot interferes with pagination
    // const handleSnapshot = (payload) => {
    //   try {
    //     if (!payload) return;
    //     const list = Array.isArray(payload) ? payload : (payload.data || payload.auctions || []);
    //     if (!Array.isArray(list) || list.length === 0) return;
    //     const enriched = list.map((it) => {
    //       const maybe = it?.remaining_time || it?.time_left || it?.page_data?.auction_info?.remaining_time || it?.timing?.remaining_time || null;
    //       let total_seconds = null;
    //       if (maybe && typeof maybe === 'object') {
    //         if (typeof maybe.total_seconds !== 'undefined') total_seconds = Number(maybe.total_seconds || 0);
    //         else {
    //           const d = Number(maybe.days || 0);
    //           const h = Number(maybe.hours || 0);
    //           const m = Number(maybe.minutes || 0);
    //           const s = Number(maybe.seconds || 0);
    //           total_seconds = d * 86400 + h * 3600 + m * 60 + s;
    //         }
    //       } else if (typeof maybe === 'number') {
    //         total_seconds = Math.floor(maybe || 0);
    //       }
    //       return { ...it, __fetched_at: Date.now(), __initial_total_seconds: Number(total_seconds || 0) };
    //     });
    //     setAuctions(enriched);
    //     setInitialDataLoaded(true);
    //     didReceiveRealtimeSnapshot = true;
    //   } catch (e) {
    //     // ignore
    //   }
    // };

    // try {
    //   const events = ['auctions.snapshot', 'auctions.snapshot.response', 'auctions.update', 'auction.created', 'auction.updated', 'auction.deleted'];
    //   events.forEach((ev) => {
    //     try {
    //       const unsub = subscribeChannel && subscribeChannel('auctions', ev, handleSnapshot);
    //       if (typeof unsub === 'function') unsubFns.push(unsub);
    //     } catch (e) {
    //       /* ignore per-event subscribe errors */
    //     }
    //   });
    // } catch (e) {
    //   // ignore
    // }

    // // If no realtime snapshot arrives quickly, fall back to HTTP
    // const fallbackTimer = setTimeout(() => {
    //   if (!didReceiveRealtimeSnapshot) {
    //     fetchAuctions();
    //     setInitialDataLoaded(true);
    //   }
    // }, 2000);

    // Always use HTTP for auctions list to maintain pagination
    fetchAuctions();
    setInitialDataLoaded(true);

    return () => {
      try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {}
      // try { clearTimeout(fallbackTimer); } catch (e) {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authData.token, subscribeChannel]);

  // Separate effect for auction extension subscriptions
  useEffect(() => {
    if (!authData.token || !subscribeChannel || auctions.length === 0) return;

    let unsubFns = [];

    const handleAuctionExtension = (payload) => {
      try {
        console.log('🔄 [Auctions] Auction extension event received:', payload);
        console.log('🔄 [Auctions] Full payload details:', JSON.stringify(payload, null, 2));

        if (!payload?.auction_id && !payload?.id) {
          console.warn('⚠️ [Auctions] Extension event missing auction_id:', payload);
          return;
        }

        const auctionId = payload.auction_id || payload.id;
        const newEndTime = payload.new_end_time || payload.end_time || payload.ends_at;

        console.log('🔄 [Auctions] Processing extension for auction', auctionId, 'new end time:', newEndTime);

        if (!newEndTime) {
          console.warn('⚠️ [Auctions] Extension event missing new_end_time:', payload);
          return;
        }

        logger.log("Auction extension received for auction", auctionId, "new end time:", newEndTime);

        // Check if this auction is in our current list
        const auctionExists = auctions.some(a => String(a.auction_id || a.id) === String(auctionId));
        console.log('🔄 [Auctions] Auction', auctionId, 'exists in current list:', auctionExists);

        if (!auctionExists) {
          console.log('🔄 [Auctions] Auction', auctionId, 'not in current auctions list, skipping update');
          return;
        }

        // Update the specific auction in the list
        setAuctions(prevAuctions => {
          return prevAuctions.map(auction => {
            const currentId = auction.auction_id || auction.id;
            if (String(currentId) === String(auctionId)) {
              console.log('🔄 [Auctions] Updating auction', auctionId, 'in auctions list');

              // Update the auction with new end time
              const updatedAuction = { ...auction };

              // Update end_time in various possible locations
              if (updatedAuction.auction_info) {
                updatedAuction.auction_info.end_time = newEndTime;
              }
              updatedAuction.end_time = newEndTime;
              updatedAuction.ends_at = newEndTime;
              updatedAuction.end_timestamp = newEndTime;

              // Clear cached timing data to force recalculation
              delete updatedAuction.__fetched_at;
              delete updatedAuction.__initial_total_seconds;

              console.log('🔄 [Auctions] Updated auction object:', {
                auctionId,
                oldEndTime: auction.end_time,
                newEndTime,
                updatedAuctionEndTime: updatedAuction.end_time
              });

              logger.log("Updated auction", auctionId, "with new end time:", newEndTime);
              return updatedAuction;
            }
            return auction;
          });
        });

        // Update auctionTimers map so listing shows new timer immediately
        const key = String(auctionId);
        setAuctionTimers(prev => {
          const nm = new Map(prev);
          const parsed = Number(newEndTime);
          const ms = !Number.isNaN(parsed) ? (parsed > 1e12 ? parsed : parsed * 1000) : Date.parse(String(newEndTime));
          if (!Number.isNaN(ms)) {
            nm.set(key, { end_time: ms });
            console.log('🔄 [Auctions] Updated auctionTimers for auction', auctionId, 'with end_time:', ms);
          } else {
            console.warn('⚠️ [Auctions] Could not parse new_end_time:', newEndTime);
          }
          return nm;
        });

        // Dispatch local DOM event so other components (like AuctionCard) can react immediately
        try {
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            const evt = new CustomEvent('auction.extended.local', {
              detail: {
                auction_id: Number(auctionId),
                end_time: newEndTime,
                new_end_time: newEndTime,
                extended_minutes: payload?.extended_minutes || null
              }
            });
            window.dispatchEvent(evt);
            console.log('🔔 [Auctions] Dispatched local auction.extended.local event', { auctionId, newEndTime });
          }
        } catch (e) {
          // ignore
        }

        setNowTick(Date.now());
        console.log('✅ [Auctions] Auction extension processing complete for auction', auctionId);
      } catch (e) {
        console.error("❌ [Auctions] Error handling auction extension:", e);
        logger.error("Error handling auction extension:", e);
      }
    };

    // Subscribe to extension events for all auctions in the list
    auctions.forEach(auction => {
      const auctionId = auction.auction_id || auction.id;
      if (auctionId) {
        try {
          const unsub = subscribeChannel(`auction.${auctionId}`, 'auction.extended', handleAuctionExtension);
          if (typeof unsub === 'function') unsubFns.push(unsub);
        } catch (e) {
          /* ignore per-auction subscribe errors */
        }
      }
    });

    return () => {
      try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {}
    };
  }, [authData.token, subscribeChannel, auctions]);

  // Listen for local auction extension events (dispatched by detail page after extension)
  useEffect(() => {
    const onLocalExtension = (e) => {
      try {
        const payload = e?.detail || {};
        if (!payload?.auction_id) return;
        const auctionId = payload.auction_id;
        const newEndTime = payload.end_time || payload.new_end_time || null;
        if (!newEndTime) return;

        // Update auctions list if present
        setAuctions(prev => {
          return prev.map(a => {
            const id = a.auction_id || a.id;
            if (String(id) === String(auctionId)) {
              const updated = { ...a };
              if (updated.auction_info) updated.auction_info.end_time = newEndTime;
              updated.end_time = newEndTime;
              updated.ends_at = newEndTime;
              updated.end_timestamp = newEndTime;
              delete updated.__fetched_at;
              delete updated.__initial_total_seconds;
              return updated;
            }
            return a;
          });
        });

        // Update auctionTimers map so listing shows new timer immediately
        const key = String(auctionId);
        setAuctionTimers(prev => {
          const nm = new Map(prev);
          const parsed = Number(newEndTime);
          const ms = !Number.isNaN(parsed) ? (parsed > 1e12 ? parsed : parsed * 1000) : Date.parse(String(newEndTime));
          if (!Number.isNaN(ms)) nm.set(key, { end_time: ms });
          return nm;
        });

        setNowTick(Date.now());
      } catch (err) {
        // ignore
      }
    };

    try {
      window.addEventListener('auction.extended.local', onLocalExtension);
    } catch (e) {}

    return () => {
      try { window.removeEventListener('auction.extended.local', onLocalExtension); } catch (e) {}
    };
  }, []);

  // Subscribe to bid events for all auctions to maintain synchronized prices and bid counts
  useEffect(() => {
    if (!authData.token || !auctions.length) return;

    const unsubFns = [];

    const handleBidUpdate = (payload) => {
      logger.log('📡 [Auctions] Bid update received:', {
        event: payload.event,
        auctionId: payload.auction_id,
        bidAmount: payload.bid_amount,
        currentPrice: payload.current_price,
        bidsCount: payload.bids_count,
        bidder: payload.bidder,
        timestamp: new Date().toISOString()
      });

      if (payload.auction_id && (payload.bid_amount || payload.current_price || payload.bids_count !== undefined)) {
        // Update the specific auction in the list
        setAuctions(prevAuctions => {
          return prevAuctions.map(auction => {
            const currentId = auction.auction_id || auction.id;
            if (String(currentId) === String(payload.auction_id)) {
              const updatedAuction = { ...auction };

              // Update current price if provided
              if (payload.current_price !== undefined) {
                updatedAuction.current_price = payload.current_price;
                updatedAuction.current_highest_bid = payload.current_price;
                // Update auction_info if it exists
                if (updatedAuction.auction_info) {
                  updatedAuction.auction_info.current_price = payload.current_price;
                }
              } else if (payload.bid_amount !== undefined) {
                // Fallback to bid_amount if current_price not provided
                updatedAuction.current_price = payload.bid_amount;
                updatedAuction.current_highest_bid = payload.bid_amount;
                if (updatedAuction.auction_info) {
                  updatedAuction.auction_info.current_price = payload.bid_amount;
                }
              }

              // Update bids count if provided
              if (payload.bids_count !== undefined) {
                updatedAuction.total_bids = payload.bids_count;
                updatedAuction.bids_count = payload.bids_count;
                // Update auction_info if it exists
                if (updatedAuction.auction_info) {
                  updatedAuction.auction_info.bids_count = payload.bids_count;
                  updatedAuction.auction_info.total_bids = payload.bids_count;
                }
              }

              logger.log('✅ [Auctions] Updated auction in list:', {
                auctionId: payload.auction_id,
                newPrice: updatedAuction.current_price,
                newBidsCount: updatedAuction.total_bids,
                timestamp: new Date().toISOString()
              });

              return updatedAuction;
            }
            return auction;
          });
        });
      } else {
        logger.warn('⚠️ [Auctions] Invalid bid update payload:', {
          payload,
          timestamp: new Date().toISOString()
        });
      }
    };

    // Subscribe to bid events for all auctions
    auctions.forEach(auction => {
      const auctionId = auction.auction_id || auction.id;
      if (auctionId) {
        try {
          const unsub = subscribeChannel(`auction.${auctionId}`, 'new.bid', handleBidUpdate);
          if (typeof unsub === 'function') unsubFns.push(unsub);
        } catch (e) {
          /* ignore per-auction subscribe errors */
        }
      }
    });

    return () => {
      try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {}
    };
  }, [authData.token, auctions, subscribeChannel]);

  // Subscribe to auction ended events for all auctions
  useEffect(() => {
    if (!authData.token || !auctions.length) return;

    const unsubFns = [];

    const handleAuctionEnded = (payload) => {
      logger.log('📡 [Auctions] Auction ended received:', {
        event: payload.event,
        auctionId: payload.auction_id,
        winner: payload.winner,
        highestBid: payload.highest_bid,
        timestamp: new Date().toISOString()
      });

      if (payload.auction_id) {
        // Update the specific auction in the list
        setAuctions(prevAuctions => {
          return prevAuctions.map(auction => {
            const currentId = auction.auction_id || auction.id;
            if (String(currentId) === String(payload.auction_id)) {
              const updatedAuction = { ...auction };

              // Update status to ended
              updatedAuction.status = 'ended';
              updatedAuction.auction_status = 'ended';

              // Update winner if provided
              if (payload.winner) {
                updatedAuction.winner = payload.winner;
              }

              // Update final price if provided
              if (payload.highest_bid) {
                updatedAuction.current_price = payload.highest_bid;
                updatedAuction.current_highest_bid = payload.highest_bid;
                if (updatedAuction.auction_info) {
                  updatedAuction.auction_info.current_price = payload.highest_bid;
                }
              }

              logger.log('✅ [Auctions] Updated auction status to ended:', {
                auctionId: payload.auction_id,
                winner: payload.winner,
                finalPrice: payload.highest_bid,
                timestamp: new Date().toISOString()
              });

              return updatedAuction;
            }
            return auction;
          });
        });
      }
    };

    // Subscribe to ended events for all auctions
    auctions.forEach(auction => {
      const auctionId = auction.auction_id || auction.id;
      if (auctionId) {
        try {
          const unsub = subscribeChannel(`auction.${auctionId}`, 'auction.ended', handleAuctionEnded);
          if (typeof unsub === 'function') unsubFns.push(unsub);
        } catch (e) {
          /* ignore per-auction subscribe errors */
        }
      }
    });

    return () => {
      try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {}
    };
  }, [authData.token, auctions, subscribeChannel]);

  // Polling fallback for auction extensions when real-time events fail (Pusher quota exceeded)
  useEffect(() => {
    if (!authData.token || !auctions.length) return;

    const pollInterval = setInterval(async () => {
      try {
        console.log('🔄 [Auctions] Polling for auction updates (fallback for Pusher quota)...');

        // Get auction IDs to check
        const auctionIds = auctions.map(a => a.auction_id || a.id).filter(Boolean);
        if (!auctionIds.length) return;

        // Poll each auction individually for end_time updates
        const pollPromises = auctionIds.map(async (auctionId) => {
          try {
            const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/auctions/${auctionId}`, {
              headers: { Authorization: `Bearer ${authData.token}` }
            });

            if (response.data?.auction_data) {
              return {
                auctionId: String(auctionId),
                end_time: response.data.auction_data.end_time,
                ends_at: response.data.auction_data.end_time,
                end_timestamp: response.data.auction_data.end_time
              };
            }
          } catch (error) {
            console.warn(`⚠️ [Auctions] Failed to poll auction ${auctionId}:`, error.message);
          }
          return null;
        });

        const pollResults = await Promise.all(pollPromises);
        const validResults = pollResults.filter(result => result !== null);

        // Check for updates
        let hasUpdates = false;
        const updatedAuctions = auctions.map(auction => {
          const auctionId = String(auction.auction_id || auction.id);
          const backendData = validResults.find(r => r.auctionId === auctionId);

          if (backendData) {
            const currentEndTime = auction.end_time || auction.ends_at || auction.end_timestamp;
            const backendEndTime = backendData.end_time;

            // Check if end time has changed (extension occurred)
            if (backendEndTime && String(backendEndTime) !== String(currentEndTime)) {
              console.log('🔄 [Auctions] Polling detected extension for auction', auctionId, ':', currentEndTime, '->', backendEndTime);
              hasUpdates = true;

              const updatedAuction = { ...auction };
              if (updatedAuction.auction_info) {
                updatedAuction.auction_info.end_time = backendEndTime;
              }
              updatedAuction.end_time = backendEndTime;
              updatedAuction.ends_at = backendEndTime;
              updatedAuction.end_timestamp = backendEndTime;

              // Clear cached timing data
              delete updatedAuction.__fetched_at;
              delete updatedAuction.__initial_total_seconds;

              return updatedAuction;
            }
          }

          return auction;
        });

        if (hasUpdates) {
          console.log('✅ [Auctions] Polling updated auctions with new end times');
          setAuctions(updatedAuctions);

          // Update auctionTimers map for immediate timer display
          setAuctionTimers(prev => {
            const newMap = new Map(prev);
            updatedAuctions.forEach(auction => {
              const auctionId = auction.auction_id || auction.id;
              const endTime = auction.end_time || auction.ends_at || auction.end_timestamp;
              if (auctionId && endTime) {
                const parsed = Number(endTime);
                const ms = !Number.isNaN(parsed) ? (parsed > 1e12 ? parsed : parsed * 1000) : Date.parse(String(endTime));
                if (!Number.isNaN(ms)) {
                  newMap.set(String(auctionId), { end_time: ms });
                }
              }
            });
            return newMap;
          });

          setNowTick(Date.now());
        }

      } catch (error) {
        console.warn('⚠️ [Auctions] Polling failed:', error.message);
        // Don't spam logs on every poll failure, just warn occasionally
      }
    }, 30000); // Poll every 30 seconds to match optimized timer broadcaster

    return () => clearInterval(pollInterval);
  }, [authData.token, auctions]);

  useEffect(() => {
    if (authData.token) {
      const shouldFetchAuctions = !initialDataLoaded || currentPage !== 1 || selectedCountry !== null || selectedStatus !== 'all';
      if (shouldFetchAuctions) {
        fetchAuctions(currentPage, itemsPerPage);
      }
      fetchCountries();

      // Keep a fallback local timer for auctions that don't have Pusher updates yet
      // This ensures countdowns still work even if Pusher is temporarily unavailable
      const tickId = setInterval(() => setNowTick(Date.now()), 1000);

      return () => {
        clearInterval(tickId);
      };
    }
    // re-run when locale changes so country display names are updated
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authData.token, locale, currentPage, selectedCountry, selectedStatus, initialDataLoaded]);

  // Reset to page 1 when status filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedStatus]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const fetchCountries = async () => {
    setCountriesLoading(true);
    try {
      const resp = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/countries`, {
        headers: { Authorization: `Bearer ${authData.token}` },
      });

      // backend may return array or wrapped object
      const data = resp.data;
      let list = [];
      if (Array.isArray(data)) list = data;
      else if (data?.countries && Array.isArray(data.countries)) list = data.countries;
      else if (data?.data && Array.isArray(data.data)) list = data.data;

      // normalize countries to { id, name }
      const normalized = (list || []).map((c) => {
        const id = c.id ?? c.country_id;
        // prefer localized name if available
        const localizedName = c["name_" + locale] || c["title_" + locale] || c["name"] || c["country"] || c["title"];
        return {
          ...c,
          id,
          displayName: localizedName || (c.name || c.country || c.title || "Unnamed"),
        };
      });

      setCountries(normalized);
    } catch (e) {
      // eslint-disable-next-line no-console
      logger.warn("Failed to load countries:", e?.response?.data || e.message);
    } finally {
      setCountriesLoading(false);
    }
  };

  if (!authData.token) {
    return (
      <div className={classes.errorContainer}>
        <p className={classes.errorMessage}>
          Please <a href="/en/auth/login" style={{ color: 'var(--c-primary)', textDecoration: 'underline' }}>log in</a> to view auctions.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={classes.loadingContainer}>
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className={classes.errorContainer}>
        <p className={classes.errorMessage}>{error}</p>
      </div>
    );
  }

  return (
    <div className={classes.container}>
      <div className={classes.header}>
  <h1 className={classes.title}>{t("title")}</h1>
  <p className={classes.subtitle}>{t("total", { count: auctions.length })}</p>

          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className={classes.countriesBar} aria-label="Filter auctions by country">
              {countriesLoading ? (
                <div className={classes.countryLoading}>...</div>
              ) : (
                countries.map((c) => {
                  const isSelected = selectedCountry === c.id || selectedCountry === c.country_id;
                  const id = c.id ?? c.country_id;

                  return (
                    <button
                      key={id}
                      className={`${classes.countryBtn} ${isSelected ? classes.countrySelected : ""}`}
                      onClick={() => {
                        logger.log("USER INTERACTION: Country filter clicked", c.displayName || c.name || c.country || c.title);
                        const next = id === selectedCountry ? null : id;
                        setSelectedCountry(next);
                      }}
                      title={c.displayName || c.name || c.country || c.title}
                    >
                      <span className={classes.countryLabel}>
                        {c.displayName || c.name || c.country || "—"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
            <div className={classes.filterBar} role="tablist" aria-label="Filter auctions by status">
          {[
            { key: "all", label: t("filters.all") },
            { key: "active", label: t("filters.active") },
            { key: "pending", label: t("filters.pending") },
            { key: "ended", label: t("filters.ended") },
          ].map((f) => {
            // choose class based on filter key to match auction badge colors
            const selectedClass =
              selectedStatus === f.key
                ? f.key === "all"
                  ? classes.filterAll
                  : f.key === "active"
                  ? classes.filterActive
                  : f.key === "pending"
                  ? classes.filterPending
                  : classes.filterEnded
                : "";

            return (
              <button
                key={f.key}
                className={`${classes.filterButton} ${selectedClass}`}
                onClick={() => {
                  logger.log("USER INTERACTION: Status filter clicked", f.key);
                  setSelectedStatus(f.key);
                }}
                role="tab"
                aria-selected={selectedStatus === f.key}
              >
                {f.label}
              </button>
            );
          })}
          </div>
          <button
            className={classes.addTestBtn}
            disabled={creating}
            onClick={async () => {
              logger.log("USER INTERACTION: Create test auction button clicked");
              setCreating(true);
              try {
                // create a simple test auction via our local proxy API route
                // (POSTing to the backend directly can hit CORS/method issues; use our server-side proxy)
                const resp = await axios.post(
                  `/api/auctions/create-test`,
                  {},
                  {
                    headers: { Authorization: `Bearer ${authData.token}` },
                  }
                );

                const okResp =
                  resp?.data?.success === true ||
                  resp?.data?.status === true ||
                  resp?.status === 201 ||
                  Boolean(resp?.data?.auction_id) ||
                  Boolean(resp?.data?.auction);

                if (okResp) {
                  // show a non-blocking notice instead of alert
                  setNotice(resp.data?.message || "Test auction created");
                  setSelectedStatus("all");
                  // refresh list
                  await fetchAuctions();
                  // clear notice after a short delay
                  setTimeout(() => setNotice(""), 4000);
                } else {
                  setNotice(resp.data?.message || "Failed to create test auction");
                  setTimeout(() => setNotice(""), 4000);
                }
              } catch (err) {
                // Log detailed response for debugging
                logger.error("Error creating test auction:", err);
                logger.error("Response:", err.response);
                const respData = err.response?.data;
                const status = err.response?.status;
                const message = respData?.message || respData || err.message || "Error creating test auction";
                setNotice(`Status: ${status || "?"}\n${typeof message === "string" ? message : JSON.stringify(message)}`);
                setTimeout(() => setNotice(""), 6000);
              } finally {
                setCreating(false);
              }
            }}
          >
            {creating ? "Creating..." : t("addTest")}
          </button>
          {notice && <div className={classes.notice}>{notice}</div>}
        </div>
      </div>
      {auctions.length === 0 ? (
        <div className={classes.emptyState}>
          <p className="no-items-feedback">No auctions available at the moment.</p>
        </div>
      ) : (
        <div className={classes.grid}>
          {(() => {
            // Debug logging
            console.log('Pagination Debug:', {
              currentPage,
              totalItems,
              itemsPerPage,
              auctionsLength: auctions.length,
              selectedStatus,
              selectedCountry,
              countriesLoaded: countries.length,
              page: currentPage,
              limit: itemsPerPage,
              hasFilters: selectedStatus !== 'all' || selectedCountry !== null
            });

            return auctions.map((auction, idx) => (
              <AuctionCard
                key={auction.auction_id ?? auction.id ?? auction.lot_number ?? `idx-${idx}`}
                auction={auction}
                nowTick={nowTick}
                auctionTimers={auctionTimers}
                // ensure child update causes filters to show all and waits for refresh
                onUpdated={async () => {
                  setSelectedStatus("all");
                  setSelectedCountry(null);
                  setCurrentPage(1);
                  await fetchAuctions(1, itemsPerPage);
                }}
                onNotice={(msg) => {
                  setNotice(msg || "");
                  if (msg) setTimeout(() => setNotice(""), 4000);
                }}
              />
            ));
          })()}
        </div>
      )}

      {/* Pagination */}
      {totalItems > itemsPerPage && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(totalItems / itemsPerPage)}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={handlePageChange}
          loading={loading}
        />
      )}
    </div>
  );
}

export default Auctions;