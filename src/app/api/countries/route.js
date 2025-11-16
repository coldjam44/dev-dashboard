export async function GET(req) {
  try {
    const auth = req.headers.get("authorization");

    const incomingUrl = new URL(req.url);
    let backendUrl = "https://backend.motorssooq.com/api/countries";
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
      return Response.json({ success: false, message: text || "Failed to fetch countries" }, { status: response.status });
    }

    if (contentType.includes("application/json")) {
      const data = await response.json();
      return Response.json(data, { status: response.status });
    }

    const text = await response.text();
    return Response.json({ success: false, message: text }, { status: response.status });
  } catch (error) {
    console.error("/api/countries proxy error:", error);
    return Response.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
