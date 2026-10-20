export type Theme = 'light' | 'dark' | 'system';

// Everything a user can set. Notification preferences will be added here
// once the lead confirms the notification sources.
export type UserSettings = {
  theme: Theme;
};

export const DEFAULT_SETTINGS: UserSettings = { theme: 'light' };

export const isTheme = (v: unknown): v is Theme =>
  v === 'light' || v === 'dark' || v === 'system';

// Accepts whatever the backend or storage returns and always gives back valid settings.
export function normalizeSettings(raw: unknown): UserSettings {
  const theme = (raw as { theme?: unknown } | null)?.theme;
  return { theme: isTheme(theme) ? theme : DEFAULT_SETTINGS.theme };
}
