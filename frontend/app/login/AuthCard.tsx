// app/login/AuthCard.tsx

import type { FocusEvent, FormEvent } from 'react';
import SpecularButton from '../../components/SpecularButton';
import { Icon } from './icons';
import { EMAIL_RE, MIN_PASSWORD, type Field, type Status, type Tab } from './constants';

export interface AuthCardProps {
  tab: Tab;
  name: string;
  email: string;
  password: string;
  show: boolean;
  remember: boolean;
  status: Status;
  error: string;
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

export function AuthCard(props: AuthCardProps) {
  const signup = props.tab === 'signup';
  const loading = props.status === 'loading';
  const invalid = props.status === 'error';
  const successMsg =
    props.status === 'success'
      ? signup ? 'Account created. Redirecting…' : 'You’re in. Redirecting…'
      : '';

  return (
    <section className="lg-card" aria-labelledby="lg-title">
      <div className="lg-tabs" data-tab={props.tab} role="tablist" aria-label="Authentication">
        <span className="lg-ind" />
        <button type="button" role="tab" aria-selected={!signup} onClick={() => props.setTab('login')}>
          Log in
        </button>
        <button type="button" role="tab" aria-selected={signup} onClick={() => props.setTab('signup')}>
          Sign up
        </button>
      </div>

      <h1 id="lg-title" className="lg-title">
        {signup ? 'Create your account' : 'Welcome back'}
      </h1>
      <p className="lg-sub">
        {signup
          ? 'Describe a product and let your AI team build it.'
          : 'Log in to pick up where your team left off.'}
      </p>

      <form onSubmit={props.onSubmit} noValidate>
        {signup && (
          <div className="lg-field" onFocus={() => props.setFocus('name')} onBlur={props.onBlurField}>
            <label htmlFor="lg-name">Full name</label>
            <div className="lg-wrap">
              <Icon name="user" />
              <input
                id="lg-name"
                className="lg-input"
                type="text"
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={props.name}
                onChange={(e) => props.setName(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="lg-field" onFocus={() => props.setFocus('email')} onBlur={props.onBlurField}>
          <label htmlFor="lg-email">Email</label>
          <div className="lg-wrap">
            <Icon name="mail" />
            <input
              id="lg-email"
              className="lg-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={props.email}
              onChange={(e) => props.setEmail(e.target.value)}
              aria-invalid={invalid && !EMAIL_RE.test(props.email)}
            />
          </div>
        </div>

        <div className="lg-field" onFocus={() => props.setFocus('password')} onBlur={props.onBlurField}>
          <label htmlFor="lg-password">Password</label>
          <div className="lg-wrap lg-wrap-pw">
            <Icon name="lock" />
            <input
              id="lg-password"
              className="lg-input"
              type={props.show ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'current-password'}
              placeholder={signup ? `At least ${MIN_PASSWORD} characters` : 'Enter your password'}
              value={props.password}
              onChange={(e) => props.setPassword(e.target.value)}
              aria-invalid={invalid && props.password.length < MIN_PASSWORD}
            />
            <button
              type="button"
              className="lg-eyebtn"
              onClick={() => props.setShow(!props.show)}
              aria-label={props.show ? 'Hide password' : 'Show password'}
              aria-pressed={props.show}
            >
              <Icon name={props.show ? 'eyeOff' : 'eye'} />
            </button>
          </div>
        </div>

        {!signup && (
          <div className="lg-row">
            <label className="lg-check">
              <input
                type="checkbox"
                checked={props.remember}
                onChange={(e) => props.setRemember(e.target.checked)}
              />
              Remember me
            </label>
            <a className="lg-link" href="/forgot-password">Forgot password?</a>
          </div>
        )}

        <p className="lg-msg" role="alert" aria-live="polite">
          {props.error || successMsg}
        </p>

        <SpecularButton
          type="submit"
          className="lg-submit"
          size="lg"
          radius={40}
          tint="#ffffff"
          tintOpacity={1}
          textColor="#18181b"
          lineColor="#7d39ff"
          baseColor="#000000"
          intensity={1}
          idleIntensity={0.35}
          shineSize={14}
          shineFade={40}
          thickness={1.5}
          glow={2}
          followMouse
          proximity={250}
          disabled={loading}
        >
          {loading ? 'One moment…' : signup ? 'Create account' : 'Log in'}
        </SpecularButton>
      </form>

      <div className="lg-or">or</div>

      <button type="button" className="lg-google" disabled title="Not available yet">
        <Icon name="google" />Google sign-in coming soon
      </button>

      <p className="lg-foot">
        {signup ? 'Already have an account? ' : 'New here? '}
        <button
          type="button"
          className="lg-linkbtn"
          onClick={() => props.setTab(signup ? 'login' : 'signup')}
        >
          {signup ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </section>
  );
}