import logger from "./logger";
// Lightweight realtime helper using Pusher (works with Laravel broadcasting -> pusher)
// Requires installing `pusher-js` in the frontend: `npm install pusher-js` or `yarn add pusher-js`
// Reads configuration from NEXT_PUBLIC_PUSHER_* environment variables.

import Pusher from "pusher-js";

let pusher = null;

function initPusher() {
  if (typeof window === "undefined") return null;
  if (pusher) return pusher;

  const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
  if (!key) {
    // No pusher key configured — keep null and callers should handle gracefully
    logger.warn("Pusher not configured: NEXT_PUBLIC_PUSHER_KEY is missing");
    return null;
  }

  // Common Pusher options; backend may require setting wsHost/wsPort if using laravel-websockets
  const opts = {
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || undefined,
    forceTLS: process.env.NEXT_PUBLIC_PUSHER_FORCE_TLS !== "false",
    encrypted: process.env.NEXT_PUBLIC_PUSHER_FORCE_TLS !== "false",
    disableStats: true,
  };

  // If custom host/port are provided (e.g. for laravel-websockets), configure them
  // Only honor a custom PUSHER_HOST when explicit self-hosting is requested.
  // Use NEXT_PUBLIC_PUSHER_USE_SELF_HOST=true to enable connecting to a self-hosted websocket server.
  if (process.env.NEXT_PUBLIC_PUSHER_HOST && process.env.NEXT_PUBLIC_PUSHER_USE_SELF_HOST === "true") {
    // sanitize host: allow full URL (https://host) or plain hostname[:port]
    const raw = String(process.env.NEXT_PUBLIC_PUSHER_HOST).trim().replace(/\/+$/, '');
    let hostname = raw;
    let port = null;
    try {
      if (/^wss?:\/\//i.test(raw) || /^https?:\/\//i.test(raw)) {
        const u = new URL(raw);
        hostname = u.hostname;
        port = u.port || null;
      } else {
        const parts = raw.split(':');
        if (parts.length > 1 && /\d+/.test(parts[parts.length - 1])) {
          port = parts.pop();
          hostname = parts.join(':');
        }
      }
    } catch (e) {
      // fallback to raw
      hostname = raw.replace(/^https?:\/\//i, '').replace(/^wss?:\/\//i, '');
    }

    opts.wsHost = hostname;
    if (port) {
      const pn = parseInt(String(port), 10);
      if (!Number.isNaN(pn)) opts.wsPort = pn;
    }
    // If not using TLS for internal websockets
    if (process.env.NEXT_PUBLIC_PUSHER_FORCE_TLS === "false") opts.forceTLS = false;
    // allow using wss with custom host
    opts.enabledTransports = ['ws', 'wss'];
  }

  pusher = new Pusher(key, opts);
  return pusher;
}

function subscribeToChannel(channelName, eventName, handler) {
  const client = initPusher();
  if (!client) return () => {};

  const channel = client.subscribe(channelName);

  // Accept a single event name or an array of aliases
  const events = Array.isArray(eventName) ? eventName : [eventName];
  events.forEach((ev) => channel.bind(ev, handler));

  // return unsubscribe function
  return () => {
    try {
      events.forEach((ev) => {
        try {
          channel.unbind(ev, handler);
        } catch (e) {
          // ignore per-event unbind errors
        }
      });
      client.unsubscribe(channelName);
    } catch (e) {
      // ignore
    }
  };
}

export function subscribeToAuction(auctionId, handler) {
  if (!auctionId) return () => {};
  const channel = `auction.${auctionId}`;
  // Bind multiple common event names so different backend naming conventions are handled.
  const aliases = [
    "new.bid",
    "bid.created",
    "bid.insert",
    // auction-level updates may include current_price / bids array
    "auction.update",
    "auction.updated",
    "auction.insert",
    // auction extension events
    "auction.extended",
    // auction ended events
    "auction.ended",
    // timer update events
    "timer.update",
  ];
  return subscribeToChannel(channel, aliases, handler);
}

const realtimeUtils = {
  initPusher,
  subscribeToAuction,
};

export default realtimeUtils;
