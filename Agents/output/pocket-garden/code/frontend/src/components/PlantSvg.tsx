import React from 'react';
import type { PlantType, PlantStage } from '../types';

type PlantSvgProps = {
  type: PlantType;
  stage: PlantStage;
};

const COLORS = {
  seed: '#8B4513',
  stem: '#5D737E',
  leaf: '#8AAE92',
  bud: '#6B8E23',
  sunflowerPetal: '#FFD700',
  sunflowerCenter: '#8B4513',
  cactus: '#2E8B57',
  cactusDot: '#FF69B4',
  tulip: '#C0392B',
};

const SeedSvg = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <ellipse cx={32} cy={48} rx={12} ry={8} fill={COLORS.seed} />
    <path d="M28 48 q4 -6 8 0" stroke={COLORS.seed} strokeWidth={2} fill="none" />
  </svg>
);

const SproutSvg = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <line x1={32} y1={56} x2={32} y2={24} stroke={COLORS.stem} strokeWidth={4} />
    <ellipse cx={24} cy={32} rx={6} ry={3} fill={COLORS.leaf} />
    <ellipse cx={40} cy={32} rx={6} ry={3} fill={COLORS.leaf} />
  </svg>
);

const BudSvg = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <line x1={32} y1={56} x2={32} y2={28} stroke={COLORS.stem} strokeWidth={4} />
    <circle cx={32} cy={20} r={12} fill={COLORS.bud} />
  </svg>
);

const SunflowerBloom = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <line x1={32} y1={56} x2={32} y2={28} stroke={COLORS.stem} strokeWidth={4} />
    <circle cx={32} cy={16} r={16} fill={COLORS.sunflowerPetal} />
    <circle cx={32} cy={16} r={8} fill={COLORS.sunflowerCenter} />
  </svg>
);

const CactusBloom = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <line x1={32} y1={56} x2={32} y2={28} stroke={COLORS.stem} strokeWidth={4} />
    <path
      d="M32 28 q-12 0 -12 12 q0 12 12 12 q12 0 12 -12 q0 -12 -12 -12"
      fill={COLORS.cactus}
    />
    <circle cx={28} cy={36} r={2} fill={COLORS.cactusDot} />
    <circle cx={36} cy={36} r={2} fill={COLORS.cactusDot} />
  </svg>
);

const TulipBloom = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <line x1={32} y1={56} x2={32} y2={28} stroke={COLORS.stem} strokeWidth={4} />
    <path
      d="M32 28 q-12 8 -12 20 h24 q0 -12 -12 -20"
      fill={COLORS.tulip}
    />
  </svg>
);

export const PlantSvg: React.FC<PlantSvgProps> = ({ type, stage }) => {
  if (stage === 'Seed') return <SeedSvg />;
  if (stage === 'Sprout') return <SproutSvg />;
  if (stage === 'Bud') return <BudSvg />;
  if (stage === 'Bloom') {
    switch (type) {
      case 'sunflower':
        return <SunflowerBloom />;
      case 'cactus':
        return <CactusBloom />;
      case 'tulip':
        return <TulipBloom />;
      default:
        return null;
    }
  }
  return null;
};