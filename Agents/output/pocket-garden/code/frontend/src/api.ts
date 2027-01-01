import { Plant, GardenResponse } from './types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function getGarden(): Promise<GardenResponse> {
  const response = await fetch(`${BASE_URL}/garden`);
  if (!response.ok) throw new Error('Failed to fetch garden');
  return response.json();
}

export async function createPlant(data: { name: string; type: string }): Promise<Plant> {
  const response = await fetch(`${BASE_URL}/plants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create plant');
  return response.json();
}

export async function waterPlant(id: number): Promise<Plant> {
  const response = await fetch(`${BASE_URL}/plants/${id}/water`, { method: 'PATCH' });
  if (!response.ok) throw new Error('Failed to water plant');
  return response.json();
}

export async function harvestPlant(id: number): Promise<{ success: boolean; harvest_count: number }> {
  const response = await fetch(`${BASE_URL}/plants/${id}/harvest`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to harvest plant');
  return response.json();
}

export async function removePlant(id: number): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE_URL}/plants/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to remove plant');
  return response.json();
}