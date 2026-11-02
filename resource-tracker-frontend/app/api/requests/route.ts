
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function getAccessToken() {
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value;
}

async function forwardRequest(
  request: NextRequest,
  method: "GET" | "POST"
) {
  if (!API_URL) {
    return NextResponse.json(
      { message: "Backend URL is not configured." },
      { status: 503 }
    );
  }

  const accessToken = await getAccessToken();

  if (!accessToken) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const query = request.nextUrl.searchParams.toString();
    const url = `${API_URL}/api/v1/requests${query ? `?${query}` : ""}`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    };

    let body: string | undefined;

    if (method === "POST") {
      headers["Content-Type"] = "application/json";
      body = await request.text();
    }

    const backendResponse = await fetch(url, {
      method,
      headers,
      body,
      cache: "no-store",
    });

    const responseBody = await backendResponse.text();

    return new NextResponse(responseBody || null, {
      status: backendResponse.status,
      headers: {
        "Content-Type":
          backendResponse.headers.get("content-type") ??
          "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to reach the backend." },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest) {
  return forwardRequest(request, "GET");
}

export async function POST(request: NextRequest) {
  return forwardRequest(request, "POST");
}
