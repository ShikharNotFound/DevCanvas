import PillNav from './PillNav';


import type { CSSProperties } from 'react';

const headerStyle: CSSProperties = {
  position: 'fixed',
  zIndex: 10,
  top: 24,
  left: 'clamp(12px, 2vw, 32px)',
  right: 'clamp(12px, 2vw, 32px)',
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: 'clamp(8px, 2vw, 28px)'
};

const common = {
  itemStyle: 'plain',
  hoverEffect: 'fill',
  indicator: 'dot',
  layout: 'joined',
  surface: 'glass',
  size: 'md',
  bounce: 0.3,
  stretch: 0.5,
  intro: true
}as const;

export default function Navbar() {
  return (
    <header style={headerStyle}>
      <div style={{ justifySelf: 'start' }}>
        <PillNav
          {...common}
          logo="/globe.svg"
          logoAlt="DevCanvas"
          items={[]}
          collapse="never"
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', minWidth: 0 }}>
        <PillNav
          {...common}
          items={[
            { label: 'Home', href: '/' },
            { label: 'Journey', href: '/journey' },
            { label: 'Features', href: '/features' },
            { label: 'About', href: '/about' }
          ]}
          activeHref="/"
          collapse="auto"
        />
      </div>

      <div style={{ justifySelf: 'end' }}>
        <PillNav
          {...common}
          items={[
            { label: 'Log in', href: '/login' },
            { label: 'Sign up', href: '/signup' }
          ]}
          activeHref="/"
          collapse="never"
          ariaLabel="Account"
        />
      </div>
    </header>
  );
}