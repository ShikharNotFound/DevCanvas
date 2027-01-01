import React from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  plantName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  plantName,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '12px' }}>
          Delete {plantName}?
        </h2>
        <p style={{ fontSize: '16px', color: '#5D737E', marginBottom: '24px' }}>
          Are you sure you want to remove this plant from your pocket garden? This action cannot be undone.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              backgroundColor: '#E0E0E0',
              color: '#283618',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#d0d0d0')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#E0E0E0')}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              backgroundColor: '#BC6C25',
              color: '#FFFFFF',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#a55b1f')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#BC6C25')}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};