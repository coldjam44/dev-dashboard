import logger from "./logger";
/**
 * formatRemaining(auction, now)
 * Returns a human-friendly remaining time string (e.g., "01:23:45" or "2d:03h:04m:05s"),
 * or the literal string 'EXPIRED' when time is up, or null when unknown.
 */
export function formatRemaining(auction, now = Date.now()) {
  try {
    const nowTickLocal = Number(now || Date.now());

    const maybe = auction?.auction_info?.remaining_time ?? auction?.remaining_time ?? auction?.time_left ?? auction?.time_remaining ?? auction?.page_data?.auction_info?.remaining_time ?? auction?.page_data?.remaining_time ?? auction?.page_data?.time_left ?? auction?.timing?.remaining_time;
    if (maybe) {
      if (typeof maybe === 'string') return maybe;

      let totFromServer = null;
      if (typeof maybe === 'object') {
        if (typeof maybe.total_seconds !== 'undefined') totFromServer = Number(maybe.total_seconds || 0);
        else {
          const d = Number(maybe.days || 0);
          const h = Number(maybe.hours || 0);
          const m = Number(maybe.minutes || 0);
          const s = Number(maybe.seconds || 0);
          totFromServer = d * 86400 + h * 3600 + m * 60 + s;
        }
      } else if (typeof maybe === 'number') totFromServer = Math.floor(maybe || 0);

      if (totFromServer !== null) {
        const fetched = Number(auction?.__fetched_at || 0);
        const elapsed = fetched ? Math.floor((nowTickLocal - fetched) / 1000) : 0;

        // short grace period to show server snapshot
        if (!fetched || elapsed <= 1) {
          const days = Math.floor(totFromServer / 86400);
          const hours = Math.floor((totFromServer % 86400) / 3600);
          const mins = Math.floor((totFromServer % 3600) / 60);
          const secs = Math.floor(totFromServer % 60);
          if (days > 0) return `${days}d:${hours}h:${mins}m:${secs}s`;
          return `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
        }

        const rem = Math.max(0, totFromServer - elapsed);
        if (rem <= 0) return 'EXPIRED';
        const days = Math.floor(rem / 86400);
        const hours = Math.floor((rem % 86400) / 3600);
        const mins = Math.floor((rem % 3600) / 60);
        const secs = Math.floor(rem % 60);
        if (days > 0) return `${days}d:${hours}h:${mins}m:${secs}s`;
        return `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      }
    }

    // fallback: explicit end timestamp strings/numbers
    const endsAtStr = auction?.auction_info?.ends_at || auction?.ends_at || auction?.auction_info?.end_time || auction?.end_time || auction?.page_data?.auction_info?.ends_at || auction?.page_data?.end_time || auction?.timing?.end_time || auction?.end_timestamp || auction?.end_ts;
    if (endsAtStr) {
      const parsedNum = Number(endsAtStr);
      if (!Number.isNaN(parsedNum)) {
        const ms = parsedNum > 1e12 ? parsedNum : parsedNum * 1000;
        const diff = Math.max(0, Math.floor((ms - Number(nowTickLocal)) / 1000));
        if (diff <= 0) return 'EXPIRED';
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        const secs = Math.floor(diff % 60);
        if (days > 0) return `${days}d:${hours}h:${mins}m:${secs}s`;
        return `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      }
      // First attempt: normal parse. If that fails or the string lacks timezone information
      // Date.parse may interpret the time as local, causing timezone offsets (e.g. 1 hour).
      // Try a UTC-forced parse (replace space with 'T' and append 'Z') as a fallback.
      let endsAt = Date.parse(endsAtStr);
      if (Number.isNaN(endsAt)) {
        try {
          const alt = String(endsAtStr).trim().replace(' ', 'T') + 'Z';
          endsAt = Date.parse(alt);
        } catch (e) {
          endsAt = NaN;
        }
      }
      if (!Number.isNaN(endsAt)) {
        const diff = Math.max(0, Math.floor((endsAt - Number(nowTickLocal)) / 1000));
        if (diff <= 0) return 'EXPIRED';
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        const secs = Math.floor(diff % 60);
        if (days > 0) return `${days}d:${hours}h:${mins}m:${secs}s`;
        return `${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      }
    }

    return null;
  } catch (e) {
    return null;
  }
}

export default formatRemaining;
