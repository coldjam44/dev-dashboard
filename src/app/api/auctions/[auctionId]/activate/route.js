export async function POST(req, { params }) {
  // `params` can be async in Next.js route handlers — await it before use
  const { auctionId } = await params;

  try {
    // forward the authorization header if present
    const auth = req.headers.get("authorization");

    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/activate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(auth ? { Authorization: auth } : {}),
        },
        // forward body if any
        body: await req.text(),
      }
    );
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    } else {
      const text = await response.text();
      // return text as message
      return Response.json({ success: response.ok, message: text }, { status: response.status });
    }
  } catch (error) {
    console.error("Activate auction proxy error:", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  const { auctionId } = await params;

  try {
    const auth = req.headers.get("authorization");

    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/activate`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(auth ? { Authorization: auth } : {}),
        },
        body: await req.text(),
      }
    );

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    } else {
      const text = await response.text();
      return Response.json({ success: response.ok, message: text }, { status: response.status });
    }
  } catch (error) {
    console.error("Activate auction proxy error (PATCH):", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
