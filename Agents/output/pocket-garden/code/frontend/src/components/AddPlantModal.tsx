import React, { useState } from 'react';
import { PlantType } from '../types';

interface AddPlantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string, type: PlantType) => void;
}

export const AddPlantModal: React.FC<AddPlantModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<PlantType>('sunflower');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (name.trim().length === 0) {
      setError(true);
      return;
    }
    onSubmit(name.trim(), type);
    setName('');
    setError(false);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Plant a Seed</h2>
        <input
          className={error ? 'error' : ''}
          placeholder="Plant name..."
          maxLength={30}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(false);
          }}
        />
        <div className="type-selector">
          {(['sunflower', 'cactus', 'tulip'] as PlantType[]).map((t) => (
            <label key={t} className={type === t ? 'selected' : ''}>
              <input type="radio" name="plantType" value={t} checked={type === t} onChange={() => setType(t)} />
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </label>
          ))}
        </div>
        <div className="actions">
          <button onClick={onClose} className="secondary">Cancel</button>
          <button onClick={handleSubmit}>Plant</button>
        </div>
      </div>
    </div>
  );
};