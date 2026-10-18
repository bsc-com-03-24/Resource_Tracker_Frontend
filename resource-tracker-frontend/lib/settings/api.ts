// Settings API layer. The Settings page only talks to these two functions.
//
// Proposed backend contract (confirm with the backend team):
//   GET /api/users/me/settings  -> { "theme": "light" | "dark" | "system" }
//   PUT /api/users/me/settings  body { "theme": ... } -> the saved settings
// "me" is the logged-in user, so one account can never read or change another's.
// 401 = not logged in. A new user with nothing saved can return {} (defaults apply).
//
// While NEXT_PUBLIC_API_URL is empty, the browser stand-in in local-store.ts is used.
import type { SessionUser } from '../useCurrentUser';
import { localLoad, localSave } from './local-store';
import { normalizeSettings, type UserSettings } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const USE_LOCAL = API_URL === '';

async function request(init?: RequestInit): Promise<UserSettings> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/users/me/settings`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...init,
    });
  } catch {
    throw new Error("Can’t reach the server. Check your connection and try again.");
  }
  if (res.status === 401) throw new Error('Your session has expired. Please log in again.');
  if (!res.ok) throw new Error('Something went wrong on our side. Try again.');
  return normalizeSettings(await res.json().catch(() => null));
}

export function fetchSettings(user: SessionUser): Promise<UserSettings> {
  if (USE_LOCAL) return localLoad(user);
  return request();
}

export function saveSettings(user: SessionUser, settings: UserSettings): Promise<UserSettings> {
  if (USE_LOCAL) return localSave(user, settings);
  return request({ method: 'PUT', body: JSON.stringify(settings) });
}
