'use client';

import { useEffect, useState, type FocusEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  EMAIL_RE,
  MIN_PASSWORD,
  ERROR_RECOVER_MS,
  PROGRESS_FULL_AT,
  getCharacterMode,
  type Field,
  type Mode,
  type Status,
  type Tab,
} from './constants';

// How long the "success" animation plays before we navigate away.
const REDIRECT_DELAY_MS = 800;

export interface AuthFormApi {
  tab: Tab;
  name: string;
  email: string;
  password: string;
  show: boolean;
  remember: boolean;
  status: Status;
  error: string;
  mode: Mode;
  progress: number;
  setTab: (t: Tab) => void;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  setShow: (v: boolean) => void;
  setRemember: (v: boolean) => void;
  setFocus: (f: Field) => void;
  onBlurField: (e: FocusEvent<HTMLDivElement>) => void;
  onSubmit: (e: FormEvent) => Promise<void>;
}

export function useAuthForm(initialTab: Tab = 'login'): AuthFormApi {
  const router = useRouter();

  const [tab, setTabState] = useState<Tab>(initialTab);
  const [name, setNameState] = useState('');
  const [email, setEmailState] = useState('');
  const [password, setPasswordState] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [focus, setFocus] = useState<Field>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  // The characters recover automatically after showing an error.
  useEffect(() => {
    if (status !== 'error') return;
    const t = setTimeout(() => setStatus('idle'), ERROR_RECOVER_MS);
    return () => clearTimeout(t);
  }, [status]);

  const edited = () => { setError(''); setStatus('idle'); };
  const fail = (msg: string) => { setError(msg); setStatus('error'); };

  const setName = (v: string) => { setNameState(v); edited(); };
  const setEmail = (v: string) => { setEmailState(v); edited(); };
  const setPassword = (v: string) => { setPasswordState(v); edited(); };
  const setTab = (t: Tab) => { setTabState(t); setStatus('idle'); setError(''); };

  // Focus on a field should survive clicks on inner buttons (e.g. show-password).
  const onBlurField = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;
    if (tab === 'signup' && !name.trim()) return fail('Enter your name.');
    if (!EMAIL_RE.test(email)) return fail('Enter a valid email address.');
    if (password.length < MIN_PASSWORD) return fail(`Password must be at least ${MIN_PASSWORD} characters.`);

    setError('');
    setStatus('loading');

    try {
      // Tab is 'login' | 'signup'; the API routes are /api/login and /api/register.
      const endpoint = tab === 'login' ? 'login' : 'register';
      const payload =
        tab === 'login'
          ? { email: email.trim(), password }
          : { email: email.trim(), password, full_name: name.trim() };

      const res = await fetch(`/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return fail(typeof data.detail === 'string' ? data.detail : 'Something went wrong. Try again.');
      }
    } catch {
      return fail('Cannot reach the server. Try again.');
    }

    setStatus('success');
    setTimeout(() => {
      router.push('/dashboard');
      router.refresh();
    }, REDIRECT_DELAY_MS);
  };

  const mode = getCharacterMode(status, focus, show);

  // Only "email-like" focus advances the gaze; password/idle keep it pinned.
  const typed =
    focus === 'name' ? name.length
    : focus === 'email' ? email.length
    : 0;
  const progress = Math.min(typed / PROGRESS_FULL_AT, 1);

  return {
    tab, name, email, password, show, remember, status, error, mode, progress,
    setTab, setName, setEmail, setPassword, setShow, setRemember, setFocus, onBlurField, onSubmit,
  };
}
