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

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
let password = 'demo-password';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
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
  return response.json() as Promise<T>;
}

export async function getProfile(): Promise<Profile> {
  const result = await request<{ profile?: Profile } | Profile>('/api/users/me/profile');
  return (result as { profile?: Profile }).profile ?? result as Profile;
}

export async function getProfileTitles(): Promise<string[]> {
  const result = await request<{ titles?: Array<string | { name?: string; title?: string }> } | Array<string | { name?: string; title?: string }>>('/api/titles');
  const titles = Array.isArray(result) ? result : result.titles ?? [];
  return titles.map((item) => typeof item === 'string' ? item : item.name ?? item.title ?? '').filter(Boolean);
}

export async function saveProfile(profile: ProfileUpdate): Promise<Profile> {
  const result = await request<{ profile?: Profile } | Profile>('/api/users/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(profile),
  });
  return (result as { profile?: Profile }).profile ?? result as Profile;
}

// Legacy password screen behavior; profile data itself always comes from the API.
export async function verifyCurrentPassword(input: string): Promise<boolean> {
  return input === password;
}

export async function setPassword(input: string): Promise<void> {
  password = input;
}
