/**
 * Auto-close auction endpoint - Automatically logs in as admin and closes auction
 * Used for automatic auction ending when timers expire
 * This endpoint handles authentication and auction closing automatically
 */
export async function PATCH(req, { params }) {
  const { auctionId } = await params;

  try {
    // Step 1: Login as admin to get fresh token
    const loginResponse = await fetch('https://backend.motorssooq.com/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'azsystems@ajwaaalsallmah.com',
        password: 'Aa123456789'
      }),
    });

    if (!loginResponse.ok) {
      throw new Error(`Admin login failed: ${loginResponse.status}`);
    }

    const loginData = await loginResponse.json();
    const adminToken = loginData.token;

    if (!adminToken) {
      throw new Error('No token received from admin login');
    }

    // Step 2: Close the auction using the fresh admin token
    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/close`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`,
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
    console.error("Auto-close auction error:", error);
    return Response.json({
      success: false,
      message: "Internal server error during auto-close",
      error: error.message
    }, { status: 500 });
  }
}

// Also accept POST method for compatibility
export async function POST(req, { params }) {
  const { auctionId } = await params;

  try {
    // Step 1: Login as admin to get fresh token
    const loginResponse = await fetch('https://backend.motorssooq.com/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'azsystems@ajwaaalsallmah.com',
        password: 'Aa123456789'
      }),
    });

    if (!loginResponse.ok) {
      throw new Error(`Admin login failed: ${loginResponse.status}`);
    }

    const loginData = await loginResponse.json();
    const adminToken = loginData.token;

    if (!adminToken) {
      throw new Error('No token received from admin login');
    }

    // Step 2: Close the auction using the fresh admin token
    const response = await fetch(
      `https://backend.motorssooq.com/api/auctions/${auctionId}/close`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`,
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
    console.error("Auto-close auction error (POST):", error);
    return Response.json({
      success: false,
      message: "Internal server error during auto-close",
      error: error.message
    }, { status: 500 });
  }
}