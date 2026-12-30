import type { Metadata } from 'next';
import { LoginView } from '../login/LoginView';

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Create your DevCanvas account.',
};

export default function SignupPage() {
  return <LoginView initialTab="signup" />;
}
