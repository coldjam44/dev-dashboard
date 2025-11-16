"use client";

import React, { useState, useEffect } from "react";

export default function RealtimeDebugPanel() {
  const [pusherState, setPusherState] = useState(null);
  const [channels, setChannels] = useState([]);
  const [auctionId, setAuctionId] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [bidsCount, setBidsCount] = useState("");

  useEffect(() => {
    const t = setInterval(() => {
      try {
        const p = window.__PUSHER || null;
        const e = window.__ECHO || null;
        if (e && e.connector && e.connector.socket) {
          setPusherState(e.connector.socket.connected ? 'connected' : (e.connector.socket.disconnected ? 'disconnected' : 'connecting'));
        } else if (p && p.connection) {
          setPusherState(p.connection.state);
        } else {
          setPusherState(null);
        }

        // channels
        let ch = [];
        if (e && e.connector && e.connector.channels) {
          try { ch = Object.keys(e.connector.channels); } catch (er) { ch = []; }
        } else if (p && p.channels && p.channels.channels) {
          ch = Object.keys(p.channels.channels);
        }
        setChannels(ch || []);
      } catch (e) {
        setPusherState(null);
        setChannels([]);
      }
    }, 700);
    return () => clearInterval(t);
  }, []);

  const simulate = () => {
    const payload = { auction_id: auctionId || undefined };
    if (bidAmount !== "") payload.bid_amount = isNaN(Number(bidAmount)) ? bidAmount : Number(bidAmount);
    if (bidsCount !== "") payload.bids_count = isNaN(Number(bidsCount)) ? bidsCount : Number(bidsCount);
    window.dispatchEvent(new CustomEvent('local.new.bid', { detail: payload }));
    console.log('RealtimeDebugPanel: dispatched local.new.bid', payload);
  };

  return (
    <div style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 9999, background: 'rgba(255,255,255,0.95)', border: '1px solid #eee', padding: 12, borderRadius: 8, width: 320, boxShadow: '0 6px 18px rgba(0,0,0,0.06)' }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Realtime Debug</div>
      <div style={{ fontSize: 12, marginBottom: 6 }}>Pusher state: <strong>{pusherState || '—'}</strong></div>
      <div style={{ fontSize: 12, marginBottom: 6 }}>Subscribed channels: <small>{channels.length}</small></div>
      <div style={{ fontSize: 12, marginBottom: 8, maxHeight: 80, overflow: 'auto' }}>{channels.map(c => <div key={c} style={{ fontSize: 11 }}>{c}</div>)}</div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input placeholder="auction id" value={auctionId} onChange={(e) => setAuctionId(e.target.value)} style={{ flex: 1, padding: 6 }} />
        <input placeholder="bid" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} style={{ width: 80, padding: 6 }} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input placeholder="bids_count" value={bidsCount} onChange={(e) => setBidsCount(e.target.value)} style={{ width: 120, padding: 6 }} />
        <button onClick={simulate} style={{ padding: '6px 8px', background: '#0b74ff', color: '#fff', border: 'none', borderRadius: 6 }}>Simulate</button>
      </div>
      <div style={{ fontSize: 11, color: '#666' }}>Simulates <code>new.bid</code> for cards via a local event when backend events are unavailable.</div>
    </div>
  );
}
