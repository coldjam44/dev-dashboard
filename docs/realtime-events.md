# Realtime events (dev.motorssooq)

This document lists the realtime (broadcast/socket) events the frontend listens to and what each event should contain. It helps backend and frontend teams agree on event names and payload shapes.

## Channel: auction.{id}
The frontend subscribes to the `auction.{id}` channel for updates related to a specific auction.

Common event names (frontend listens to all of these aliases):

- `new.bid`
  - Purpose: A single new bid was created for this auction.
  - Typical payload:
    - `bid_id` or `id`: unique id of the bid
    - `bid_amount` or `amount` or `price`: numeric amount
    - `bidder` or `bidder_name` or `display_name` or `user_name`: human-friendly name
    - `created_at` or `timestamp`: ISO datetime or unix timestamp
    - Optional: `data` or `auction` with nested auction info (e.g. updated current_price)
  - Client behavior: Updates auction price and bid count in listing and detail views immediately.

- `bid.created`, `bid.insert`
  - Alternate names for the same intent (some servers/bridges may use these). Payload is same as `new.bid`.

- `auction.update`, `auction.updated`, `auction.insert`
  - Purpose: Auction-level update (could contain updated `current_price`, `bids` array, or metadata).
  - Typical payload:
    - `auction`: object with `id`, `current_price`, etc.
    - `bids`: optional array of recent bids (useful for initial sync)
  - Client behavior: merge any provided bids into the bid history and update auction fields in-place (no full page reload).

- `auction.extended`
  - Purpose: Auction end time has been extended by admin
  - Typical payload:
    - `auction_id`: the auction ID
    - `new_end_time`: new end time in ISO format
    - `extended_minutes`: number of minutes extended
  - Client behavior: Updates countdown timers and end time display

- `auction.ended`
  - Purpose: Auction has ended
  - Typical payload:
    - `auction_id`: the auction ID
    - `winner`: winner information object
    - `highest_bid`: final bid amount
  - Client behavior: Updates auction status to "ended" and shows winner information

## Channel: auctions (global)
The frontend subscribes to the global `auctions` channel for system-wide auction updates.

- `auctions.snapshot`
  - Purpose: Initial snapshot of all auctions for listing pages
  - Typical payload: Array of auction objects
  - Client behavior: Populates auction listing with initial data

## Client-side expectations

- The client will attempt to apply updates optimistically without forcing a full-page refresh. It merges incoming bids with the existing bid list, deduping by bid id (or generated temporary id when missing).
- If the server includes a nested `auction.current_price`, the client will update the visible price immediately.
- If the client emits a bid (client->server), the server should broadcast the new bid to the same `auction.{id}` channel so other clients receive it.
- Auction listing pages now subscribe to bid events for all visible auctions to maintain real-time price and bid count updates.

## Emit (client -> server)

- `auction.bid` or `client.bid`
  - Used by the frontend to ask the server to place a bid (when socket publish is supported).
  - Payload should contain at least:
    - `auctionId` (or `auction_id`)
    - `bid_amount` or `amount`
    - Authentication token if required (server may prefer socket auth instead)
  - Server should validate and, on success, broadcast the new bid to `auction.{id}`.

## Backwards compatibility notes

- The frontend subscribes to multiple event names to handle different server naming conventions.
- Servers should prefer to include canonical fields: `id` (bid id), `amount` (bid amount), `created_at` (ISO timestamp), and `user` or `bidder_name` for display.

If you need this file exported somewhere else or you want this converted into a JSON contract (OpenAPI-style), tell me and I can add it.
