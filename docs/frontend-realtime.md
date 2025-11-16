# Frontend Realtime Bids — Quick Checklist

This file contains a concise, copy-paste friendly checklist for front-end developers to integrate realtime bidding (listening to `new.bid` on `auction.{auctionId}`) with the backend you described.

1) Install packages

PowerShell (project root):

```
npm install laravel-echo socket.io-client
# or, if using Pusher service:
# npm install pusher-js
```

2) Environment variables (.env.local)

Add these keys (adjust values for your infra):

```
# For Echo + socket.io
NEXT_PUBLIC_ECHO_HOST=https://backend.motorssooq.com
NEXT_PUBLIC_ECHO_PORT=6001
NEXT_PUBLIC_ECHO_FORCE_TLS=true

# Or, for Pusher service
NEXT_PUBLIC_PUSHER_KEY=your-pusher-key
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
NEXT_PUBLIC_PUSHER_FORCE_TLS=true
```

If the backend exposes port 6001 with TLS, set host to `https://backend:6001` and `NEXT_PUBLIC_ECHO_PORT=6001`.

3) Client init (client-only file)

Create a client-only hook that initializes Echo/socket.io dynamically to avoid SSR errors. Example file: `src/hooks/useLiveAuction.js` (or reuse `src/hooks/useRealtime.js` in this repo).

Example usage pattern (already provided in code base):

- Dynamically import `laravel-echo` and `socket.io-client` inside a `useEffect`.
- Create Echo with `broadcaster: 'socket.io'` and a `socket` client instance.
- Subscribe to channel `auction.{auctionId}` and listen for event `new.bid`.
- Clean up (leave channel) on unmount.

4) How to use the hook in a component

In your auction detail component (client side):

- Call the hook with `auctionId` and an `onBid(payload)` handler.
- Update `current_price` from `payload.bid_amount`.
- Increment or set `bids_count` (prefer authoritative `payload.bids_count` if provided).
- Optionally fetch `GET /api/auctions/{id}/bids` for authoritative history.

5) API actions frontend must call

- Place a bid:
  - POST `/api/auctions/{id}/bid`
  - Body: `{ "bid_amount": 1234.00 }`
  - Header: `Authorization: Bearer <token>`

- Bid now:
  - POST `/api/auctions/{id}/bid-now`
  - No body. Header: `Authorization`

- Get live list / details:
  - GET `/api/auctions/live` (returns current_price, sub_images, remaining_time, bids_count)
  - GET `/api/auctions/{id}/bids` (bidding history)

6) What to update on `new.bid`

- Set displayed price to `payload.bid_amount`.
- Optionally increment local `bids_count` (or set from `payload.bids_count`).
- Show a short toast/highlight: `${payload.bidder_name} bid ${payload.bid_amount}`.
- For authoritative ordering call `/api/auctions/{id}/bids`.

7) Auth & private channels

- If channels are private, Echo must POST to `/broadcasting/auth` with Authorization header.
- Ensure token is valid and CORS allows your front origin.
- If channels are public, no auth required.

8) CORS & backend prerequisites (ask backend admin)

- Allow frontend origin in CORS for API and `/broadcasting/auth`.
- If using Nginx, proxy `/socket.io/` to the websocket server and terminate TLS at nginx so the front connects via `wss://`.

9) Resilience & UX

- Show offline indicator on socket disconnect.
- Debounce/disable bid button briefly to avoid duplicate bids.
- On reconnect, re-sync via GET `/api/auctions/{id}` or `/bids`.
- Avoid subscribing to hundreds of channels on listing pages; prefer details-only subscriptions or a single app-level event bus.

10) Quick local test

1. Start frontend: `npm run dev`
2. Open Auction detail page; confirm WebSocket connection in browser devtools.
3. Trigger a server-side test bid (Laravel Tinker):

```php
// tinker example (backend)
LiveAuctionService::broadcastNewBid($auction, $bid);
// or event(new \App\Events\NewBidBroadcast(...))
```

Front should immediately receive the `new.bid` payload and update UI.

11) Event & payload (copy-paste for backend/frontend teams)

- Event name: `new.bid` (listen to `new.bid`)
- Channel: `auction.{auctionId}`
- Payload shape:

```
auction_id: integer
bid_amount: string    # two decimals
bidder_id: integer
bidder_name: string
timestamp: string     # Y-m-d H:i:s
```

12) Next actions I can do for you

- Add a ready-to-drop Next component (current price + bid button) wired to API + realtime.
- Add an app-level `RealtimeProvider` that centralizes Echo and distributes updates via React context.
- Convert the helper to Pusher (pusher-js) or Echo+pusher-js if your infra uses Pusher.

---

هل فهمت حاجه؟
