import React from 'react';

interface HeaderProps {
  plantCount: number;
  harvestCount: number;
  onOpenAdd: () => void;
}

export const Header: React.FC<HeaderProps> = ({ plantCount, harvestCount, onOpenAdd }) => {
  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '64px',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#FFFFFF',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
      zIndex: 1000,
      fontFamily: "'Segoe Print', 'Comic Sans MS', cursive"
    }}>
      <h1 style={{ margin: 0, fontSize: '24px', color: '#283618' }}>Pocket Garden</h1>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <span style={{ fontSize: '16px', color: '#5D737E' }}>
          Plants: {plantCount} | Harvests: {harvestCount}
        </span>
        <button
          onClick={onOpenAdd}
          style={{
            padding: '8px 20px',
            borderRadius: '20px',
            backgroundColor: '#A3B18A',
            color: '#FFFFFF',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            transition: 'background-color 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#8A9A70'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#A3B18A'}
        >
          Add Plant
        </button>
      </div>
    </header>
  );
};