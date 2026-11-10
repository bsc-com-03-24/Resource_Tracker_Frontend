export type Profile = {
  firstName: string;
  middleName: string;
  lastName: string;
  username: string;
  role: string;
  position: string;
  phoneNumber: string;
  address: string;
  title: string;
};

export type ProfileUpdate = Pick<Profile, 'firstName' | 'middleName' | 'lastName' | 'position' | 'phoneNumber' | 'address' | 'title'>;

export const FALLBACK_PROFILE_TITLES = ['Mr', 'Mrs', 'Miss', 'Ms', 'Dr'];

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      ...init,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (response.status === 401) throw new Error('Your session has expired. Please log in again.');
  if (response.status === 403) throw new Error('You do not have permission to update this profile.');
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? 'Unable to load or save your profile. Try again.');
  }
  if (response.status === 204) return undefined as T;
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
}

function field(source: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) if (typeof source[key] === 'string') return source[key] as string;
  return '';
}

function parseProfile(result: unknown): Profile {
  const root = record(result);
  const value = record(root.profile ?? root.user ?? result);
  const fullName = field(value, 'fullName', 'name').trim().split(/\s+/);
  return {
    firstName: field(value, 'firstName') || fullName[0] || '',
    middleName: field(value, 'middleName'),
    lastName: field(value, 'lastName') || (fullName.length > 1 ? fullName.slice(1).join(' ') : ''),
    username: field(value, 'username'),
    role: field(value, 'role'),
    position: field(value, 'position', 'jobTitle'),
    phoneNumber: field(value, 'phoneNumber', 'contactNumber', 'contact'),
    address: field(value, 'address'),
    title: field(value, 'title', 'honorific'),
  };
}

export async function getProfile(): Promise<Profile> {
  return parseProfile(await request<unknown>('/api/v1/users/me/profile'));
}

export async function getProfileTitles(): Promise<string[]> {
  try {
    const result = await request<unknown>('/api/v1/titles');
    const root = record(result);
    const data = record(root.data);
    const embedded = record(root._embedded);
    const resultBody = record(root.result);
    const titles = Array.isArray(result) ? result
      : Array.isArray(root.titles) ? root.titles
        : Array.isArray(root.titleOptions) ? root.titleOptions
          : Array.isArray(root.content) ? root.content
            : Array.isArray(root.data) ? root.data
              : Array.isArray(data.titles) ? data.titles
                : Array.isArray(data.titleOptions) ? data.titleOptions
                  : Array.isArray(embedded.titles) ? embedded.titles
                    : Array.isArray(resultBody.titles) ? resultBody.titles
                      : [];
    const backendTitles = titles.map((item) => typeof item === 'string'
      ? item.trim()
      : field(record(item), 'name', 'title', 'titleName', 'label', 'value').trim()).filter(Boolean);
    return backendTitles.length ? [...new Set(backendTitles)] : FALLBACK_PROFILE_TITLES;
  } catch {
    // Keep the form usable if this deployment does not expose a title list yet.
    return FALLBACK_PROFILE_TITLES;
  }
}

export async function saveProfile(profile: ProfileUpdate): Promise<Profile> {
  const result = await request<unknown>('/api/v1/users/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(profile),
  });
  // Some APIs return 204 after a successful update. Read the profile again so
  // the UI reflects the persisted backend representation in either case.
  const saved = record(result);
  if (saved.profile || saved.user || 'firstName' in saved || 'username' in saved) return parseProfile(result);
  return getProfile();
}

// Retained for the legacy password form. Profile reads and writes above always
// use the authenticated backend API.
let legacyPassword = 'demo-password';
export async function verifyCurrentPassword(input: string): Promise<boolean> {
  return input === legacyPassword;
}
export async function setPassword(input: string): Promise<void> {
  legacyPassword = input;
}
