import React, { useEffect, useState } from 'react';
import { getGarden, createPlant, waterPlant, harvestPlant, removePlant } from './api';
import type { Plant, PlantType, GardenResponse } from './types';
import { Header } from './components/Header';
import { PlantCard } from './components/PlantCard';
import { AddPlantModal } from './components/AddPlantModal';
import { ConfirmModal } from './components/ConfirmModal';
import { EmptyState } from './components/EmptyState';

export const App: React.FC = () => {
  const [garden, setGarden] = useState<GardenResponse>({ plants: [], harvest_count: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [plantToRemove, setPlantToRemove] = useState<{ id: number; name: string } | null>(null);

  const fetchGardenData = async () => {
    try {
      const data = await getGarden();
      setGarden(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGardenData();
  }, []);

  const handleOpenAdd = () => setIsAddOpen(true);
  const handleCloseAdd = () => setIsAddOpen(false);

  const handleCreatePlant = async (name: string, type: PlantType) => {
    try {
      await createPlant({ name, type });
      await fetchGardenData();
      setIsAddOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create plant');
    }
  };

  const handleWater = async (id: number) => {
    try {
      await waterPlant(id);
      await fetchGardenData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to water plant');
    }
  };

  const handleHarvest = async (id: number) => {
    try {
      await harvestPlant(id);
      await fetchGardenData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to harvest plant');
    }
  };

  const handlePromptRemove = (id: number) => {
    const plant = garden.plants.find((p) => p.id === id);
    if (plant) {
      setPlantToRemove({ id: plant.id, name: plant.name });
    }
  };

  const handleConfirmRemove = async () => {
    if (!plantToRemove) return;
    try {
      await removePlant(plantToRemove.id);
      setPlantToRemove(null);
      await fetchGardenData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove plant');
    }
  };

  const handleCancelRemove = () => {
    setPlantToRemove(null);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FDFBF7', fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}>
      <Header
        plantCount={garden.plants.length}
        harvestCount={garden.harvest_count}
        onOpenAdd={handleOpenAdd}
      />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '96px 24px 48px' }}>
        {error && (
          <div style={{ marginBottom: '24px', padding: '12px 16px', backgroundColor: '#F8D7DA', color: '#721C24', borderRadius: '8px', border: '1px solid #F5C6CB' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px', color: '#5D737E' }}>Loading your garden...</div>
        ) : garden.plants.length === 0 ? (
          <EmptyState onOpenAdd={handleOpenAdd} />
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '24px'
          }}>
            {garden.plants.map((plant: Plant) => (
              <PlantCard
                key={plant.id}
                plant={plant}
                onWater={handleWater}
                onHarvest={handleHarvest}
                onRemove={() => handlePromptRemove(plant.id)}
              />
            ))}
          </div>
        )}
      </main>

      <AddPlantModal
        isOpen={isAddOpen}
        onClose={handleCloseAdd}
        onSubmit={handleCreatePlant}
      />

      <ConfirmModal
        isOpen={plantToRemove !== null}
        plantName={plantToRemove?.name || ''}
        onConfirm={handleConfirmRemove}
        onCancel={handleCancelRemove}
      />
    </div>
  );
};

export default App;