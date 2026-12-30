// app/login/LoginView.tsx
'use client';

import { useRef } from 'react';
import { AuthCard } from './AuthCard';
import { Characters } from './Characters';
import { useAuthForm } from './useAuthForm';
import { useGaze } from './useGaze';
import { DOT, getCaption, type Tab } from './constants';
import './login.css';

export function LoginView({ initialTab }: { initialTab?: Tab }) {
  const auth = useAuthForm(initialTab);
  const stageRef = useRef<HTMLDivElement>(null);
  useGaze(stageRef, auth.mode, auth.progress);

  return (
    <main className="lg-page">
      <div className="lg-left">
        <Characters stageRef={stageRef} mode={auth.mode} />
        <span className="lg-cap" role="status">
          <i style={{ background: DOT[auth.mode] }} />
          {getCaption(auth.mode, auth.tab === 'signup')}
        </span>
      </div>

      <AuthCard {...auth} />
    </main>
  );
}