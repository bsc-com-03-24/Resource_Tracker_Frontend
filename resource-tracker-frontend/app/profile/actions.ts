'use server';

import { revalidatePath } from 'next/cache';
import {
  saveProfile,
  setPassword,
  verifyCurrentPassword,
  type Profile,
} from '@/lib/profile';

export type FormState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const data: Profile = {
    name: String(formData.get('name') ?? '').trim(),
    email: String(formData.get('email') ?? '').trim(),
    position: String(formData.get('position') ?? '').trim(),
    address: String(formData.get('address') ?? '').trim(),
    contact: String(formData.get('contact') ?? '').trim(),
  };

  const errors: Record<string, string> = {};
  if (!data.name) errors.name = 'Name is required.';
  if (!EMAIL_RE.test(data.email)) errors.email = 'Enter a valid email address.';
  if (!data.position) errors.position = 'Position is required.';
  if (!data.contact) errors.contact = 'Contact number is required.';

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  await saveProfile(data);
  revalidatePath('/profile');
  return { ok: true, message: 'Profile updated.' };
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const current = String(formData.get('current') ?? '');
  const next = String(formData.get('next') ?? '');
  const confirm = String(formData.get('confirm') ?? '');

  const errors: Record<string, string> = {};
  if (!current) {
    errors.current = 'Enter your current password.';
  } else if (!(await verifyCurrentPassword(current))) {
    errors.current = 'Current password is incorrect.';
  }
  if (next.length < 8) errors.next = 'Use at least 8 characters.';
  if (next && next === current) errors.next = 'Choose a password you have not used here.';
  if (next !== confirm) errors.confirm = 'Passwords do not match.';

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  await setPassword(next);
  return { ok: true, message: 'Password changed.' };
}