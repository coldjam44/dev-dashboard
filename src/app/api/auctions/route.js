export async function GET(req) {
  try {
    // forward authorization header if present so backend can return user-specific data
    const auth = req.headers.get("authorization");

    // preserve any query string from the incoming request
    const incomingUrl = new URL(req.url);
    let backendUrl = "https://backend.motorssooq.com/api/auctions/";
    const search = incomingUrl.searchParams.toString();
    if (search) backendUrl += `?${search}`;

    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: auth } : {}),
      },
    });

    const contentType = response.headers.get("content-type") || "";
    if (!response.ok) {
      const text = await response.text();
      // return backend message or generic
      return Response.json({ success: false, message: text || "Failed to fetch auctions" }, { status: response.status });
    }

    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    }

    // unexpected non-json response
    const text = await response.text();
    return Response.json({ success: false, message: text }, { status: response.status });
  } catch (error) {
    console.error("/api/auctions proxy error:", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    // forward authorization header if present
    const auth = req.headers.get("authorization");

    // Get the request body
    const body = await req.json();

    const response = await fetch("https://backend.motorssooq.com/api/auctions/", {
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
      return Response.json({ success: false, message: text || "Failed to create auction" }, { status: response.status });
    }

    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    }

    // unexpected non-json response
    const text = await response.text();
    return Response.json({ success: false, message: text }, { status: response.status });
  } catch (error) {
    console.error("/api/auctions POST proxy error:", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}