export async function POST(req) {
  try {
    const auth = req.headers.get("authorization");

    // Try to reuse an existing auction's data to satisfy validation rules.
    // Fetch one existing auction and its full-details to copy required fields.
    let sample = null;
    try {
      const listRes = await fetch(
        "https://backend.motorssooq.com/api/auctions?per_page=1",
        {
          method: "GET",
          headers: {
            ...(auth ? { Authorization: auth } : {}),
            "Content-Type": "application/json",
          },
        }
      );
      if (listRes.ok) {
        const listJson = await listRes.json();
        const first = (listJson && listJson.auctions && listJson.auctions.length) ? listJson.auctions[0] : (listJson && listJson.data && listJson.data.auctions && listJson.data.auctions.length ? listJson.data.auctions[0] : null);
        const id = first?.auction_id || first?.id;
        if (id) {
          const detailsRes = await fetch(
            `https://backend.motorssooq.com/api/auctions/${id}/full-details`,
            { headers: { ...(auth ? { Authorization: auth } : {}) } }
          );
          if (detailsRes.ok) {
            const details = await detailsRes.json();
            sample = details?.page_data || details;
          }
        }
      }
    } catch (err) {
      // ignore — we'll still try a reasonable fallback below
      console.error("create-test: failed to fetch sample auction:", err?.message || err);
    }

    // Build a minimal payload expected by backend. Some Next runtimes may not
    // expose the global FormData; fall back to urlencoded data if needed.
    const now = Date.now();
    let body;
    let fetchHeaders = {
      ...(auth ? { Authorization: auth } : {}),
    };

    if (typeof FormData !== "undefined") {
      const formData = new FormData();

      // Use the exact data provided by the user to satisfy backend validation.
      // These values are taken from the user's request in the conversation.
      const provided = {
        category_id: "1",
        country_id: "13",
        city_id: "8",
        title: "Mercedes-Benz E-Class 2022 - Premium Luxury Sedan",
        description: "Stunning Mercedes-Benz E-Class 2022 in pristine condition. This luxury sedan features leather interior, panoramic sunroof, advanced safety systems, and premium sound system. Perfect for business executives or luxury car enthusiasts. Full service history available.",
        price: "2000",
        phone_number: "01516843223",
        kilometer: "125323",
        address: "New Administrative Capital - Diplomatic Quarter",
        car_model: "662",
        starting_price: "1750000",
        bid_increment: "25000",
        auction_duration_days: "10",
        lot_number: `LOT-${now}`,
        // car options as comma-separated string (Postman example shows similar)
        car_options: "365,366,369,378,382,386,387,396,399,410",
      };

      // append top-level fields
      formData.append("title", provided.title);
      formData.append("description", provided.description);
      formData.append("category_id", provided.category_id);
      formData.append("country_id", provided.country_id);
      formData.append("city_id", provided.city_id);
      formData.append("address", provided.address);
      formData.append("price", provided.price);
      formData.append("starting_price", provided.starting_price);
      formData.append("bid_increment", provided.bid_increment);
      formData.append("auction_duration_days", provided.auction_duration_days);
      formData.append("lot_number", provided.lot_number);
      formData.append("phone_number", provided.phone_number);
      formData.append("kilometer", provided.kilometer);
      formData.append("car_model", provided.car_model);
      formData.append("car_options", provided.car_options);

      // append category fields as fields[index][category_field_id] and fields[index][category_field_value_id]
      const fieldPairs = [
        [1, 251],
        [41, 11818],
        [52, 322],
        [53, 329],
        [54, 335],
        [55, 343],
        [56, 360],
        [57, 413],
        [58, 423],
        [59, 431],
        [60, 444],
        [61, 450],
        [62, 457],
        [63, 460],
      ];
      for (let i = 0; i < fieldPairs.length; i++) {
        const [catFieldId, catFieldValueId] = fieldPairs[i];
        formData.append(`fields[${i}][category_field_id]`, String(catFieldId));
        formData.append(`fields[${i}][category_field_value_id]`, String(catFieldValueId));
      }

      // Instead of relying on sample images (which sometimes fail), use a
      // small fixed set of stable internet images (3-4). These are seeded
      // placeholder images (picsum) so hotlinking is reliable.
      const internetImages = [
        "https://picsum.photos/seed/donald1/1200/800",
        "https://picsum.photos/seed/donald2/1200/800",
        "https://picsum.photos/seed/donald3/1200/800",
        "https://picsum.photos/seed/donald4/1200/800",
      ];

      // Attach the first image as main_image, and the next up to 3 as sub_images[]
      const attachImage = async (url, fieldName, filename) => {
        try {
          const r = await fetch(url);
          if (!r.ok) {
            console.error(`create-test: image fetch failed (${r.status}) for ${url}`);
            return false;
          }
          const ct = r.headers.get("content-type") || "image/jpeg";
          const buf = await r.arrayBuffer();
          const blob = new Blob([buf], { type: ct });
          formData.append(fieldName, blob, filename);
          return true;
        } catch (err) {
          console.error("create-test: failed to fetch/attach image:", err?.message || err, url);
          return false;
        }
      };

      // Try to attach images; if attaching binary fails due to runtime FormData
      // issues, we will fall back later to sending image URLs in JSON form.
      const attachedMain = await attachImage(internetImages[0], "main_image", `main-${now}.jpg`);
      let attachedCount = attachedMain ? 1 : 0;
      for (let i = 1; i < Math.min(internetImages.length, 4); i++) {
        const ok = await attachImage(internetImages[i], "sub_images[]", `sub-${now}-${i}.jpg`);
        if (ok) attachedCount++;
      }

      // If we failed to attach any binary images (possible in some Node runtimes),
      // add fallback fields with image URLs so backend can accept remote images if supported.
      if (attachedCount === 0) {
        formData.append("main_image_url", internetImages[0]);
        formData.append("sub_images_urls[]", internetImages[1]);
        formData.append("sub_images_urls[]", internetImages[2]);
      }
      body = formData;
      // do not set Content-Type so boundary is added automatically
    } else {
      // fallback to application/x-www-form-urlencoded
      const params = new URLSearchParams();
      params.set("title", `Test Auction ${now}`);
      // link to existing ad if backend requires it; using 1 as a safe default
      params.set("ad_id", "1");
      params.set("description", "This is a test auction created from the dashboard UI.");
      params.set("category_id", "1");
      // try to pick a valid country id
      try {
        const countriesRes = await fetch("https://backend.motorssooq.com/api/countries", { headers: { ...(auth ? { Authorization: auth } : {}), Accept: "application/json" } });
        if (countriesRes.ok) {
          const cj = await countriesRes.json();
          const list = cj?.countries || cj?.data || cj;
          if (Array.isArray(list) && list.length) params.set("country_id", String(list[0].id ?? list[0].country_id));
          else params.set("country_id", "1");
        } else {
          params.set("country_id", "1");
        }
      } catch (e) {
        console.error("create-test: failed to fetch countries (fallback):", e?.message || e);
        params.set("country_id", "1");
      }
      params.set("city_id", "1");
      params.set("starting_price", "1000");
      params.set("bid_increment", "50");
      params.set("auction_duration_days", "7");
      params.set("lot_number", `LOT-${now}`);
      body = params.toString();
      fetchHeaders["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8";
    }

    // Send to backend
    const response = await fetch("https://backend.motorssooq.com/api/auctions/create", {
      method: "POST",
      headers: fetchHeaders,
      body,
    });

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    }

    const text = await response.text();
    return Response.json({ success: response.ok, message: text }, { status: response.status });
  } catch (err) {
    console.error("create-test proxy error:", err);
    // In dev, include the error message to help debugging. In prod, avoid leaking stack traces.
    const isDev = process.env.NODE_ENV !== "production";
    const message = isDev ? `${err?.message || "unknown error"}\n${err?.stack || ""}` : "Internal server error";
    return Response.json({ success: false, message }, { status: 500 });
  }
}
