import React, { useState } from 'react';
import type { Plant } from '../types';
import { PlantSvg } from './PlantSvg';

type PlantCardProps = {
  plant: Plant;
  onWater: (id: number) => void;
  onHarvest: (id: number) => void;
  onRemove: (id: number) => void;
};

export const PlantCard: React.FC<PlantCardProps> = ({
  plant,
  onWater,
  onHarvest,
  onRemove,
}) => {
  const [isWatering, setIsWatering] = useState(false);
  const [isHarvesting, setIsHarvesting] = useState(false);
  const [isHoveredRemove, setIsHoveredRemove] = useState(false);

  const handleWaterClick = () => {
    if (plant.stage === 'Bloom') return;
    setIsWatering(true);
    setTimeout(() => setIsWatering(false), 500);
    onWater(plant.id);
  };

  const handleHarvestClick = () => {
    setIsHarvesting(true);
    setTimeout(() => {
      setIsHarvesting(false);
      onHarvest(plant.id);
    }, 400);
  };

  const isBloom = plant.stage === 'Bloom';

  return (
    <div
      className="card"
      style={{
        transform: isWatering ? 'scale(1.05)' : isHarvesting ? 'scale(1.5)' : 'scale(1)',
        opacity: isHarvesting ? 0 : 1,
        transition: 'transform 0.3s ease-in-out, opacity 0.3s ease-in-out',
        justifyContent: 'space-between',
        height: '100%',
      }}
    >
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', textTransform: 'uppercase', fontWeight: 'bold', color: '#888', letterSpacing: '0.05em' }}>
          {plant.type}
        </span>
        <button
          onClick={() => onRemove(plant.id)}
          style={{
            background: 'transparent',
            color: isHoveredRemove ? '#E63946' : '#888',
            fontSize: '20px',
            fontWeight: 'bold',
            padding: '0 4px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            transition: 'color 0.2s',
            lineHeight: 1,
          }}
          onMouseEnter={() => setIsHoveredRemove(true)}
          onMouseLeave={() => setIsHoveredRemove(false)}
          title="Remove plant"
        >
          &times;
        </button>
      </div>

      <div style={{ margin: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80px' }}>
        <PlantSvg type={plant.type} stage={plant.stage} />
      </div>

      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0, fontWeight: 'bold', fontSize: '18px', color: '#283618', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {plant.name}
        </h3>
        <span style={{
          fontSize: '12px',
          color: '#5D737E',
          fontWeight: 500,
          padding: '2px 8px',
          backgroundColor: '#F3F4F6',
          borderRadius: '9999px',
          display: 'inline-block',
          marginTop: '4px'
        }}>
          {plant.stage}
        </span>
      </div>

      <div style={{ width: '100%', borderBottom: '1px dashed #E5E7EB', marginBottom: '16px' }} />

      <div style={{ width: '100%', display: 'flex', gap: '8px' }}>
        {!isBloom ? (
          <button
            onClick={handleWaterClick}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '9999px',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
              backgroundColor: '#A3B18A'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#8A9A70')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#A3B18A')}
          >
            Water 💧
          </button>
        ) : (
          <button
            onClick={handleHarvestClick}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '9999px',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
              backgroundColor: '#BC6C25'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#A0581B')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#BC6C25')}
          >
            Harvest ✨
          </button>
        )}
      </div>
    </div>
  );
};