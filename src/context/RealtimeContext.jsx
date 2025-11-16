import { createContext } from "react";

// Lightweight context only (no hooks here) so this module is safe to import on server.
const RealtimeContext = createContext({
  subscribeChannel: () => () => {},
  subscribeAuction: () => () => {},
  sendAuctionBid: async () => ({ ok: false, reason: 'not-implemented' }),
  pusher: null,
});

export default RealtimeContext;
