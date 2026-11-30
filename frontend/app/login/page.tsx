import type { Metadata } from 'next';
import { LoginView } from './LoginView';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Sign in to pick up where your team left off.',
};

export default function LoginPage() {
  return (
  <>
      <LoginView />
    </>
  );
}