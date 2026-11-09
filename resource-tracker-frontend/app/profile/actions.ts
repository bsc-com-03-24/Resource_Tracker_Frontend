'use server';

import { revalidatePath } from 'next/cache';
import {
  setPassword,
  verifyCurrentPassword,
} from '@/lib/profile';

export type FormState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
};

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
