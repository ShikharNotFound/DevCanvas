import React from 'react'

interface EmptyStateProps {
  onOpenAdd: () => void
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onOpenAdd }) => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 24px',
      textAlign: 'center',
      background: '#FFFFFF',
      border: '1px solid #E0E0E0',
      borderRadius: '12px',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
      marginTop: '32px'
    }}>
      <svg width="80" height="80" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginBottom: '16px' }}>
        <path d="M16 24H48L44 52H20L16 24Z" fill="#FDFBF7" stroke="#5D737E" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 20H54" stroke="#5D737E" strokeWidth="3" strokeLinecap="round"/>
        <path d="M32 12V20" stroke="#5D737E" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="32" cy="10" r="3" fill="#A3B18A"/>
      </svg>
      <h2 style={{ color: '#283618', fontSize: '20px', marginBottom: '8px', fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}>Your garden is quiet</h2>
      <p style={{ color: '#5D737E', fontSize: '16px', marginBottom: '24px', fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}>Plant a seed to begin.</p>
      <button
        onClick={onOpenAdd}
        style={{
          background: '#A3B18A',
          color: '#FFFFFF',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '20px',
          fontSize: '16px',
          cursor: 'pointer',
          fontFamily: "'Segoe Print', 'Comic Sans MS', cursive",
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
          transition: 'background 0.2s'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#8A9A70')}
        onMouseLeave={(e) => (e.currentTarget.style.background = '#A3B18A')}
      >
        Add Plant
      </button>
    </div>
  )
}