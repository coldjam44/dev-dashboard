export async function PATCH(req, { params }) {
  const { auctionId } = await params;

  try {
    const auth = req.headers.get("authorization");

    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/close`,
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
    console.error("Close auction proxy error:", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

// also accept POST in case backend expects POST for closing
export async function POST(req, { params }) {
  const { auctionId } = await params;

  try {
    const auth = req.headers.get("authorization");

    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/close`,
      {
        method: "POST",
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
    console.error("Close auction proxy error (POST):", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
