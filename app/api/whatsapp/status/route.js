// app/api/whatsapp/status/route.js

import { getConnectedWaba } from "@/lib/whatsapp-state";
export async function GET() {
  try {
    const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;

    if (!accessToken) {
      return Response.json(
        { connected: false, error: "Missing access token in env" },
        { status: 200 }
      );
    }

    // Check if we can access the businesses (this validates the connection)
    const res = await fetch(
      `https://graph.facebook.com/v19.0/me/businesses?access_token=${accessToken}&limit=5`
    );

    const data = await res.json();

    if (data.error) {
      console.error("Meta API error:", data.error);
      return Response.json(
        { connected: false, error: data.error.message },
        { status: 200 }
      );
    }

    // Check for connected WABA
    const connectedWaba = getConnectedWaba();

    // If we get here, the connection is valid
    return Response.json({
      connected: true,
      businesses: data.data || [],
      paging: data.paging || null,
      connectedWaba: connectedWaba
    });

  } catch (err) {
    console.error("Server error:", err);
    return Response.json(
      { connected: false, error: err.message },
      { status: 200 }
    );
  }
}