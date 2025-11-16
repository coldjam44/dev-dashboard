/**
 * Centralized logging utility for the application
 * - Console logging only (development + auction page)
 * - Network logging disabled to prevent performance issues
 * - Automatically disabled in production builds
 */

const isDevelopment = process.env.NODE_ENV === 'development';
// By default silence noisy console logs to reduce console clutter in dev.
// Set NEXT_PUBLIC_SILENT_LOGS=false to re-enable detailed logs on auction pages.
const isSilenced = (typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_SILENT_LOGS === 'false') ? false : true;

// Function to check if we're on the auction dashboard page
const isOnAuctionPage = () => {
  // Check if we're in browser environment
  if (typeof window === 'undefined') return false;

  // Check current pathname
  const pathname = window.location.pathname;
  return pathname.includes('/dashboard/auction');
};

// File-based logging function - DISABLED to avoid network requests
const logToFile = (level, ...args) => {
  // Disabled to prevent network requests that slow down dev tools
  // Previously sent logs to /api/log endpoint
  return;
};

const logger = {
  log: (...args) => {
    // General logs are disabled — we only print ends-in related logs via `ends()`
    return;
  },

  warn: (...args) => {
    return;
  },

  error: (...args) => {
    // Always show errors in console
    console.error('[ERROR]', ...args);
  },

  info: (...args) => {
    return;
  },

  debug: (...args) => {
    return;
  },

  // Special method for auction extension debugging
  auction: (...args) => {
    return;
  },

  // Ends-in specific logger with throttled/queued printing to keep console readable.
  // Usage: logger.ends(tagOrObj)
  endsQueue: [],
  endsIntervalMs: 800,
  endsTimer: null,
  ends: function (...args) {
    try {
      // Only operate in browser and only on auction page
      if (typeof window === 'undefined') return;
      if (!isDevelopment || !isOnAuctionPage()) return;

      // Only log messages related to a specific auction id to reduce noise.
      // Default target auction id is '72' but can be overridden with NEXT_PUBLIC_LOG_AUCTION_ID.
      const targetId = String(process?.env?.NEXT_PUBLIC_LOG_AUCTION_ID || '72');

      // Prepare payload and compact message
      const payload = args.length === 1 ? args[0] : args;
      let msg;
      try {
        msg = typeof payload === 'string' ? payload : JSON.stringify(payload);
      } catch (e) {
        msg = String(payload);
      }

      // If enabled, capture all ENDS-IN messages regardless of auction id.
      const captureAll = String(process?.env?.NEXT_PUBLIC_CAPTURE_ALL_ENDS || 'false') === 'true';

      // Determine if payload references the target auction id
      const mentionsTarget = (() => {
        try {
          if (captureAll) return true;
          // If payload is an object, check common fields
          if (typeof payload === 'object' && payload !== null) {
            const p = payload;
            if (String(p.auctionId) === targetId) return true;
            if (String(p.auction_id) === targetId) return true;
            if (String(p.auctionKey) === targetId) return true;
            if (String(p.key) === targetId) return true;
            // sometimes payload nested under auction
            if (p.auction && (String(p.auction.id) === targetId || String(p.auction.auction_id) === targetId)) return true;
          }

          // If message contains channel name or id patterns
          if (typeof msg === 'string') {
            if (msg.includes(`auction.${targetId}`)) return true;
            if (msg.includes(`"auctionId":${targetId}`)) return true;
            if (msg.includes(`"auction_id":${targetId}`)) return true;
            if (msg.includes(`\"auctionId\":${targetId}`)) return true;
          }
        } catch (e) {
          // ignore
        }
        return false;
      })();

      if (!mentionsTarget) return; // ignore unrelated messages

      const time = new Date().toISOString();
      this.endsQueue.push({ time, msg });

      // Start timer if not running
      if (!this.endsTimer) {
        this.endsTimer = window.setInterval(() => {
          try {
            if (this.endsQueue.length === 0) {
              // no messages -> clear timer
              clearInterval(this.endsTimer);
              this.endsTimer = null;
              return;
            }
            const item = this.endsQueue.shift();
            // print a single concise line
            console.log('[ENDS-IN]', item.time, item.msg);
            // Try to persist this temp log on the server (non-blocking)
            try {
              const payload = typeof item.msg === 'string' ? item.msg : JSON.stringify(item.msg);
              // Prefer sendBeacon when available to avoid blocking
              if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
                try {
                  const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
                  navigator.sendBeacon('/api/temp-client-log', blob);
                } catch (e) {
                  // fallback to fetch below
                  fetch('/api/temp-client-log', { method: 'POST', body: payload, keepalive: true }).catch(() => {});
                }
              } else {
                // keepalive fetch as fallback
                fetch('/api/temp-client-log', { method: 'POST', body: payload, keepalive: true }).catch(() => {});
              }
            } catch (e) {
              // ignore network errors for logging
            }
          } catch (e) {
            // ignore
          }
        }, this.endsIntervalMs);
      }
    } catch (e) {
      // ignore
    }
  }
};

export default logger;