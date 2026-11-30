import PlasmaWave from '../components/PlasmaWave';
import GradientBlinds from '../components/GradientBlinds';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection'

export default function Home() {
  return (
<>

{/*-------- Background----- */}
<div style={{ position: 'fixed', inset: 0, zIndex: -1, background: '#000' }}>
  <PlasmaWave
    colors={['#7d39ff', '#0500ff']}
    speed={1}
    bend1={1}
    bend2={0.5}
    thickness={0.3}
    glow={0.8}
    core={0.6}
    mouseInteraction={true}
    rotationDeg={14}
    opacity={0.7}
    dpr={2}
  />
</div>

{/* <div style={{position: 'fixed', inset: 0, zIndex: -1}}>
  <GradientBlinds
    gradientColors={['#FF9FFC', '#5227FF']}
    angle={20}
    blindCount={16}
    blindMinWidth={60}
    spotlightRadius={0.5}
    shine={0.4}
    relief={0.5}
    glow={0.4}
    sway={0.35}
    hoverTilt={0.6}
    clickEffect="ripple"
    noise={0.3}
    dpr={2}
    />
</div> */}
{/* ---------- */}



<Navbar />

<HeroSection />










</>

  );
}
