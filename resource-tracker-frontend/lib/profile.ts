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
  const value = record(result);
  const nullableStrings = ['middleName', 'position', 'phone', 'address', 'title'];
  if (
    typeof value.id !== 'number' || typeof value.username !== 'string' || typeof value.email !== 'string' ||
    typeof value.fullName !== 'string' || typeof value.firstName !== 'string' || typeof value.lastName !== 'string' ||
    typeof value.role !== 'string' || typeof value.active !== 'boolean' || (value.teams !== undefined && !Array.isArray(value.teams)) ||
    nullableStrings.some((key) => value[key] !== undefined && value[key] !== null && typeof value[key] !== 'string') ||
    !(value.department === undefined || value.department === null || (typeof value.department === 'object' && typeof (value.department as Record<string, unknown>).id === 'number' && typeof (value.department as Record<string, unknown>).name === 'string')) ||
    (Array.isArray(value.teams) && value.teams.some((team: unknown) => typeof team !== 'object' || team === null || typeof (team as Record<string, unknown>).id !== 'number' || typeof (team as Record<string, unknown>).name !== 'string'))
  ) throw new Error('The backend returned an invalid profile response.');
  return {
    firstName: value.firstName,
    middleName: field(value, 'middleName'),
    lastName: value.lastName,
    username: value.username,
    role: value.role,
    position: field(value, 'position'),
    phoneNumber: field(value, 'phone'),
    address: field(value, 'address'),
    title: field(value, 'title'),
  };
}

export async function getProfile(): Promise<Profile> {
  return parseProfile(await request<unknown>('/api/v1/auth/me'));
}

export async function saveProfile(profile: ProfileUpdate): Promise<Profile> {
  const result = await request<unknown>('/api/v1/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({
      firstName: profile.firstName,
      middleName: profile.middleName,
      lastName: profile.lastName,
      position: profile.position,
      phone: profile.phoneNumber,
      address: profile.address,
      title: profile.title,
    }),
  });
  // Some APIs return 204 after a successful update. Read the profile again so
  // the UI reflects the persisted backend representation in either case.
  return parseProfile(result);
}
