"use client";

import React, { useState, useEffect, useRef, useContext } from "react";
import LiveAuctionCard from "@/components/auctions/LiveAuctionCard";
import RealtimeDebugPanel from "@/components/RealtimeDebugPanel";
import objectToFormData from "@/utils/objToFormData";
import RealtimeContext from "@/context/RealtimeContext";

export default function RegisterTestPage() {
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState("");
  const base = process.env.NEXT_PUBLIC_BASE_URL || "";

  const [testUsers, setTestUsers] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [authData, setAuthData] = useState(null);
  const [auctionLog, setAuctionLog] = useState("");
  const [auctionPayload, setAuctionPayload] = useState(null);
  const [mainImage, setMainImage] = useState(null);
  const [subImages, setSubImages] = useState([]);
  const [liveAuctions, setLiveAuctions] = useState([]);
  const [nowTick, setNowTick] = useState(Date.now());
  const mainImageRef = useRef(null);
  const subImagesRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("testUsers") || "[]");
      setTestUsers(Array.isArray(saved) ? saved : []);
      if (saved && saved.length) setSelectedIndex(0);
    } catch (e) {
      setTestUsers([]);
    }
    try {
      const a = JSON.parse(localStorage.getItem("authData") || "null");
      setAuthData(a);
    } catch (e) {
      setAuthData(null);
    }
  }, []);

  // Try to obtain live auctions via realtime first (minimal HTTP fallback)
  const { subscribeChannel, socket } = useContext(RealtimeContext);

  useEffect(() => {
    let unsubFns = [];
    let didReceiveRealtimeSnapshot = false;

    // handler when server pushes a full snapshot or incremental update
    const handleSnapshot = (payload) => {
      try {
        if (!payload) return;
        // payload can be { data: [...] } or an array
        const list = Array.isArray(payload) ? payload : (payload.data || payload.auctions || []);
        if (!Array.isArray(list) || list.length === 0) return;
        const enriched = list.map((it) => {
          const maybe = it?.remaining_time || it?.page_data?.auction_info?.remaining_time || null;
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
          }
          return { ...it, __fetched_at: Date.now(), __initial_total_seconds: Number(total_seconds || 0) };
        });
        setLiveAuctions(enriched);
        appendAuctionLog(`Realtime snapshot loaded ${enriched.length} auctions.`);
        didReceiveRealtimeSnapshot = true;
      } catch (e) {
        // ignore
      }
    };

    // Subscribe to a generic 'auctions' channel for snapshot and incremental updates.
    try {
      // common event names to listen for (server may use one of these)
      const events = ['auctions.snapshot', 'auctions.snapshot.response', 'auctions.update', 'auction.created', 'auction.updated', 'auction.deleted'];
      events.forEach((ev) => {
        const unsub = subscribeChannel && subscribeChannel('auctions', ev, handleSnapshot);
        if (typeof unsub === 'function') unsubFns.push(unsub);
      });
    } catch (e) {
      // ignore subscribe failures
    }

    // If socket supports emit with ack, request a snapshot actively (some backends implement this pattern)
    let snapshotRequested = false;
    if (socket && typeof socket.emit === 'function') {
      snapshotRequested = true;
      try {
        // try a couple of common request event names
        const reqNames = ['auctions.snapshot.request', 'auctions.request', 'auctions.list.request'];
        let called = false;
        const tryEmit = (name) => {
          try {
            socket.emit(name, {}, (ack) => {
              if (ack) handleSnapshot(ack);
              called = true;
            });
          } catch (err) {
            // ignore
          }
        };
        reqNames.forEach(tryEmit);

        // also set a short timeout — if no snapshot arrives, fall back to HTTP fetch
        setTimeout(() => {
          if (!didReceiveRealtimeSnapshot) {
            appendAuctionLog('Realtime snapshot not received, falling back to HTTP fetch.');
            fetchLiveAuctions();
          }
        }, 2000);
      } catch (e) {
        // emit failed — fall back
        fetchLiveAuctions();
      }
    } else {
      // no socket available — stay with HTTP polling
      // if subscription handlers didn't deliver quickly, ensure initial fetch
      setTimeout(() => {
        if (!didReceiveRealtimeSnapshot) fetchLiveAuctions();
      }, 500);
    }

    return () => {
      try { unsubFns.forEach((u) => typeof u === 'function' && u()); } catch (e) {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribeChannel, socket]);

  const append = (line) => setLog((s) => (s ? s + "\n" + line : line));

  const persistTestUsers = (users) => {
    setTestUsers(users);
    localStorage.setItem("testUsers", JSON.stringify(users));
    if (users.length === 0) setSelectedIndex(-1);
    else if (selectedIndex >= users.length) setSelectedIndex(users.length - 1);
  };

  const appendAuctionLog = (line) => setAuctionLog((s) => (s ? s + "\n" + line : line));

  const fillSampleAuction = () => {
    const sample = {
      category_id: 1,
      country_id: 13,
      city_id: 8,
      fields: [
        { category_field_id: 1, category_field_value_id: 251 },
        { category_field_id: 41, category_field_value_id: 11818 },
        { category_field_id: 52, category_field_value_id: 322 },
        { category_field_id: 53, category_field_value_id: 329 },
        { category_field_id: 54, category_field_value_id: 335 },
        { category_field_id: 55, category_field_value_id: 343 },
        { category_field_id: 56, category_field_value_id: 360 },
        { category_field_id: 57, category_field_value_id: 413 },
        { category_field_id: 58, category_field_value_id: 423 },
        { category_field_id: 59, category_field_value_id: 431 },
        { category_field_id: 60, category_field_value_id: 444 },
        { category_field_id: 61, category_field_value_id: 450 },
        { category_field_id: 62, category_field_value_id: 457 },
        { category_field_id: 63, category_field_value_id: 460 },
      ],
      title: "Mercedes-Benz E-Class 2022 - Premium Luxury Sedan",
      description:
        "Stunning Mercedes-Benz E-Class 2022 in pristine condition. This luxury sedan features leather interior, panoramic sunroof, advanced safety systems, and premium sound system. Perfect for business executives or luxury car enthusiasts. Full service history available.",
      price: 2000,
      phone_number: "01516843223",
      kilometer: 125323,
      address: "New Administrative Capital - Diplomatic Quarter",
      car_model: 662,
      car_options: "365,366,369,378,382,386,387,396,399,410",
      starting_price: 1750000,
      bid_increment: 25000,
      auction_duration_days: 10,
    };
    setAuctionPayload(sample);
    setAuctionLog("");
    appendAuctionLog("Sample auction loaded into form.");
  };

  const createAuction = async () => {
    if (!authData || !authData.token) {
      appendAuctionLog("Not logged in. Please login first.");
      return;
    }
    if (!auctionPayload) {
      appendAuctionLog("No payload. Click 'Fill sample' first or fill the form.");
      return;
    }
    try {
      appendAuctionLog("Building FormData...");
      const fd = objectToFormData(auctionPayload);
      // Attach main image and sub images if provided
      if (mainImage instanceof File) {
        fd.append("main_image", mainImage);
      }
      if (Array.isArray(subImages) && subImages.length) {
        // backend often expects images[] for multiple uploads
        subImages.forEach((f) => {
          if (f instanceof File) fd.append("images[]", f);
        });
      }
      appendAuctionLog("Sending POST to /auctions/create...");
      const res = await fetch((base || "") + "/auctions/create", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authData.token}`,
        },
        body: fd,
      });
      const ct = res.headers.get("content-type") || "";
      let body;
      if (ct.includes("application/json")) body = await res.json();
      else body = await res.text();
      appendAuctionLog(`Status: ${res.status}`);
      appendAuctionLog(JSON.stringify(body, null, 2));
      if (!res.ok) throw new Error("Create auction failed");
    } catch (err) {
      appendAuctionLog("ERROR: " + (err.message || err));
    }
  };

  const fetchLiveAuctions = async () => {
    try {
      appendAuctionLog("Fetching live auctions...");
      const res = await fetch((base || "") + "/auctions/active");
      const ct = res.headers.get("content-type") || "";
      let body;
      if (ct.includes("application/json")) body = await res.json();
      else body = await res.text();
      if (res.ok && body && body.data) {
        // attach fetched timestamp and initial total_seconds when possible for client-side countdown
        const enriched = body.data.map((it) => {
          const maybe = it?.remaining_time || it?.page_data?.auction_info?.remaining_time || null;
          let total_seconds = null;
          if (maybe && typeof maybe === 'object') {
            if (typeof maybe.total_seconds !== 'undefined') total_seconds = Number(maybe.total_seconds || 0);
            else {
              // compute from days/hours/minutes/seconds if present
              const d = Number(maybe.days || 0);
              const h = Number(maybe.hours || 0);
              const m = Number(maybe.minutes || 0);
              const s = Number(maybe.seconds || 0);
              total_seconds = d * 86400 + h * 3600 + m * 60 + s;
            }
          }
          return { ...it, __fetched_at: Date.now(), __initial_total_seconds: Number(total_seconds || 0) };
        });
        setLiveAuctions(enriched);
        appendAuctionLog(`Loaded ${enriched.length} live auctions.`);
      } else if (res.ok && Array.isArray(body)) {
        const enriched = body.map((it) => {
          const maybe = it?.remaining_time || it?.page_data?.auction_info?.remaining_time || null;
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
          }
          return { ...it, __fetched_at: Date.now(), __initial_total_seconds: Number(total_seconds || 0) };
        });
        setLiveAuctions(enriched);
        appendAuctionLog(`Loaded ${enriched.length} live auctions.`);
      } else {
        appendAuctionLog(`Live auctions fetch returned ${res.status}`);
      }
    } catch (err) {
      appendAuctionLog("ERROR fetching live auctions: " + (err.message || err));
    }
  };

  // auto-refresh live auctions every 5 seconds and tick every 1s for countdown
  useEffect(() => {
    // initial fetch
    fetchLiveAuctions();
    const poll = setInterval(() => fetchLiveAuctions(), 5000);
    const tick = setInterval(() => setNowTick(Date.now()), 1000);
    // listen for cross-tab/local updates from AuctionDetailsClient (fallback when realtime is not available)
    const onStorage = (e) => {
      try {
        if (!e?.key) return;
        if (e.key === 'lastBidAt' || /^auction_\d+_updated$/.test(e.key)) {
          // refresh list or selectively update later
          fetchLiveAuctions();
        }
      } catch (err) {
        // ignore
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      window.removeEventListener('storage', onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createAndLogin = async () => {
    setBusy(true);
    setLog("");

  // Generate a unique test user
  const timestamp = Date.now();
  const password = `Test-` + Math.random().toString(36).slice(2, 10) + "A1!";
  // Backend requires first_name, last_name and phone_number
  const first_name = `TestFirst${String(timestamp).slice(-4)}`;
  const last_name = `TestLast${String(timestamp).slice(-4)}`;
  // Make a more human-friendly email: first.last.####@example.com
  const localPart = `${first_name.toLowerCase().replace(/[^a-z0-9]/g,"")}.${last_name.toLowerCase().replace(/[^a-z0-9]/g,"")}.${String(timestamp).slice(-4)}`;
  const email = `${localPart}@example.com`;
    const phone_number = "+9665" + Math.floor(1000000 + Math.random() * 8999999).toString();
    const name = `${first_name} ${last_name}`;

    try {
      append(`Registering user: ${email}`);
      const regPayload = {
        name,
        email,
        password,
        password_confirmation: password,
        // include required fields expected by backend
        first_name,
        last_name,
        phone_number,
      };

      append(`Payload: ${JSON.stringify(regPayload)}`);

      const regRes = await fetch((base || "") + "/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(regPayload),
      });

      const contentType = regRes.headers.get("content-type") || "";
      let regBody;
      if (contentType.includes("application/json")) {
        regBody = await regRes.json();
        append(`Register status: ${regRes.status}`);
        append(JSON.stringify(regBody, null, 2));
      } else {
        regBody = await regRes.text();
        append(`Register status: ${regRes.status}`);
        append(regBody);
      }

      if (!regRes.ok) {
        // If backend returned validation errors, include them in the thrown message
        const msg = regBody?.errors ? JSON.stringify(regBody.errors) : regRes.status;
        throw new Error("Register failed: " + msg);
      }

      append("Logging in...");
      const loginRes = await fetch((base || "") + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const loginJson = await loginRes.json().catch(() => null);
      append(`Login status: ${loginRes.status}`);
      append(JSON.stringify(loginJson, null, 2));

      if (!loginRes.ok) throw new Error("Login failed: " + (loginJson?.message || loginRes.status));

      // AuthContext expects { token, ...user }
  const token = loginJson.token;
  const user = loginJson.user || {};
  const newAuthData = { token, ...user };

  // store in localStorage so the app can use it during testing
  localStorage.setItem("authData", JSON.stringify(newAuthData));
  setAuthData(newAuthData);
      append("Saved authData to localStorage as 'authData'.");
      append("Token (first 120 chars): " + token?.slice(0, 120));

      // save created test user credentials for quick-login later
      const newEntry = {
        key: `test-${timestamp}`,
        id: regBody?.user?.id || timestamp,
        name,
        email,
        password,
        created_at: new Date().toISOString(),
      };
      const newList = [newEntry, ...testUsers];
      persistTestUsers(newList);
      append("Saved test user to local test list.");

    } catch (err) {
      append("ERROR: " + (err.message || err));
    } finally {
      setBusy(false);
    }
  };

  const clearStorage = () => {
    localStorage.removeItem("authData");
    setAuthData(null);
    setLog((s) => (s ? s + "\nCleared localStorage 'authData'" : "Cleared localStorage 'authData'"));
  };

  const logoutLocal = () => {
    localStorage.removeItem("authData");
    setAuthData(null);
    append("Logged out (local)");
  };

  const loginAsSelected = async () => {
    if (selectedIndex < 0 || selectedIndex >= testUsers.length) return;
    const u = testUsers[selectedIndex];
    setBusy(true);
    setLog("");
    try {
      append(`Logging in as: ${u.email}`);
      const loginRes = await fetch((base || "") + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: u.email, password: u.password }),
      });
      const loginJson = await loginRes.json().catch(() => null);
      append(`Login status: ${loginRes.status}`);
      append(JSON.stringify(loginJson, null, 2));
      if (!loginRes.ok) throw new Error("Login failed: " + (loginJson?.message || loginRes.status));
  const token = loginJson.token;
  const user = loginJson.user || {};
  const newAuthData = { token, ...user };
  localStorage.setItem("authData", JSON.stringify(newAuthData));
  setAuthData(newAuthData);
  append("Saved authData to localStorage as 'authData'.");
    } catch (err) {
      append("ERROR: " + (err.message || err));
    } finally {
      setBusy(false);
    }
  };

  const removeTestUser = (index) => {
    const copy = [...testUsers];
    const removed = copy.splice(index, 1)[0];
    persistTestUsers(copy);
    append(`Removed test user: ${removed?.email || removed?.key}`);
  };

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "24px auto", fontFamily: 'system-ui,Segoe UI,Roboto,Arial' }}>
      <h1>Test Register & Login</h1>
      <p>This page creates a test user, logs in, and stores the auth info in <code>localStorage</code> for quick testing.</p>

      {authData ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#eef9ff', padding: 12, borderRadius: 8, marginBottom: 12 }}>
          <div>
            <strong>Logged in as</strong>
            <div style={{ fontSize: 13, color: '#222' }}>{authData.first_name || authData.name || authData.email} <span style={{ color: '#666' }}>({authData.email})</span></div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={logoutLocal} style={{ padding: '8px 12px' }}>Logout</button>
            <button onClick={clearStorage} style={{ padding: '8px 12px' }}>Clear saved auth</button>
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <button onClick={createAndLogin} disabled={busy} style={{ padding: '10px 14px', background: '#0b74ff', color: '#fff', border: 'none', borderRadius: 6 }}>
          {busy ? 'Working…' : 'Create test user & login'}
        </button>
        <button onClick={clearStorage} style={{ padding: '10px 14px' }}>Clear saved auth</button>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ marginRight: 6 }}>Saved test users:</label>
          <select value={selectedIndex} onChange={(e) => setSelectedIndex(Number(e.target.value))}>
            <option value={-1}>-- none --</option>
            {testUsers.map((u, idx) => {
              const k = u.key || (u.id ? `test-${u.id}` : `test-${idx}`);
              return (
                <option key={k} value={idx}>{u.email} — {u.name}</option>
              );
            })}
          </select>
          <button onClick={loginAsSelected} disabled={busy || selectedIndex < 0} style={{ padding: '8px 12px' }}>Login as selected</button>
          <button onClick={() => removeTestUser(selectedIndex)} disabled={selectedIndex < 0} style={{ padding: '8px 12px', background: '#ff6b6b', color: '#fff', border: 'none', borderRadius: 6 }}>Remove</button>
        </div>
      </div>

      <h3 style={{ marginTop: 18 }}>Notes</h3>
      <ul>
        <li>Requests are sent to: <code>{base || '[NO NEXT_PUBLIC_BASE_URL set]'}</code></li>
        <li>This is for local testing only — don't deploy to production.</li>
      </ul>

      {/* Ongoing / Live auctions grid (Figma-like) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
        <h3 style={{ margin: 0 }}>Ongoing Auctions</h3>
        <div>
          <button onClick={fetchLiveAuctions} style={{ padding: '8px 12px', marginRight: 12 }}>Refresh</button>
          <button style={{ padding: '8px 12px', border: '1px solid #cfeadf', background: '#fff', borderRadius: 6 }}>See All</button>
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
          {liveAuctions.length === 0 ? (
          <div style={{ gridColumn: '1/-1', color: '#666' }}>No live auctions yet.</div>
        ) : (
          liveAuctions.map((a, idx) => (
            <div key={a?.id ?? a?.key ?? a?.slug ?? `card-${idx}`}>
              {/* Use the dedicated LiveAuctionCard component which subscribes to realtime updates */}
              <LiveAuctionCard auction={a} base={base} nowTick={nowTick} idx={idx} />
            </div>
          ))
        )}
      </div>

  {/* Debug panel (client-only) */}
  <RealtimeDebugPanel />

      {/* Create Auction UI (basic) */}
      <h3 style={{ marginTop: 18 }}>Create Auction (for logged in user)</h3>
      {!authData ? (
        <p style={{ color: '#aa0000' }}>You must be logged in to create an auction. Use the test user flow above.</p>
      ) : (
        <div style={{ border: '1px solid #eee', padding: 12, borderRadius: 8, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <button onClick={fillSampleAuction} style={{ padding: '8px 12px' }}>Fill sample auction</button>
            <button onClick={createAuction} style={{ padding: '8px 12px', background: '#0b74ff', color: '#fff', border: 'none', borderRadius: 6 }}>Create auction</button>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Auction payload (editable JSON)</label>
            <textarea
              value={auctionPayload ? JSON.stringify(auctionPayload, null, 2) : ''}
              onChange={(e) => {
                try {
                  setAuctionPayload(JSON.parse(e.target.value));
                } catch (err) {
                  // ignore JSON errors while typing
                }
              }}
              rows={12}
              style={{ width: '100%', fontFamily: 'monospace', padding: 8 }}
            />
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Main image (single)</label>
            <input ref={mainImageRef} type="file" accept="image/*" onChange={(e) => setMainImage(e.target.files?.[0] || null)} />
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Sub images (multiple)</label>
            <input ref={subImagesRef} type="file" accept="image/*" multiple onChange={(e) => setSubImages(Array.from(e.target.files || []))} />
            <div style={{ marginTop: 8, fontSize: 13, color: '#444' }}>{subImages.length} file(s) selected</div>
          </div>

          <div style={{ marginTop: 8 }}>
            <label style={{ fontSize: 13, color: '#666' }}>Auction response log</label>
            <pre style={{ background: '#fafafa', padding: 8, minHeight: 80 }}>{auctionLog || '---'}</pre>
          </div>
        </div>
      )}

      <h3>Log</h3>
      <pre style={{ background: '#f7f7f8', padding: 12, borderRadius: 6, minHeight: 160, whiteSpace: 'pre-wrap' }}>{log || '---'}</pre>
    </div>
  );
}
