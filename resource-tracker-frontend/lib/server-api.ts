import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const ACCESS_TOKEN_COOKIE = 'resource_tracker_access';
export const REFRESH_TOKEN_COOKIE = 'resource_tracker_refresh';

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  accessTokenExpiresIn?: number;
  refreshTokenExpiresIn?: number;
};

const API_BASE_URL =
  process.env.RESOURCE_TRACKER_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:8080';

export function parseTokenPair(value: unknown): TokenPair | null {
  if (typeof value !== 'object' || value === null) return null;

  const record = value as Record<string, unknown>;
  if (
    typeof record.accessToken !== 'string' ||
    typeof record.refreshToken !== 'string' ||
    record.tokenType !== 'Bearer' ||
    typeof record.accessTokenExpiresIn !== 'number' ||
    typeof record.refreshTokenExpiresIn !== 'number'
  ) {
    return null;
  }

  return {
    accessToken: record.accessToken,
    refreshToken: record.refreshToken,
    tokenType: 'Bearer',
    accessTokenExpiresIn: record.accessTokenExpiresIn,
    refreshTokenExpiresIn: record.refreshTokenExpiresIn,
  };
}

export function applyAuthCookies(
  response: NextResponse,
  tokens: TokenPair
): void {
  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.accessTokenExpiresIn ?? 900,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.refreshTokenExpiresIn ?? 604800,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function backendApiUrl(path: string): string {
  return `${API_BASE_URL.replace(/\/+$/, '')}/api/v1/${path}`;
}

function responseHeaders(source: Headers): Headers {
  const headers = new Headers();
  for (const name of ['content-type', 'cache-control', 'x-correlation-id']) {
    const value = source.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

export async function proxyApiRequest(
  request: Request,
  pathSegments: string[]
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const authHeader = request.headers.get('authorization');
  const accessToken = authHeader?.replace(/^Bearer\s+/i, '') ?? cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  const url = new URL(request.url);
  const path = pathSegments.map(encodeURIComponent).join('/');
  const target = `${backendApiUrl(path)}${url.search}`;
  const method = request.method.toUpperCase();
  const body =
    method === 'GET' || method === 'HEAD' ? undefined : await request.text();

  const makeRequest = (token?: string) => {
    const headers = new Headers();
    const contentType = request.headers.get('content-type');
    if (contentType) headers.set('content-type', contentType);
    if (token) headers.set('authorization', `Bearer ${token}`);

    return fetch(target, {
      method,
      headers,
      body,
      cache: 'no-store',
    });
  };

  let upstream: Response;
  try {
    upstream = await makeRequest(accessToken);
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the Resource Tracker API.' },
      { status: 502 }
    );
  }

  let refreshedTokens: TokenPair | null = null;
  let clearCookies = false;

  if (upstream.status === 401 && refreshToken && !path.startsWith('auth/refresh')) {
    let refreshResponse: Response;
    try {
      refreshResponse = await fetch(backendApiUrl('auth/refresh'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
    } catch {
      return NextResponse.json(
        { message: 'Unable to refresh your session with the Resource Tracker API.' },
        { status: 502 }
      );
    }

    if (refreshResponse.ok) {
      const tokens = parseTokenPair(await refreshResponse.json());
      if (!tokens) {
        return NextResponse.json(
          { message: 'The Resource Tracker API returned invalid refresh tokens.' },
          { status: 502 }
        );
      }

      refreshedTokens = tokens;
      try {
        upstream = await makeRequest(tokens.accessToken);
      } catch {
        return NextResponse.json(
          { message: 'Unable to reach the Resource Tracker API.' },
          { status: 502 }
        );
      }
    } else {
      clearCookies = true;
    }
  } else if (upstream.status === 401 && (accessToken || refreshToken)) {
    clearCookies = true;
  }

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders(upstream.headers),
  });

  if (refreshedTokens) applyAuthCookies(response, refreshedTokens);
  if (clearCookies) clearAuthCookies(response);
  return response;
}
