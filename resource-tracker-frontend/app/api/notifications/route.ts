import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function getAuthHeaders() {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    return null;
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

export async function GET(request: NextRequest) {
  if (!API_URL) {
    return NextResponse.json(
      { message: "Backend API URL is not configured." },
      { status: 503 }
    );
  }

  const headers = await getAuthHeaders();

  if (!headers) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 }
    );
  }

  try {
    const query = request.nextUrl.search;
    const response = await fetch(
      `${API_URL}/api/v1/notifications${query}`,
      { headers, cache: "no-store" }
    );

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Could not connect to the notifications service." },
      { status: 502 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!API_URL) {
    return NextResponse.json(
      { message: "Backend API URL is not configured." },
      { status: 503 }
    );
  }

  const headers = await getAuthHeaders();

  if (!headers) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const response = await fetch(`${API_URL}/api/v1/notifications`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Could not update notifications." },
      { status: 502 }
    );
  }
}