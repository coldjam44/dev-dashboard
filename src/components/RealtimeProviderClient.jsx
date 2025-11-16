"use client";

import React, { useEffect, useRef, useCallback, useContext } from "react";
import Pusher from "pusher-js";
// Echo and socket.io-client are installed (see package.json). We'll initialize Echo/socket.io
// as a fallback when Pusher isn't configured but Echo host/port are present.
import Echo from 'laravel-echo';
import { io as socketIoClient } from 'socket.io-client';
import RealtimeContext from "@/context/RealtimeContext";
import AuthContext from "@/store/auth";

export default function RealtimeProviderClient({ children }) {
  const pusherRef = useRef(null);
  const echoRef = useRef(null);
  const handlersRef = useRef(new Map());
  const connectionTimeoutRef = useRef(null);
  const { authData } = useContext(AuthContext);

  useEffect(() => {
    if (typeof window === "undefined") return;

  const host = process.env.NEXT_PUBLIC_PUSHER_HOST || process.env.NEXT_PUBLIC_API_URL || null;
  const port = process.env.NEXT_PUBLIC_PUSHER_PORT || (process.env.NEXT_PUBLIC_PUSHER_FORCE_TLS === "false" ? 80 : 443);
    const forceTLS = process.env.NEXT_PUBLIC_PUSHER_FORCE_TLS !== "false";

    if (!host) {
      console.warn("RealtimeProvider: NEXT_PUBLIC_PUSHER_HOST or NEXT_PUBLIC_API_URL not set, realtime disabled");
      return;
    }

    // Normalize host: allow env to contain a full URL (https://...) or just a hostname.
    // We need a full origin for socket.io (url) but pusher-js `wsHost` must be hostname only
    const normalizeHost = (raw) => {
      if (!raw) return { full: null, hostname: null, port: null, protocol: null };
      const s = String(raw).trim().replace(/\/+$/, '');
      try {
        if (/^wss?:\/\//i.test(s) || /^https?:\/\//i.test(s)) {
          const u = new URL(s);
          return { full: u.origin, hostname: u.hostname, port: u.port || null, protocol: u.protocol.replace(':', '') };
        }
      } catch (e) {
        // fallthrough
      }
      // no scheme present, could be host[:port]
      const parts = s.split(':');
      if (parts.length > 1 && /\d+/.test(parts[parts.length - 1])) {
        const p = parts.pop();
        const hostname = parts.join(':');
        return { full: hostname + ':' + p, hostname, port: p, protocol: null };
      }
      return { full: s, hostname: s, port: null, protocol: null };
    };

  const normalized = normalizeHost(host);
  const url = (normalized.full || '').replace(/\/$/, "");

    // initializer for pusher (preferred when NEXT_PUBLIC_PUSHER_KEY is present)
    const initPusher = () => {
      const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
      const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
      if (!pusherKey) {
        console.info("RealtimeProvider: NEXT_PUBLIC_PUSHER_KEY not set, skipping Pusher init");
        return false;
      }

      try {
        const pusherOpts = {};
        if (pusherCluster) pusherOpts.cluster = pusherCluster;
        if (forceTLS) pusherOpts.forceTLS = true;
        if (process.env.NEXT_PUBLIC_PUSHER_USE_SELF_HOST === "true" && normalized && normalized.hostname) {
          pusherOpts.wsHost = normalized.hostname;
          if (normalized.port) {
            const pn = parseInt(String(normalized.port), 10);
            if (!Number.isNaN(pn)) pusherOpts.wsPort = pn;
          }
          pusherOpts.enabledTransports = ['ws', 'wss'];
        }
        pusherRef.current = new Pusher(pusherKey, pusherOpts);
        try { window.__PUSHER = pusherRef.current; } catch (e) {}
        console.info("RealtimeProvider: pusher-js initialized", { key: !!pusherKey, cluster: pusherCluster, host: normalized && normalized.hostname });

        // Add connection logging
        pusherRef.current.connection.bind('connected', () => {
          console.log('✅ Pusher connected successfully');
        });
        pusherRef.current.connection.bind('error', (err) => {
          console.error('❌ Pusher connection error:', err);
        });
        pusherRef.current.connection.bind('disconnected', () => {
          console.log('🔌 Pusher disconnected');
        });
        pusherRef.current.connection.bind('connecting', () => {
          console.log('🔄 Pusher connecting...');
        });
        pusherRef.current.connection.bind('failed', () => {
          console.log('❌ Pusher connection failed');
        });

        connectionTimeoutRef.current = setTimeout(() => {
          if (pusherRef.current && pusherRef.current.connection.state !== 'connected') {
            console.warn('Pusher connection is taking longer than expected, but will keep trying...');
          }
        }, 10000);
        return true;
      } catch (err) {
        console.warn("RealtimeProvider: failed to initialize pusher-js", err);
        return false;
      }
    };

    // initializer for Echo/socket.io (fallback)
    const initEcho = () => {
      const echoHost = process.env.NEXT_PUBLIC_ECHO_HOST || process.env.NEXT_PUBLIC_PUSHER_HOST || null;
      const echoPort = process.env.NEXT_PUBLIC_ECHO_PORT || process.env.NEXT_PUBLIC_PUSHER_PORT || null;
      if (!echoHost) {
        console.info('RealtimeProvider: no Echo host configured, skipping Echo/socket.io init');
        return false;
      }

      try {
        const echoUrl = (normalized.full || '').replace(/\/$/, '');
        // Build socket.io client options
        const socketOptions = {
          transports: ['websocket'],
          secure: forceTLS,
        };
        if (process.env.NEXT_PUBLIC_ECHO_SOCKET_PATH) socketOptions.path = process.env.NEXT_PUBLIC_ECHO_SOCKET_PATH;

        const socket = socketIoClient(echoUrl, socketOptions);
        echoRef.current = new Echo({ broadcaster: 'socket.io', client: socket, host: echoUrl });
        try { window.Echo = echoRef.current; } catch (e) {}
        console.info('RealtimeProvider: Echo/socket.io initialized', { host: echoUrl, opts: socketOptions });

        socket.on('connect', () => console.log('Echo/socket.io connected'));
        socket.on('connect_error', (err) => console.error('Echo/socket.io connect_error', err));
        socket.on('disconnect', (reason) => console.log('Echo/socket.io disconnected', reason));
        return true;
      } catch (err) {
        console.warn('RealtimeProvider: failed to initialize Echo/socket.io', err);
        return false;
      }
    };

    // Force Pusher-only mode (no socket.io fallback)
    const pusherOk = initPusher();
    if (!pusherOk) {
      console.warn('RealtimeProvider: Pusher not configured - realtime disabled (no fallback)');
      return;
    }

    // Clear temporary client logs on each full page load/refresh.
    // This ensures the temporary file contains only logs from the current session.
    try {
      if (typeof window !== 'undefined') {
        // fire-and-forget DELETE to our API route; use keepalive where supported
        try { fetch('/api/temp-client-log', { method: 'DELETE', keepalive: true }).catch(() => {}); } catch (e) { /* ignore */ }
      }
    } catch (e) {
      // ignore
    }

    return () => {
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }
      try { pusherRef.current?.disconnect && pusherRef.current.disconnect(); } catch (e) {}
      try { echoRef.current?.disconnect && echoRef.current.disconnect(); } catch (e) {}
      pusherRef.current = null;
      echoRef.current = null;
    };
  }, []);

  const subscribeChannel = useCallback((channelName, eventName, handler) => {
    // Support both Pusher and Echo/socket.io
    const pusher = pusherRef.current;
    const echo = echoRef.current;

    if (!pusher && !echo) {
      console.debug('RealtimeProvider: subscribeChannel called but no realtime client available');
      return () => {};
    }

    // Determine target auction id for logging (only log subscribe events for this auction)
    const logTarget = String(process?.env?.NEXT_PUBLIC_LOG_AUCTION_ID || '72');
    const channelMatchesTarget = (ch) => {
      try {
        if (!ch || typeof ch !== 'string') return false;
        return ch.includes(`auction.${logTarget}`) || ch === `auction.${logTarget}`;
      } catch (e) { return false; }
    };

    let channelHandlers = handlersRef.current.get(channelName);
    if (!channelHandlers) { channelHandlers = new Map(); handlersRef.current.set(channelName, channelHandlers); }
    let eventSet = channelHandlers.get(eventName);
    if (!eventSet) { eventSet = new Set(); channelHandlers.set(eventName, eventSet); }

    const unsubs = [];

    try {
      if (pusher) {
        try {
          const ch = pusher.subscribe(channelName);
          ch.bind(eventName, handler);
          eventSet.add(handler);
          unsubs.push(() => { try { ch.unbind(eventName, handler); } catch (e) {} });
          console.log('✅ RealtimeProvider: subscribed (pusher)', { channel: channelName, event: eventName });
        } catch (e) {
          console.error('❌ RealtimeProvider: pusher subscription failed for', channelName, eventName, e);
        }
      }

      if (echo) {
        try {
          const ch = echo.channel(channelName);
          // Echo sometimes expects the event name prefixed with a dot when using broadcastAs
          ch.listen('.' + eventName, handler);
          ch.listen(eventName, handler);
          eventSet.add(handler);
          unsubs.push(() => { try { ch.stopListening('.' + eventName, handler); } catch (e) {} });
          unsubs.push(() => { try { ch.stopListening(eventName, handler); } catch (e) {} });
          if (channelMatchesTarget(channelName)) console.debug('RealtimeProvider: subscribed (echo)', { channel: channelName, event: eventName });
        } catch (e) {
          console.debug('RealtimeProvider: echo subscription failed for', channelName, eventName, e);
        }
      }
    } catch (e) {
      console.debug('RealtimeProvider: subscribe error', e);
    }

    // return combined unsubscribe
    return () => {
      try {
        unsubs.forEach((u) => { try { u(); } catch (e) {} });
        eventSet.delete(handler);
        if (eventSet.size === 0) {
          try { handlersRef.current.get(channelName)?.delete(eventName); } catch (e) {}
        }
        if (channelHandlers.size === 0) handlersRef.current.delete(channelName);
      } catch (e) {}
    };
  }, []);

  const subscribeAuction = useCallback((auctionId, handler) => {
    if (!auctionId) return () => {};
    const channelName = `auction.${auctionId}`;
    // listen for several common event names that represent insert/update/new bid/extension/timer
    const eventAliases = ['new.bid', 'auction.insert', 'auction.update', 'auction.updated', 'auction.extended', 'bid.insert', 'bid.created', 'timer.update'];
    const unsubFns = eventAliases.map((ev) => subscribeChannel(channelName, ev, handler));
    return () => { try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {} };
  }, [subscribeChannel]);

  // Send a bid via realtime transport (socket.io/Echo) when possible.
  // Returns a Promise that resolves with an object { ok: boolean, ack?: any, reason?: string }
  const sendAuctionBid = useCallback((auctionId, payload) => {
    return new Promise(async (resolve) => {
      if (!auctionId) return resolve({ ok: false, reason: 'missing-auctionId' });

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
        const base = apiBase.replace(/\/$/, '');
        const url = base ? `${base}/api/auctions/${encodeURIComponent(auctionId)}/bid` : `/api/auctions/${encodeURIComponent(auctionId)}/bid`;
        const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
        if (authData?.token) headers['Authorization'] = `Bearer ${authData.token}`;

        // Check if this is a cross-origin request to avoid CORS issues
        const isCrossOrigin = typeof window !== 'undefined' &&
          base &&
          !url.includes(window.location.origin);

        const res = await fetch(url, {
          method: 'POST',
          credentials: isCrossOrigin ? 'omit' : (base ? 'include' : 'same-origin'),
          headers,
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => null);
          return resolve({ ok: false, reason: 'http-error', status: res.status, body: text });
        }
        const body = await res.json().catch(() => null);
        return resolve({ ok: true, ack: body });
      } catch (err) {
        return resolve({ ok: false, reason: 'network-error', error: String(err) });
      }
    });
  }, [authData]);

  return (
    <RealtimeContext.Provider value={{ subscribeChannel, subscribeAuction, sendAuctionBid, pusher: pusherRef.current, echo: echoRef.current }}>
      {children}
    </RealtimeContext.Provider>
  );
}
