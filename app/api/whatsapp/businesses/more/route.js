import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { nextUrl } = await request.json();
    
    if (!nextUrl) {
      return NextResponse.json(
        { error: "Next URL is required" },
        { status: 400 }
      );
    }

    console.log("Loading more businesses from URL:", nextUrl);

    // First, try the original URL
    let response = await fetch(nextUrl, {
      method: 'GET',
    });

    // If it fails with 400, try to reconstruct with current access token
    if (!response.ok && response.status === 400) {
      console.log("Original URL failed, trying with current access token...");
      
      const currentAccessToken = process.env.FACEBOOK_ACCESS_TOKEN;
      if (currentAccessToken) {
        // Parse the URL to extract the cursor/after parameter
        const url = new URL(nextUrl);
        const afterParam = url.searchParams.get('after');
        const limitParam = url.searchParams.get('limit') || '25';
        
        if (afterParam) {
          // Reconstruct the URL with current access token
          const reconstructedUrl = `https://graph.facebook.com/v19.0/me/businesses?access_token=${currentAccessToken}&limit=${limitParam}&after=${afterParam}`;
          console.log("Trying reconstructed URL:", reconstructedUrl);
          
          response = await fetch(reconstructedUrl, {
            method: 'GET',
          });
        }
      }
    }

    if (!response.ok) {
      // Get the error details from Facebook API
      let errorDetails;
      try {
        errorDetails = await response.json();
        console.error("Facebook API error details:", errorDetails);
      } catch (e) {
        errorDetails = { error: { message: `HTTP ${response.status}` } };
      }
      
      return NextResponse.json(
        { 
          error: `Facebook API error: ${response.status}`,
          details: errorDetails.error?.message || "Unknown error",
          facebookError: errorDetails
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log("More businesses response:", data);
    
    // Check if Facebook returned an error in the response body
    if (data.error) {
      console.error("Facebook API returned error:", data.error);
      return NextResponse.json(
        { 
          error: "Facebook API error",
          details: data.error.message,
          facebookError: data.error
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json({
      businesses: data.data || [],
      paging: data.paging || null,
    });

  } catch (error) {
    console.error("Error loading more businesses:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load more businesses" },
      { status: 500 }
    );
  }
}