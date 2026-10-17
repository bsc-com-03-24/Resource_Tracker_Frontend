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

let password = 'demo-password';

export async function getProfile(): Promise<Profile> {
  return profile;
}

export async function saveProfile(data: Profile): Promise<void> {
  profile = data;
}

export async function verifyCurrentPassword(input: string): Promise<boolean> {
  // Replace with a bcrypt or argon2 comparison against the stored hash.
  return input === password;
}

export async function setPassword(input: string): Promise<void> {
  // Replace with: store a hash of the input, never the plain text.
  password = input;
}