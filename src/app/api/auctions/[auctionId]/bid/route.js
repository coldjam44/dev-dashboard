export async function POST(req, { params }) {
  try {
    const resolvedParams = await params;
    const { auctionId } = resolvedParams;

    // forward authorization header if present
    const auth = req.headers.get("authorization");

    // Get the request body
    const body = await req.json();

    const response = await fetch(`https://backend.motorssooq.com/api/auctions/${auctionId}/bid`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify(body),
    });

    const contentType = response.headers.get("content-type") || "";
    if (!response.ok) {
      const text = await response.text();
      // return backend message or generic
      return Response.json({ success: false, message: text || "Failed to place bid" }, { status: response.status });
    }

    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    }

    // unexpected non-json response
    const text = await response.text();
    return Response.json({ success: false, message: text }, { status: response.status });
  } catch (error) {
    console.error(`/api/auctions/${auctionId}/bid proxy error:`, error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}