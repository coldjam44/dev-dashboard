Temporary client-side logging for debugging

Purpose

This small utility captures selected client debug messages (notably the throttled `[ENDS-IN]` messages emitted by `src/utils/logger.js`) and persists them to a temporary file on the development server so you can inspect the logs across page events or share them.

How it works

- Client-side: `src/utils/logger.js`'s `ends()` method (used for `[ENDS-IN]` messages) will attempt to send each printed message to the server using `navigator.sendBeacon()` when available, or a `fetch()` with `keepalive: true` as a fallback. Messages are still throttled in the browser console as before.

- Server-side API: The endpoint is exposed at:
  - POST /api/temp-client-log  -> append text or JSON body to the temporary log file
  - GET  /api/temp-client-log  -> return the full contents of the temporary log file (text/plain)
  - DELETE /api/temp-client-log -> truncate/clear the temporary log file

- File location on disk (absolute):
  /home/dev-motorssooq-dashboard/logs/temproy-loggings.log

Behavior

- On each full page load (client mount of the realtime provider), the client calls DELETE /api/temp-client-log to truncate the temp file so that the file only contains logs for the current session.
- When `logger.ends()` prints a queued item to the console, it will also send the same text to POST /api/temp-client-log. Each line in the file is prefixed with an ISO timestamp.

Security and performance notes

- This is intended for short-term development debugging only. Do not enable this in production without access controls and rate-limiting.
- The server route sanitizes nothing — any client-provided text will be appended as-is. Only use in trusted environments.
- The API writes to `logs/temproy-loggings.log`. Make sure the Next.js process has write permission to `/home/dev-motorssooq-dashboard/logs`.

How to use

1) Open DevTools Console on the page(s) you want to debug (e.g., `/en/dashboard/auction` and `/en/dashboard/auction/72`).
2) Reload the page(s) — the temp log file will be cleared automatically on load.
3) Trigger the events you want to capture (for example by sending a `timer.update` from your backend trigger script).
4) On the server, inspect the file:

   tail -n +1 /home/dev-motorssooq-dashboard/logs/temproy-loggings.log

   or fetch via the app route:

   curl -sS 'http://localhost:49160/api/temp-client-log'

(Adjust host/port to match your local dev server.)

Troubleshooting

- If the file is not created, ensure the Next.js process user can write to `/home/dev-motorssooq-dashboard/logs`.
- If you don't see logs, confirm the browser is in `development` mode and on an auction page — `logger.ends()` filters to development + auction page by default.

Cleanup

- Delete the file manually when you finish: `rm /home/dev-motorssooq-dashboard/logs/temproy-loggings.log`

Contact

If you want the logs in a different format, or to capture additional messages, tell me which messages and I will add them to the client logger to be forwarded to this file.
