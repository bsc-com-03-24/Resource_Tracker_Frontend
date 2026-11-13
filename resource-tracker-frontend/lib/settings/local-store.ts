// TEMPORARY STAND-IN for the backend. Used only while NEXT_PUBLIC_API_URL is empty.
// Settings are kept in this browser, under the user's id, so one account never
// sees another account's choices. They do not follow a user to another computer.
// Delete this file once the backend stores settings (and the import in api.ts).
import type { SessionUser } from '../useCurrentUser';
import { normalizeSettings, type UserSettings } from './types';

const keyFor = (user: SessionUser) => `resource-tracker:settings:${user.id}`;

export async function localLoad(user: SessionUser): Promise<UserSettings> {
  try {
    const raw = window.localStorage.getItem(keyFor(user));
    return normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeSettings(null);
  }
}

export async function localSave(user: SessionUser, settings: UserSettings): Promise<UserSettings> {
  window.localStorage.setItem(keyFor(user), JSON.stringify(settings));
  window.localStorage.setItem('resource-tracker:theme', settings.theme);
  window.dispatchEvent(new Event('resource-tracker:theme-change'));
  return settings;
}
