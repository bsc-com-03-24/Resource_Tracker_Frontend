// The backend contract has no settings endpoint; appearance stays in browser storage.
import type { SessionUser } from '../useCurrentUser';
import { localLoad, localSave } from './local-store';
import { normalizeSettings, type UserSettings } from './types';

export function fetchSettings(user: SessionUser): Promise<UserSettings> {
  return localLoad(user);
}

export function saveSettings(user: SessionUser, settings: UserSettings): Promise<UserSettings> {
  return localSave(user, normalizeSettings(settings));
}
