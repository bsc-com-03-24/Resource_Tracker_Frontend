import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ actorId: string }> },
) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured." },
      { status: 503 },
    );
  }

  const { actorId } = await params;
  if (!/^\d+$/.test(actorId) || Number(actorId) < 1) {
    return NextResponse.json(
      { message: "Actor ID must be a positive integer." },
      { status: 400 },
    );
  }

  const accessToken = (await cookies()).get("accessToken")?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 },
    );
  }

  try {
    const queryString = request.nextUrl.searchParams.toString();
    const response = await fetch(
      `${apiUrl}/api/v1/audit/actors/${encodeURIComponent(actorId)}${queryString ? `?${queryString}` : ""}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );
    const body = await response.text();

    return new NextResponse(body || null, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to communicate with the backend." },
      { status: 502 },
    );
  }
}
