'use client';
import './HeroSection.css';
import SpecularButton from './SpecularButton'

export default function HeroSection() {
  return (
    <section className="hs-hero" aria-labelledby="hero-title">
      <main className="hs-content">
        <h1 id="hero-title" className="hs-title">
          Describe a product. Watch an AI engineering team <em>build it.</em>
          <span className="hs-caret" aria-hidden="true" />
        </h1>

        <p className="hs-subtitle">A sentence in, a working app out.</p>

        <div className="hs-prompt">
          <input
            className="hs-input"
            type="text"
            placeholder="A task manager with auth and dark mode..."
            aria-label="Describe your product"
          />


<SpecularButton
  size="md"
  radius={35}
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
  onClick={() => console.log('clicked')}
>
  Build
</SpecularButton>
        </div>

        <div className="hs-chips" role="group" aria-label="Team roles">
          <button className="hs-chip" type="button" aria-pressed="false"><i />PM</button>
          <button className="hs-chip" type="button" aria-pressed="false"><i />Architect</button>
          <button className="hs-chip" type="button" aria-pressed="false"><i />Developer</button>
          <button className="hs-chip" type="button" aria-pressed="false"><i />QA</button>
          <button className="hs-chip" type="button" aria-pressed="false"><i />DevOps</button>
        </div>
      </main>

      
    </section>
  );
}