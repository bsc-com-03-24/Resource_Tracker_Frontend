'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
export type Role = string;
export interface ShellUser {
  name: string;
  email: string;
}

function initials(name: string): string {
  return (
    name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'
  );
}

interface Props {
  user: ShellUser;
  role?: Role;
  onSignOut?: () => void;
}

export default function ProfileMenu({ user, role, onSignOut }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="profile" ref={ref}>
      <Link
        href="/profile"
        className="profile__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(false)}
      >
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="profile__name">{user.name}</span>
      </Link>
    </div>
  );
}
