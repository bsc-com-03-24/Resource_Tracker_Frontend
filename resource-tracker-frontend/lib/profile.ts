export type Profile = {
  name: string;
  email: string;
  position: string;
  address: string;
  contact: string;
};

// Stub data. Replace these with your database queries.
let profile: Profile = {
  name: 'Lati jay jay',
  email: 'department@demo.com',
  position: 'Department Manager, Engineering',
  address: 'Limbe, Blantyre',
  contact: '+265 991 345 678',
};

export async function getProfile(): Promise<Profile> {
  return profile;
}

export async function saveProfile(data: Profile): Promise<void> {
  profile = data;
}
